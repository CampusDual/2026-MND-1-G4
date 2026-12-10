import { Injectable } from '@angular/core';
import { CustomerOrder, OrderLine, Product, Venue } from '../waiter/models/waiter.models';
import { WaiterDataService } from '../waiter/waiter-data.service';
import { MonthlyChartData } from './monthly-chart.models';
import { buildMonthlyChart, lastSixMonthBuckets, monthKey } from './monthly-chart.util';
import { previousComparableRange } from './analysis-period.util';

export type SalesPeriod = 'today' | 'week' | 'month';
export type SalesCalculation = keyof PeriodTotals;
export type SalesFormat = 'currency' | 'number';

export interface SalesPeriodRange {
  from: Date;
  to: Date;
}

export interface SalesKpiDefinition {
  id: string;
  title: string;
  calculation: SalesCalculation;
  format: SalesFormat;
}

export interface SalesKpiValue extends SalesKpiDefinition {
  value: number;
  previousValue: number;
  changePercent: number;
}

export interface SalesEvolutionPoint {
  label: string;
  startAt: Date;
  value: number;
  barPercent: number;
}

export interface SalesBreakdownItem {
  id: string;
  name: string;
  revenueCents: number;
  units?: number;
  sharePercent: number;
  barPercent: number;
}

export interface SalesStats {
  salesCents: number;
  orderCount: number;
  averageTicketCents: number;
  unitsSold: number;
  kpis: SalesKpiValue[];
  evolutionTitle: string;
  evolution: SalesEvolutionPoint[];
  monthlyChart: MonthlyChartData;
  topProducts: SalesBreakdownItem[];
  salesByVenue: SalesBreakdownItem[];
  salesByCategory: SalesBreakdownItem[];
}

interface PeriodTotals {
  salesCents: number;
  orderCount: number;
  averageTicketCents: number;
  unitsSold: number;
}

interface ProductTotals {
  product: Product;
  revenueCents: number;
  units: number;
}

const DAY_MILLISECONDS: number = 86_400_000;

/** Calcula las métricas de ventas sobre los pedidos compartidos con la tablet. */
@Injectable({ providedIn: 'root' })
export class SalesService {
  readonly kpiDefinitions: SalesKpiDefinition[] = [
    { id: 'sales', title: 'Ventas', calculation: 'salesCents', format: 'currency' },
    { id: 'orders', title: 'Pedidos', calculation: 'orderCount', format: 'number' },
    { id: 'average-ticket', title: 'Ticket medio', calculation: 'averageTicketCents', format: 'currency' },
    { id: 'units', title: 'Unidades vendidas', calculation: 'unitsSold', format: 'number' }
  ];

  private readonly categoryNames: Record<Product['category'], string> = {
    coffee: 'Cafés',
    drink: 'Bebidas',
    pastry: 'Bollería',
    food: 'Salado',
    dessert: 'Dulces'
  };

  constructor(private readonly dataService: WaiterDataService) {}

  /** Devuelve los límites naturales del periodo seleccionado. */
  getPeriodRange(period: SalesPeriod, now: Date = new Date()): SalesPeriodRange {
    const today: MadridDate = madridDate(now);
    let firstDay: MadridDate = today;
    if (period === 'week') {
      const mondayOffset: number = (new Date(Date.UTC(today.year, today.month - 1, today.day))
        .getUTCDay() + 6) % 7;
      firstDay = shiftMadridDate(today, -mondayOffset);
    } else if (period === 'month') {
      firstDay = { ...today, day: 1 };
    }
    const lastDay: MadridDate = period === 'month'
      ? shiftMadridDate({ ...firstDay, day: 1 }, daysInMonth(firstDay.year, firstDay.month))
      : shiftMadridDate(firstDay, period === 'week' ? 7 : 1);
    return {
      from: madridMidnight(firstDay),
      to: madridMidnight(lastDay)
    };
  }

  /** Agrega ventas y comparativas para un periodo y local concretos. */
  getSalesStats(
    orders: CustomerOrder[],
    lines: OrderLine[],
    from: Date,
    to: Date,
    venueId: string | null,
    now: Date = new Date(),
    period: SalesPeriod = 'today'
  ): SalesStats {
    if (from >= to) {
      throw new Error('El periodo de ventas debe tener una fecha de inicio anterior a la fecha final.');
    }
    const venues: Venue[] = this.dataService.getVenues();
    if (venueId !== null && !venues.some((venue: Venue) => venue.id === venueId)) {
      throw new Error('El local seleccionado no existe.');
    }

    const currentEnd: Date = to < now ? to : now;
    const products: Product[] = this.dataService.getProductsSnapshot();
    const currentOrders: CustomerOrder[] = this.ordersInRange(
      orders,
      from,
      currentEnd,
      venueId
    );
    const previousRange: SalesPeriodRange = previousComparableRange(from, currentEnd, period);
    const previousOrders: CustomerOrder[] = this.ordersInRange(
      orders,
      previousRange.from,
      previousRange.to,
      venueId
    );
    const currentTotals: PeriodTotals = this.totals(currentOrders, lines);
    const previousTotals: PeriodTotals = this.totals(previousOrders, lines);

    return {
      salesCents: currentTotals.salesCents,
      orderCount: currentTotals.orderCount,
      averageTicketCents: currentTotals.averageTicketCents,
      unitsSold: currentTotals.unitsSold,
      kpis: this.kpiDefinitions.map((definition: SalesKpiDefinition) => {
        const value: number = currentTotals[definition.calculation];
        const previousValue: number = previousTotals[definition.calculation];
        return {
          ...definition,
          value,
          previousValue,
          changePercent: this.variation(value, previousValue)
        };
      }),
      evolutionTitle: this.evolutionTitle(from, to),
      evolution: this.evolution(from, to, currentOrders),
      monthlyChart: this.monthlySalesChart(orders, venueId, now),
      topProducts: this.topProducts(currentOrders, lines, products, currentTotals.salesCents),
      salesByVenue: this.salesByVenue(currentOrders, venues, currentTotals.salesCents),
      salesByCategory: this.salesByCategory(currentOrders, lines, products, currentTotals.salesCents)
    };
  }

  private monthlySalesChart(
    orders: CustomerOrder[],
    venueId: string | null,
    now: Date
  ): MonthlyChartData {
    const monthlyTotals: Map<string, { sales: number; orders: number }> = new Map();
    for (const order of orders) {
      const createdAt: Date = new Date(order.createdAt);
      if (order.status !== 'SENT_TO_TPV' || createdAt > now
        || (venueId !== null && order.venueId !== venueId)) {
        continue;
      }
      const key: string = monthKey(createdAt);
      const totals = monthlyTotals.get(key) ?? { sales: 0, orders: 0 };
      totals.sales += order.total;
      totals.orders += 1;
      monthlyTotals.set(key, totals);
    }
    const values: Map<string, { bars: number[]; lineValue: number }> = new Map();
    for (const [key, totals] of monthlyTotals) {
      values.set(key, {
        bars: [totals.sales],
        lineValue: totals.orders === 0 ? 0 : Math.round(totals.sales / totals.orders)
      });
    }
    return buildMonthlyChart(
      'Evolución de ventas',
      'Ventas',
      'currency',
      'Ticket medio',
      'currency',
      lastSixMonthBuckets(now),
      values,
      ['Ventas'],
      ['#8b6246']
    );
  }

  private ordersInRange(
    orders: CustomerOrder[],
    from: Date,
    to: Date,
    venueId: string | null
  ): CustomerOrder[] {
    return orders.filter((order: CustomerOrder) => {
      const createdAt: Date = new Date(order.createdAt);
      return order.status === 'SENT_TO_TPV'
        && createdAt >= from
        && createdAt < to
        && (venueId === null || order.venueId === venueId);
    });
  }

  private totals(orders: CustomerOrder[], lines: OrderLine[]): PeriodTotals {
    const orderIds: Set<string> = new Set(orders.map((order: CustomerOrder) => order.id));
    const unitsSold: number = lines
      .filter((line: OrderLine) => orderIds.has(line.orderId))
      .reduce((total: number, line: OrderLine) => total + line.quantity, 0);
    const salesCents: number = orders.reduce(
      (total: number, order: CustomerOrder) => total + order.total,
      0
    );
    return {
      salesCents,
      orderCount: orders.length,
      averageTicketCents: orders.length === 0 ? 0 : Math.round(salesCents / orders.length),
      unitsSold
    };
  }

  private evolution(
    from: Date,
    to: Date,
    orders: CustomerOrder[]
  ): SalesEvolutionPoint[] {
    if (this.isOneDay(from, to)) {
      const hourlySales: Map<number, number> = new Map<number, number>();
      for (let hour: number = 7; hour <= 21; hour += 1) {
        hourlySales.set(hour, 0);
      }
      orders.forEach((order: CustomerOrder) => {
        const hour: number = madridHour(new Date(order.createdAt));
        hourlySales.set(hour, (hourlySales.get(hour) ?? 0) + order.total);
      });
      return this.withBarPercent([...hourlySales.entries()].map(([hour, value]) => ({
        label: `${String(hour).padStart(2, '0')}:00`,
        startAt: new Date(madridMidnight(madridDate(from)).getTime() + hour * 3_600_000),
        value,
      })));
    }

    const dailySales: Map<string, number> = new Map<string, number>();
    for (let day: MadridDate = madridDate(from);
      madridCalendarDaysBetween(madridDate(from), day) < madridCalendarDaysBetween(madridDate(from), madridDate(to));
      day = shiftMadridDate(day, 1)) {
      dailySales.set(madridDateKey(madridMidnight(day)), 0);
    }
    orders.forEach((order: CustomerOrder) => {
      const dayKey: string = madridDateKey(new Date(order.createdAt));
      dailySales.set(dayKey, (dailySales.get(dayKey) ?? 0) + order.total);
    });
    return this.withBarPercent([...dailySales.entries()].map(([dayKey, value]) => {
      const [, month, day]: number[] = dayKey.split('-').map(Number);
      return {
        label: `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}`,
        startAt: madridMidnight({
          year: Number(dayKey.slice(0, 4)),
          month,
          day
        }),
        value,
      };
    }));
  }

  private topProducts(
    orders: CustomerOrder[],
    lines: OrderLine[],
    products: Product[],
    totalSalesCents: number
  ): SalesBreakdownItem[] {
    const totals: Map<string, ProductTotals> = new Map<string, ProductTotals>();
    this.forEachNetLine(orders, lines, (line: OrderLine, revenueCents: number) => {
      const product: Product | undefined = products.find(
        (candidate: Product) => candidate.id === line.productId
      );
      if (!product) {
        throw new Error(`No se encuentra el producto ${line.productId} de un pedido.`);
      }
      const current: ProductTotals = totals.get(product.id)
        ?? { product, revenueCents: 0, units: 0 };
      current.revenueCents += revenueCents;
      current.units += line.quantity;
      totals.set(product.id, current);
    });
    const top: ProductTotals[] = [...totals.values()]
      .sort((first: ProductTotals, second: ProductTotals) =>
        second.units - first.units || second.revenueCents - first.revenueCents
      )
      .slice(0, 5);
    return this.withBreakdownPercent(top.map((item: ProductTotals) => ({
      id: item.product.id,
      name: item.product.name,
      revenueCents: item.revenueCents,
      units: item.units,
      sharePercent: 0,
      barPercent: 0
    })), totalSalesCents, (item) => item.units ?? 0);
  }

  private salesByVenue(
    orders: CustomerOrder[],
    venues: Venue[],
    totalSalesCents: number
  ): SalesBreakdownItem[] {
    const totals: Map<string, number> = new Map<string, number>();
    orders.forEach((order: CustomerOrder) => {
      totals.set(order.venueId, (totals.get(order.venueId) ?? 0) + order.total);
    });
    const items: SalesBreakdownItem[] = venues.map((venue: Venue) => ({
      id: venue.id,
      name: venue.name,
      revenueCents: totals.get(venue.id) ?? 0,
      sharePercent: 0,
      barPercent: 0
    }));
    return this.withBreakdownPercent(items, totalSalesCents);
  }

  private salesByCategory(
    orders: CustomerOrder[],
    lines: OrderLine[],
    products: Product[],
    totalSalesCents: number
  ): SalesBreakdownItem[] {
    const totals: Map<Product['category'], number> = new Map<Product['category'], number>();
    this.forEachNetLine(orders, lines, (line: OrderLine, revenueCents: number) => {
      const product: Product | undefined = products.find(
        (candidate: Product) => candidate.id === line.productId
      );
      if (!product) {
        throw new Error(`No se encuentra el producto ${line.productId} de un pedido.`);
      }
      totals.set(product.category, (totals.get(product.category) ?? 0) + revenueCents);
    });
    const items: SalesBreakdownItem[] = (Object.keys(this.categoryNames) as Product['category'][])
      .map((category: Product['category']) => ({
        id: category,
        name: this.categoryNames[category],
        revenueCents: totals.get(category) ?? 0,
        sharePercent: 0,
        barPercent: 0
      }));
    return this.withBreakdownPercent(items, totalSalesCents);
  }

  private forEachNetLine(
    orders: CustomerOrder[],
    lines: OrderLine[],
    callback: (line: OrderLine, revenueCents: number) => void
  ): void {
    orders.forEach((order: CustomerOrder) => {
      const orderLines: OrderLine[] = lines.filter((line: OrderLine) => line.orderId === order.id);
      let discountAssigned: number = 0;
      orderLines.forEach((line: OrderLine, index: number) => {
        const lineDiscount: number = index === orderLines.length - 1
          ? order.discount - discountAssigned
          : order.subtotal === 0
            ? 0
            : Math.floor(order.discount * line.lineTotal / order.subtotal);
        discountAssigned += lineDiscount;
        callback(line, Math.max(0, line.lineTotal - lineDiscount));
      });
    });
  }

  private withBreakdownPercent(
    items: SalesBreakdownItem[],
    totalSalesCents: number,
    barValue: (item: SalesBreakdownItem) => number = (item) => item.revenueCents
  ): SalesBreakdownItem[] {
    const maxValue: number = Math.max(0, ...items.map(barValue));
    return items.map((item: SalesBreakdownItem) => ({
      ...item,
      sharePercent: totalSalesCents === 0 ? 0 : item.revenueCents / totalSalesCents * 100,
      barPercent: maxValue === 0 ? 0 : barValue(item) / maxValue * 100
    }));
  }

  private withBarPercent(
    items: Omit<SalesEvolutionPoint, 'barPercent'>[]
  ): SalesEvolutionPoint[] {
    const maxValue: number = Math.max(0, ...items.map((item) => item.value));
    return items.map((item: Omit<SalesEvolutionPoint, 'barPercent'>) => ({
      ...item,
      barPercent: maxValue === 0 ? 0 : item.value / maxValue * 100
    }));
  }

  private variation(value: number, previousValue: number): number {
    if (previousValue === 0) {
      return value === 0 ? 0 : 100;
    }
    return (value - previousValue) / previousValue * 100;
  }

  private evolutionTitle(from: Date, to: Date): string {
    return this.isOneDay(from, to) ? 'Ventas por hora' : 'Ventas por día';
  }

  private isOneDay(from: Date, to: Date): boolean {
    const fromUtcDay: number = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
    const toUtcDay: number = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
    return madridCalendarDaysBetween(madridDate(from), madridDate(to)) === 1;
  }

}

interface MadridDate {
  year: number;
  month: number;
  day: number;
}

function madridDate(date: Date): MadridDate {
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

function madridDateKey(date: Date): string {
  const parts: MadridDate = madridDate(date);
  return `${parts.year}-${String(parts.month).padStart(2, '0')}-${String(parts.day).padStart(2, '0')}`;
}

function madridHour(date: Date): number {
  return Number(new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Madrid',
    hour: '2-digit',
    hourCycle: 'h23'
  }).format(date));
}

function madridMidnight(date: MadridDate): Date {
  const targetUtc: number = Date.UTC(date.year, date.month - 1, date.day);
  let timestamp: number = targetUtc;
  for (let attempt: number = 0; attempt < 3; attempt += 1) {
    const actual: MadridDate & { hour: number; minute: number } = madridDateTime(new Date(timestamp));
    const representedUtc: number = Date.UTC(
      actual.year,
      actual.month - 1,
      actual.day,
      actual.hour,
      actual.minute
    );
    const difference: number = representedUtc - targetUtc;
    if (difference === 0) {
      break;
    }
    timestamp -= difference;
  }
  return new Date(timestamp);
}

function madridDateTime(date: Date): MadridDate & { hour: number; minute: number } {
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

function shiftMadridDate(date: MadridDate, days: number): MadridDate {
  const shifted: Date = new Date(Date.UTC(date.year, date.month - 1, date.day + days));
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate()
  };
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function madridCalendarDaysBetween(from: MadridDate, to: MadridDate): number {
  return (Date.UTC(to.year, to.month - 1, to.day)
    - Date.UTC(from.year, from.month - 1, from.day)) / DAY_MILLISECONDS;
}
