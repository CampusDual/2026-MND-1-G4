import { Injectable } from '@angular/core';
import {
  Customer,
  CustomerOrder,
  OrderLine,
  PointsMovement,
  Promotion,
  Product,
  Reward,
  Venue
} from '../waiter/models/waiter.models';
import { SalesPeriod, SalesService } from './sales.service';
import { MonthlyChartData } from './monthly-chart.models';
import { buildMonthlyChart, lastSixMonthBuckets, monthKey } from './monthly-chart.util';
import { previousComparableRange } from './analysis-period.util';

export interface LoyaltyKpiDefinition {
  id: 'identified' | 'activeCustomers' | 'newCustomers' | 'points';
  title: string;
  format: 'percent' | 'number' | 'points';
}

export interface LoyaltyKpiValue extends LoyaltyKpiDefinition {
  value: number;
  previousValue: number;
  changePercent: number;
}

export interface LoyaltySeriesPoint {
  label: string;
  startAt: Date;
  identified: number;
  unidentified: number;
  identifiedPercent: number;
  unidentifiedPercent: number;
}

export interface PromotionPerformance {
  effect: 'low-data' | 'high' | 'medium' | 'low';
  effectLabel: 'Pocos datos' | 'Muy rentable' | 'Rentable' | 'Poco rentable';
  id: string;
  name: string;
  active: boolean;
  uses: number;
  salesCents: number;
  discountCents: number;
  returnRatio: number;
}

export interface RewardPerformance {
  id: string;
  name: string;
  redemptions: number;
}

export interface PassportVenuePerformance {
  id: string;
  name: string;
  redemptions: number;
  localCustomerRedemptions: number;
  otherCustomerRedemptions: number;
}

export interface PassportStats {
  venues: PassportVenuePerformance[];
  summary: string;
}

export interface LoyaltyStats {
  kpis: LoyaltyKpiValue[];
  identifiedPercent: number;
  activeCustomers: number;
  newCustomers: number;
  pointsEarned: number;
  pointsRedeemed: number;
  identifiedTicketCents: number;
  unidentifiedTicketCents: number;
  seriesTitle: string;
  series: LoyaltySeriesPoint[];
  monthlyChart: MonthlyChartData;
  promotions: PromotionPerformance[];
  rewards: RewardPerformance[];
  passport: PassportStats;
}

interface DateRange {
  from: Date;
  to: Date;
}

interface MadridDate {
  year: number;
  month: number;
  day: number;
}

interface Totals {
  orders: CustomerOrder[];
  identifiedOrders: CustomerOrder[];
  unidentifiedOrders: CustomerOrder[];
  activeCustomers: number;
  newCustomers: number;
  pointsEarned: number;
  pointsRedeemed: number;
}

const KPI_DEFINITIONS: LoyaltyKpiDefinition[] = [
  { id: 'identified', title: 'Pedidos identificados', format: 'percent' },
  { id: 'activeCustomers', title: 'Clientes activos', format: 'number' },
  { id: 'newCustomers', title: 'Clientes nuevos', format: 'number' },
  { id: 'points', title: 'Puntos emitidos / canjeados', format: 'points' }
];

export const LOYALTY_PROMOTION_THRESHOLDS = {
  minimumUses: 5,
  lowReturnRatio: 1.5,
  highReturnRatio: 3
} as const;

/** Calcula las métricas de fidelización a partir de los datos compartidos del negocio. */
@Injectable({ providedIn: 'root' })
export class LoyaltyAnalysisService {
  private readonly madridDateFormatter: Intl.DateTimeFormat = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Madrid',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });
  private readonly madridHourFormatter: Intl.DateTimeFormat = new Intl.DateTimeFormat('es-ES', {
    timeZone: 'Europe/Madrid',
    hour: '2-digit',
    hourCycle: 'h23'
  });
  private readonly madridWeekdayFormatter: Intl.DateTimeFormat = new Intl.DateTimeFormat('es-ES', {
    timeZone: 'Europe/Madrid',
    weekday: 'short',
    day: 'numeric'
  });

  constructor(private readonly salesService: SalesService) {}

  getLoyaltyStats(
    orders: CustomerOrder[],
    lines: OrderLine[],
    movements: PointsMovement[],
    customers: Customer[],
    promotions: Promotion[],
    rewards: Reward[],
    products: Product[],
    venues: Venue[],
    from: Date,
    to: Date,
    venueId: string | null,
    period: SalesPeriod,
    now: Date = new Date()
  ): LoyaltyStats {
    if (from >= to) {
      throw new Error('El periodo de fidelización debe tener una fecha de inicio anterior a la fecha final.');
    }
    if (venueId !== null && !venues.some((venue: Venue) => venue.id === venueId)) {
      throw new Error('El local seleccionado no existe.');
    }

    const currentRange: DateRange = { from, to: to < now ? to : now };
    const previousRange: DateRange = previousComparableRange(from, currentRange.to, period);
    const currentTotals: Totals = this.totals(
      orders, movements, customers, currentRange, venueId
    );
    const previousTotals: Totals = this.totals(
      orders, movements, customers, previousRange, venueId
    );
    const identifiedPercent: number = this.percent(
      currentTotals.identifiedOrders.length,
      currentTotals.orders.length
    );
    const previousIdentifiedPercent: number = this.percent(
      previousTotals.identifiedOrders.length,
      previousTotals.orders.length
    );

    return {
      kpis: KPI_DEFINITIONS.map((definition: LoyaltyKpiDefinition): LoyaltyKpiValue => {
        const value: number = this.kpiValue(definition.id, currentTotals, identifiedPercent);
        const previousValue: number = this.kpiValue(
          definition.id, previousTotals, previousIdentifiedPercent
        );
        return {
          ...definition,
          value,
          previousValue,
          changePercent: this.variation(value, previousValue)
        };
      }),
      identifiedPercent,
      activeCustomers: currentTotals.activeCustomers,
      newCustomers: currentTotals.newCustomers,
      pointsEarned: currentTotals.pointsEarned,
      pointsRedeemed: currentTotals.pointsRedeemed,
      identifiedTicketCents: this.averageTicket(currentTotals.identifiedOrders),
      unidentifiedTicketCents: this.averageTicket(currentTotals.unidentifiedOrders),
      seriesTitle: period === 'today' ? 'Por hora · hoy' : 'Por día',
      series: this.series(currentTotals.orders, from, period),
      monthlyChart: this.monthlyLoyaltyChart(orders, venueId, now),
      promotions: this.promotionPerformance(
        currentTotals.orders, lines, promotions, rewards, products
      ),
      rewards: this.rewardPerformance(currentTotals.orders, rewards),
      passport: this.passportStats(
        movements,
        orders,
        customers,
        venues,
        currentRange,
        venueId
      )
    };
  }

  private monthlyLoyaltyChart(
    orders: CustomerOrder[],
    venueId: string | null,
    now: Date
  ): MonthlyChartData {
    const monthlyTotals: Map<string, { identified: number; unidentified: number }> = new Map();
    for (const order of orders) {
      const createdAt: Date = new Date(order.createdAt);
      if (order.status !== 'SENT_TO_TPV' || createdAt > now
        || (venueId !== null && order.venueId !== venueId)) {
        continue;
      }
      const key: string = monthKey(createdAt);
      const totals = monthlyTotals.get(key) ?? { identified: 0, unidentified: 0 };
      if (order.customerId) {
        totals.identified += 1;
      } else {
        totals.unidentified += 1;
      }
      monthlyTotals.set(key, totals);
    }
    const values: Map<string, { bars: number[]; lineValue: number }> = new Map();
    for (const [key, totals] of monthlyTotals) {
      const total: number = totals.identified + totals.unidentified;
      values.set(key, {
        bars: [totals.identified, totals.unidentified],
        lineValue: total === 0 ? 0 : totals.identified / total * 100
      });
    }
    return buildMonthlyChart(
      'Pedidos identificados vs. no identificados',
      'Pedidos',
      'count',
      '% de pedidos identificados',
      'percent',
      lastSixMonthBuckets(now),
      values,
      ['Identificados', 'No identificados'],
      ['#8b6246', '#d8c8b8']
    );
  }

  private totals(
    orders: CustomerOrder[],
    movements: PointsMovement[],
    customers: Customer[],
    range: DateRange,
    venueId: string | null
  ): Totals {
    const periodOrders: CustomerOrder[] = orders.filter((order: CustomerOrder) => {
      const createdAt: Date = new Date(order.createdAt);
      return order.status === 'SENT_TO_TPV'
        && createdAt >= range.from
        && createdAt < range.to
        && (venueId === null || order.venueId === venueId);
    });
    const identifiedOrders: CustomerOrder[] = periodOrders.filter(
      (order: CustomerOrder) => Boolean(order.customerId)
    );
    const customerIds: Set<string> = new Set(
      identifiedOrders.map((order: CustomerOrder) => order.customerId!)
    );
    const orderIds: Set<string> = new Set(periodOrders.map((order: CustomerOrder) => order.id));
    const periodMovements: PointsMovement[] = movements.filter((movement: PointsMovement) =>
      movement.createdAt >= range.from.toISOString()
      && movement.createdAt < range.to.toISOString()
      && (movement.orderId === null || orderIds.has(movement.orderId))
    );
    const newCustomerIds: Set<string> = new Set(
      customers
        .filter((customer: Customer) => {
          const createdAt: Date = new Date(customer.createdAt);
          return createdAt >= range.from
            && createdAt < range.to
            && (venueId === null || customerIds.has(customer.id));
        })
        .map((customer: Customer) => customer.id)
    );
    return {
      orders: periodOrders,
      identifiedOrders,
      unidentifiedOrders: periodOrders.filter((order: CustomerOrder) => !order.customerId),
      activeCustomers: customerIds.size,
      newCustomers: newCustomerIds.size,
      pointsEarned: periodMovements
        .filter((movement: PointsMovement) => movement.movementType === 'EARN')
        .reduce((sum: number, movement: PointsMovement) => sum + movement.points, 0),
      pointsRedeemed: periodMovements
        .filter((movement: PointsMovement) => movement.movementType === 'REDEEM')
        .reduce((sum: number, movement: PointsMovement) => sum + movement.points, 0)
    };
  }

  private series(
    orders: CustomerOrder[],
    from: Date,
    period: SalesPeriod
  ): LoyaltySeriesPoint[] {
    const buckets: Map<string, { identified: number; unidentified: number }> = new Map();
    if (period === 'today') {
      for (let hour: number = 7; hour <= 21; hour += 1) {
        buckets.set(String(hour).padStart(2, '0'), { identified: 0, unidentified: 0 });
      }
    } else {
      const start: MadridDate = this.madridDate(from);
      const dayCount: number = period === 'week' ? 7 : this.daysInMonth(start.year, start.month);
      for (let offset: number = 0; offset < dayCount; offset += 1) {
        const date: Date = new Date(Date.UTC(start.year, start.month - 1, start.day + offset));
        const dateKey: string = this.dateKey({
          year: date.getUTCFullYear(),
          month: date.getUTCMonth() + 1,
          day: date.getUTCDate()
        });
        buckets.set(dateKey, { identified: 0, unidentified: 0 });
      }
    }
    for (const order of orders) {
      const createdAt: Date = new Date(order.createdAt);
      const key: string = period === 'today'
        ? this.madridHourFormatter.format(createdAt)
        : this.madridDateFormatter.format(createdAt);
      const bucket = buckets.get(key);
      if (bucket) {
        if (order.customerId) {
          bucket.identified += 1;
        } else {
          bucket.unidentified += 1;
        }
      }
    }
    const peak: number = Math.max(
      1,
      ...[...buckets.values()].map((bucket) => bucket.identified + bucket.unidentified)
    );
    return [...buckets.entries()].map(([key, bucket]) => {
      const label: string = period === 'today'
        ? `${Number(key)} h`
        : this.madridWeekdayFormatter.format(new Date(`${key}T12:00:00Z`));
      const startAt: Date = period === 'today'
        ? new Date(this.madridMidnight(this.madridDate(from)).getTime()
          + Number(key) * 60 * 60 * 1000)
        : this.madridMidnight(this.parseDateKey(key));
      return {
        label,
        startAt,
        identified: bucket.identified,
        unidentified: bucket.unidentified,
        identifiedPercent: (bucket.identified / peak) * 100,
        unidentifiedPercent: (bucket.unidentified / peak) * 100
      };
    });
  }

  private parseDateKey(dateKey: string): MadridDate {
    const [year, month, day] = dateKey.split('-').map(Number);
    if (!year || !month || !day) {
      throw new Error(`No se pudo interpretar la fecha ${dateKey} del gráfico.`);
    }
    return { year, month, day };
  }

  private promotionPerformance(
    orders: CustomerOrder[],
    lines: OrderLine[],
    promotions: Promotion[],
    rewards: Reward[],
    products: Product[]
  ): PromotionPerformance[] {
    return promotions.map((promotion: Promotion) => {
      const uses: CustomerOrder[] = orders.filter(
        (order: CustomerOrder) => order.promotionId === promotion.id
      );
      const discountCents: number = uses.reduce(
        (sum: number, order: CustomerOrder) =>
          sum + this.promotionDiscount(order, lines, rewards, products),
        0
      );
      const salesCents: number = uses.reduce(
        (sum: number, order: CustomerOrder) => sum + order.total,
        0
      );
      const returnRatio: number = discountCents > 0 ? salesCents / discountCents : 0;
      const effect: PromotionPerformance['effect'] =
        uses.length < LOYALTY_PROMOTION_THRESHOLDS.minimumUses
        ? 'low-data'
        : returnRatio >= LOYALTY_PROMOTION_THRESHOLDS.highReturnRatio
          ? 'high'
          : returnRatio >= LOYALTY_PROMOTION_THRESHOLDS.lowReturnRatio
            ? 'medium'
            : 'low';
      const effectLabels: Record<PromotionPerformance['effect'], PromotionPerformance['effectLabel']> = {
        'low-data': 'Pocos datos',
        high: 'Muy rentable',
        medium: 'Rentable',
        low: 'Poco rentable'
      };
      return {
        effect,
        effectLabel: effectLabels[effect],
        id: promotion.id,
        name: promotion.name,
        active: promotion.active,
        uses: uses.length,
        salesCents,
        discountCents,
        returnRatio
      };
    }).sort((first: PromotionPerformance, second: PromotionPerformance) =>
      second.uses - first.uses || first.name.localeCompare(second.name, 'es')
    );
  }

  private promotionDiscount(
    order: CustomerOrder,
    lines: OrderLine[],
    rewards: Reward[],
    products: Product[]
  ): number {
    if (!order.rewardId) {
      return order.discount;
    }
    const reward: Reward | undefined = rewards.find(
      (candidate: Reward) => candidate.id === order.rewardId
    );
    const product: Product | undefined = reward
      ? products.find((candidate: Product) => candidate.id === reward.productId)
      : undefined;
    const rewardLine: OrderLine | undefined = product
      ? lines.find((line: OrderLine) => line.orderId === order.id && line.productId === product.id)
      : undefined;
    const rewardDiscount: number = rewardLine && product
      ? Math.min(product.unitPriceCents, rewardLine.lineTotal)
      : 0;
    return Math.max(0, order.discount - rewardDiscount);
  }

  private rewardPerformance(orders: CustomerOrder[], rewards: Reward[]): RewardPerformance[] {
    return rewards.map((reward: Reward) => ({
      id: reward.id,
      name: reward.name,
      redemptions: orders.filter((order: CustomerOrder) => order.rewardId === reward.id).length
    })).sort((first: RewardPerformance, second: RewardPerformance) =>
      second.redemptions - first.redemptions || first.name.localeCompare(second.name, 'es')
    ).slice(0, 3);
  }

  private passportStats(
    movements: PointsMovement[],
    orders: CustomerOrder[],
    customers: Customer[],
    venues: Venue[],
    range: DateRange,
    venueId: string | null
  ): PassportStats {
    const orderById: Map<string, CustomerOrder> = new Map(
      orders.map((order: CustomerOrder) => [order.id, order])
    );
    const customerById: Map<string, Customer> = new Map(
      customers.map((customer: Customer) => [customer.id, customer])
    );
    const venueById: Map<string, Venue> = new Map(
      venues.map((venue: Venue) => [venue.id, venue])
    );
    const totals: Map<string, PassportVenuePerformance> = new Map(
      venues.map((venue: Venue) => [venue.id, {
        id: venue.id,
        name: venue.name,
        redemptions: 0,
        localCustomerRedemptions: 0,
        otherCustomerRedemptions: 0
      }])
    );
    for (const movement of movements) {
      if (movement.movementType !== 'REDEEM' || !movement.orderId) {
        continue;
      }
      const order: CustomerOrder | undefined = orderById.get(movement.orderId);
      const createdAt: Date = new Date(movement.createdAt);
      if (!order || order.rewardId === undefined
        || createdAt < range.from || createdAt >= range.to) {
        continue;
      }
      const customer: Customer | undefined = customerById.get(movement.customerId);
      const venueTotals: PassportVenuePerformance | undefined = totals.get(order.venueId);
      if (!customer || !venueTotals) {
        throw new Error(`El canje ${movement.id} no tiene un cliente o local válido.`);
      }
      if (!venueById.has(customer.registeredVenueId)) {
        throw new Error(`El cliente ${customer.id} tiene un local de alta inexistente.`);
      }
      venueTotals.redemptions += 1;
      if (customer.registeredVenueId === order.venueId) {
        venueTotals.localCustomerRedemptions += 1;
      } else {
        venueTotals.otherCustomerRedemptions += 1;
      }
    }
    const venueStats: PassportVenuePerformance[] = [...totals.values()];
    const totalRedemptions: number = venueStats.reduce(
      (sum: number, entry: PassportVenuePerformance) => sum + entry.redemptions,
      0
    );
    const totalOtherVenueRedemptions: number = venueStats.reduce(
      (sum: number, entry: PassportVenuePerformance) => sum + entry.otherCustomerRedemptions,
      0
    );
    if (totalOtherVenueRedemptions === 0) {
      return { venues: venueStats, summary: 'Todos los canjes son de clientes del propio local.' };
    }
    if (venueId !== null) {
      const selectedVenue: PassportVenuePerformance | undefined = venueStats.find(
        (entry: PassportVenuePerformance) => entry.id === venueId
      );
      if (!selectedVenue) {
        throw new Error('No se encuentran los datos del local seleccionado.');
      }
      const count: number = selectedVenue.otherCustomerRedemptions;
      const verb: string = count === 1 ? 'es' : 'son';
      return {
        venues: venueStats,
        summary: `En ${selectedVenue.name}, ${count} de sus ${selectedVenue.redemptions} canjes ${verb} de clientes de otros locales.`
      };
    }
    const topVenue: PassportVenuePerformance | undefined = venueStats
      .filter((entry: PassportVenuePerformance) => entry.otherCustomerRedemptions > 0)
      .sort((first: PassportVenuePerformance, second: PassportVenuePerformance) =>
        second.otherCustomerRedemptions - first.otherCustomerRedemptions
        || first.name.localeCompare(second.name, 'es')
      )[0];
    if (!topVenue) {
      return { venues: venueStats, summary: 'Todos los canjes son de clientes del propio local.' };
    }
    return {
      venues: venueStats,
      summary: `${topVenue.name} atiende más canjes de clientes de otros locales (${topVenue.otherCustomerRedemptions} de ${topVenue.redemptions}).`
    };
  }

  private kpiValue(id: LoyaltyKpiDefinition['id'], totals: Totals, percent: number): number {
    switch (id) {
      case 'identified':
        return percent;
      case 'activeCustomers':
        return totals.activeCustomers;
      case 'newCustomers':
        return totals.newCustomers;
      case 'points':
        return totals.pointsEarned;
    }
  }

  private averageTicket(orders: CustomerOrder[]): number {
    return orders.length === 0
      ? 0
      : Math.round(orders.reduce((sum: number, order: CustomerOrder) => sum + order.total, 0) / orders.length);
  }

  private percent(value: number, total: number): number {
    return total === 0 ? 0 : (value / total) * 100;
  }

  private variation(value: number, previousValue: number): number {
    if (previousValue === 0) {
      return value === 0 ? 0 : 100;
    }
    return ((value - previousValue) / previousValue) * 100;
  }

  private madridDate(date: Date): MadridDate {
    const parts: Intl.DateTimeFormatPart[] = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Europe/Madrid',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).formatToParts(date);
    return {
      year: Number(parts.find((part) => part.type === 'year')?.value),
      month: Number(parts.find((part) => part.type === 'month')?.value),
      day: Number(parts.find((part) => part.type === 'day')?.value)
    };
  }

  private madridDateTime(date: Date): MadridDate & { hour: number; minute: number } {
    const parts: Intl.DateTimeFormatPart[] = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Madrid',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23'
    }).formatToParts(date);
    return {
      year: Number(parts.find((part) => part.type === 'year')?.value),
      month: Number(parts.find((part) => part.type === 'month')?.value),
      day: Number(parts.find((part) => part.type === 'day')?.value),
      hour: Number(parts.find((part) => part.type === 'hour')?.value),
      minute: Number(parts.find((part) => part.type === 'minute')?.value)
    };
  }

  private madridMidnight(date: MadridDate): Date {
    const targetUtc: number = Date.UTC(date.year, date.month - 1, date.day);
    let timestamp: number = targetUtc;
    for (let attempt: number = 0; attempt < 3; attempt += 1) {
      const actual = this.madridDateTime(new Date(timestamp));
      const representedUtc: number = Date.UTC(
        actual.year, actual.month - 1, actual.day, actual.hour, actual.minute
      );
      const difference: number = representedUtc - targetUtc;
      if (difference === 0) {
        break;
      }
      timestamp -= difference;
    }
    return new Date(timestamp);
  }

  private dateKey(date: MadridDate): string {
    return `${date.year}-${String(date.month).padStart(2, '0')}-${String(date.day).padStart(2, '0')}`;
  }

  private daysInMonth(year: number, month: number): number {
    return new Date(Date.UTC(year, month, 0)).getUTCDate();
  }
}
