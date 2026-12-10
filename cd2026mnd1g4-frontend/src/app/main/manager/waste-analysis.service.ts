import { Injectable } from '@angular/core';
import {
  BakeryStockConfirmation,
  CustomerOrder,
  OrderLine,
  Product,
  Venue
} from '../waiter/models/waiter.models';
import { madridDayStart } from './chart-point.util';
import { MonthlyChartData } from './monthly-chart.models';
import { buildMonthlyChart, lastSixMonthBuckets } from './monthly-chart.util';
import { SalesPeriod } from './sales.service';
import { previousComparableRange } from './analysis-period.util';

export interface WasteKpi {
  id: 'utilization' | 'waste' | 'rescued' | 'foodSaved';
  title: string;
  moreIsBetter: boolean;
  value: number;
  secondaryValue: number;
  changePercent: number;
}

export interface WasteProductRow {
  id: string;
  name: string;
  received: number;
  sold: number;
  waste: number;
  wasteCostCents: number;
  stockoutDays: number;
  periodDays: number;
  diagnosis: 'Te quedas corto' | 'Pides de más' | 'Ajustado';
  diagnosisReason: string;
  stockoutTimeTitle: string;
}

export interface WasteSeriesPoint {
  label: string;
  startAt: Date;
  sold: number;
  rescued: number;
  waste: number;
  soldPercent: number;
  rescuedPercent: number;
  wastePercent: number;
}

export interface WasteSuggestedProduct {
  id: string;
  name: string;
  quantity: number;
}

export interface WasteStats {
  kpis: WasteKpi[];
  products: WasteProductRow[];
  seriesTitle: string;
  series: WasteSeriesPoint[];
  monthlyChart: MonthlyChartData;
  suggestedDay: string;
  suggestedVenue: string;
  suggestions: WasteSuggestedProduct[];
}

interface DateRange {
  from: Date;
  to: Date;
}

interface ProductDay {
  dateKey: string;
  venueId: string;
  productId: string;
  received: number;
  sold: number;
  rescued: number;
  waste: number;
  wasteCostCents: number;
  rescuedSalesCents: number;
  unitCostTotalCents: number;
  unitCostQuantity: number;
  stockoutAt: Date | null;
  hasReplenishment: boolean;
}

interface Totals {
  received: number;
  sold: number;
  waste: number;
  wasteCostCents: number;
  rescued: number;
  rescuedSalesCents: number;
  foodSavedGrams: number;
}

interface StockEvent {
  at: Date;
  quantity: number;
  isReceipt: boolean;
}

const WASTE_KPI_CONFIG: Pick<WasteKpi, 'id' | 'title' | 'moreIsBetter'>[] = [
  { id: 'utilization', title: 'Aprovechamiento', moreIsBetter: true },
  { id: 'waste', title: 'Merma', moreIsBetter: false },
  { id: 'rescued', title: 'Rescatado con promos', moreIsBetter: true },
  { id: 'foodSaved', title: 'Comida salvada', moreIsBetter: true }
];

/** Calcula el aprovechamiento de vitrina, la merma y las sugerencias de compra. */
@Injectable({ providedIn: 'root' })
export class WasteAnalysisService {
  private readonly dateFormatter: Intl.DateTimeFormat = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Madrid',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });
  private readonly hourFormatter: Intl.DateTimeFormat = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Madrid',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23'
  });
  private readonly hourOnlyFormatter: Intl.DateTimeFormat = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Madrid',
    hour: '2-digit',
    hourCycle: 'h23'
  });
  getWasteStats(
    orders: CustomerOrder[],
    lines: OrderLine[],
    confirmations: BakeryStockConfirmation[],
    products: Product[],
    venues: Venue[],
    from: Date,
    to: Date,
    venueId: string | null,
    period: SalesPeriod,
    now: Date = new Date()
  ): WasteStats {
    if (from >= to) {
      throw new Error('El periodo de merma debe tener una fecha de inicio anterior a la fecha final.');
    }
    if (venueId !== null && !venues.some((venue: Venue) => venue.id === venueId)) {
      throw new Error('El local seleccionado no existe.');
    }
    const pastryProducts: Product[] = products.filter(
      (product: Product) => product.category === 'pastry' && product.active
    );
    if (pastryProducts.length === 0) {
      throw new Error('No hay productos de bollería activos para calcular la merma.');
    }

    const currentRange: DateRange = { from, to: to < now ? to : now };
    const diagnosisRange: DateRange = this.lastFourWeeksRange(now);
    const previousRange: DateRange = previousComparableRange(from, currentRange.to, period);
    const venueIds: Set<string> = new Set(venues.map((venue: Venue) => venue.id));
    const currentDays: ProductDay[] = this.aggregateDays(
      orders, lines, confirmations, pastryProducts, venueIds, currentRange, venueId
    );
    const diagnosisDays: ProductDay[] = this.aggregateDays(
      orders, lines, confirmations, pastryProducts, venueIds, diagnosisRange, venueId
    );
    const previousDays: ProductDay[] = this.aggregateDays(
      orders, lines, confirmations, pastryProducts, venueIds, previousRange, venueId
    );
    const currentTotals: Totals = this.totals(currentDays, pastryProducts);
    const previousTotals: Totals = this.totals(previousDays, pastryProducts);

    return {
      kpis: WASTE_KPI_CONFIG.map(
        (definition: Pick<WasteKpi, 'id' | 'title' | 'moreIsBetter'>): WasteKpi => ({
          ...definition,
          value: this.kpiValue(definition.id, currentTotals),
          secondaryValue: this.secondaryKpiValue(definition.id, currentTotals),
          changePercent: this.variation(
            this.kpiValue(definition.id, currentTotals),
            this.kpiValue(definition.id, previousTotals)
          )
        })
      ),
      products: this.productRows(
        currentDays,
        diagnosisDays,
        pastryProducts,
        this.periodDayCount(currentRange),
        this.periodDayCount(diagnosisRange)
      ),
      seriesTitle: period === 'today' ? 'Por producto · hoy' : 'Por día',
      series: this.series(currentDays, pastryProducts, period, { from, to }),
      monthlyChart: this.monthlyWasteChart(
        orders, lines, confirmations, pastryProducts, venueIds, venueId, now
      ),
      suggestedDay: this.tomorrowLabel(now),
      suggestedVenue: venueId === null
        ? 'Todos los locales'
        : venues.find((venue: Venue) => venue.id === venueId)?.name
          ?? 'Local seleccionado',
      suggestions: this.suggestions(orders, lines, pastryProducts, venues, venueId, now)
    };
  }

  private monthlyWasteChart(
    orders: CustomerOrder[],
    lines: OrderLine[],
    confirmations: BakeryStockConfirmation[],
    products: Product[],
    venueIds: Set<string>,
    venueId: string | null,
    now: Date
  ): MonthlyChartData {
    const values: Map<string, { bars: number[]; lineValue: number }> = new Map();
    for (const bucket of lastSixMonthBuckets(now)) {
      const monthEnd: Date = new Date(
        bucket.startAt.getFullYear(),
        bucket.startAt.getMonth() + 1,
        1
      );
      const to: Date = monthEnd > now ? new Date(now.getTime() + 1) : monthEnd;
      const range: DateRange = { from: bucket.startAt, to };
      const productDays: ProductDay[] = this.aggregateDays(
        orders, lines, confirmations, products, venueIds, range, venueId
      );
      const wasteCostCents: number = productDays.reduce(
        (sum: number, day: ProductDay) => sum + day.wasteCostCents,
        0
      );
      const salesCents: number = orders.reduce((sum: number, order: CustomerOrder) => {
        const createdAt: Date = new Date(order.createdAt);
        return order.status === 'SENT_TO_TPV'
          && createdAt >= range.from
          && createdAt < range.to
          && (venueId === null || order.venueId === venueId)
          ? sum + order.total
          : sum;
      }, 0);
      values.set(bucket.key, {
        bars: [wasteCostCents],
        lineValue: salesCents === 0 ? 0 : wasteCostCents / salesCents * 100
      });
    }
    return buildMonthlyChart(
      'Evolución de merma',
      'Merma',
      'currency',
      '% merma sobre ventas',
      'percent',
      lastSixMonthBuckets(now),
      values,
      ['Merma'],
      ['#b47a4e']
    );
  }

  private aggregateDays(
    allOrders: CustomerOrder[],
    allLines: OrderLine[],
    confirmations: BakeryStockConfirmation[],
    products: Product[],
    venueIds: Set<string>,
    range: DateRange,
    venueId: string | null
  ): ProductDay[] {
    const orders: CustomerOrder[] = allOrders.filter((order: CustomerOrder) => {
      const createdAt: Date = new Date(order.createdAt);
      return order.status === 'SENT_TO_TPV'
        && createdAt >= range.from
        && createdAt < range.to
        && (venueId === null || order.venueId === venueId);
    });
    const orderById: Map<string, CustomerOrder> = new Map(
      orders.map((order: CustomerOrder) => [order.id, order])
    );
    const rows: Map<string, ProductDay> = new Map();
    const rowFor: (dateKey: string, storeId: string, productId: string) => ProductDay =
      (dateKey: string, storeId: string, productId: string): ProductDay => {
        const key: string = `${dateKey}|${storeId}|${productId}`;
        let row: ProductDay | undefined = rows.get(key);
        if (!row) {
          row = {
            dateKey,
            venueId: storeId,
            productId,
            received: 0,
            sold: 0,
            rescued: 0,
            waste: 0,
            wasteCostCents: 0,
            rescuedSalesCents: 0,
            unitCostTotalCents: 0,
            unitCostQuantity: 0,
            stockoutAt: null,
            hasReplenishment: false
          };
          rows.set(key, row);
        }
        return row;
      };

    for (const confirmation of confirmations) {
      const at: Date = new Date(confirmation.confirmedAt);
      if (at < range.from || at >= range.to) {
        continue;
      }
      const storeId: string = confirmation.venueId;
      if (!venueIds.has(storeId) || (venueId !== null && venueId !== storeId)) {
        continue;
      }
      const dateKey: string = this.dateKey(at);
      for (const product of products) {
        const received: number = confirmation.receivedQuantities[product.id] ?? 0;
        if (received <= 0) {
          continue;
        }
        const row: ProductDay = rowFor(dateKey, storeId, product.id);
        const unitCost: number = confirmation.unitCostsCents[product.id] ?? product.costPrice;
        row.received += received;
        row.unitCostTotalCents += unitCost * received;
        row.unitCostQuantity += received;
        if (confirmation.isReplenishment) {
          row.hasReplenishment = true;
        }
      }
    }

    const linesByOrder: Map<string, OrderLine[]> = new Map();
    for (const line of allLines) {
      if (!orderById.has(line.orderId)) {
        continue;
      }
      const existing: OrderLine[] = linesByOrder.get(line.orderId) ?? [];
      existing.push(line);
      linesByOrder.set(line.orderId, existing);
    }
    const salesEvents = new Map<string, StockEvent[]>();
    for (const order of orders) {
      const date: Date = new Date(order.createdAt);
      const dateKey: string = this.dateKey(date);
      for (const line of linesByOrder.get(order.id) ?? []) {
        const product: Product | undefined = products.find(
          (candidate: Product) => candidate.id === line.productId
        );
        if (!product) {
          continue;
        }
        const row: ProductDay = rowFor(dateKey, order.venueId, product.id);
        row.sold += line.quantity;
        const isRescued: boolean = Boolean(order.promotionId)
          && this.hourOnlyFormatter.format(date) >= '16';
        if (isRescued) {
          row.rescued += line.quantity;
          row.rescuedSalesCents += line.unitPrice * line.quantity;
        }
        const key: string = `${dateKey}|${order.venueId}|${product.id}`;
        const events: StockEvent[] = salesEvents.get(key) ?? [];
        events.push({ at: date, quantity: line.quantity, isReceipt: false });
        salesEvents.set(key, events);
      }
    }
    for (const confirmation of confirmations) {
      const at: Date = new Date(confirmation.confirmedAt);
      if (at < range.from || at >= range.to) {
        continue;
      }
      const storeId: string = confirmation.venueId;
      if (!venueIds.has(storeId) || (venueId !== null && venueId !== storeId)) {
        continue;
      }
      const dateKey: string = this.dateKey(at);
      for (const product of products) {
        const quantity: number = confirmation.receivedQuantities[product.id] ?? 0;
        if (quantity <= 0) {
          continue;
        }
        const key: string = `${dateKey}|${storeId}|${product.id}`;
        const events: StockEvent[] = salesEvents.get(key) ?? [];
        events.push({ at, quantity, isReceipt: true });
        salesEvents.set(key, events);
      }
    }
    for (const [key, events] of salesEvents) {
      let stock: number = 0;
      const row: ProductDay | undefined = rows.get(key);
      events.sort((first: StockEvent, second: StockEvent) =>
        first.at.getTime() - second.at.getTime()
        || Number(second.isReceipt) - Number(first.isReceipt)
      );
      for (const event of events) {
        if (event.isReceipt) {
          stock += event.quantity;
          continue;
        }
        stock -= event.quantity;
        if (stock <= 0 && row && row.stockoutAt === null) {
          row.stockoutAt = event.at;
        }
      }
    }
    for (const row of rows.values()) {
      row.waste = Math.max(0, row.received - row.sold);
      const product: Product | undefined = products.find(
        (candidate: Product) => candidate.id === row.productId
      );
      if (!product) {
        throw new Error(`No se encuentra el producto ${row.productId} en el catálogo.`);
      }
      const averageCost: number = row.unitCostQuantity > 0
        ? row.unitCostTotalCents / row.unitCostQuantity
        : product.costPrice;
      row.wasteCostCents = Math.round(row.waste * averageCost);
    }
    return [...rows.values()];
  }

  private productRows(
    days: ProductDay[],
    diagnosisDays: ProductDay[],
    products: Product[],
    periodDays: number,
    diagnosisPeriodDays: number
  ): WasteProductRow[] {
    const daysByProduct: Map<string, ProductDay[]> = new Map();
    const diagnosisDaysByProduct: Map<string, ProductDay[]> = new Map();
    for (const day of days) {
      const productDays: ProductDay[] = daysByProduct.get(day.productId) ?? [];
      productDays.push(day);
      daysByProduct.set(day.productId, productDays);
    }
    for (const day of diagnosisDays) {
      const productDays: ProductDay[] = diagnosisDaysByProduct.get(day.productId) ?? [];
      productDays.push(day);
      diagnosisDaysByProduct.set(day.productId, productDays);
    }
    return products.map((product: Product): WasteProductRow => {
      const productDays: ProductDay[] = daysByProduct.get(product.id) ?? [];
      const diagnosticProductDays: ProductDay[] =
        diagnosisDaysByProduct.get(product.id) ?? [];
      const received: number = productDays.reduce((sum: number, row: ProductDay) => sum + row.received, 0);
      const sold: number = productDays.reduce((sum: number, row: ProductDay) => sum + row.sold, 0);
      const waste: number = productDays.reduce((sum: number, row: ProductDay) => sum + row.waste, 0);
      const wasteCostCents: number = productDays.reduce(
        (sum: number, row: ProductDay) => sum + row.wasteCostCents, 0
      );
      const diagnosisReceived: number = diagnosticProductDays.reduce(
        (sum: number, row: ProductDay) => sum + row.received, 0
      );
      const diagnosisWaste: number = diagnosticProductDays.reduce(
        (sum: number, row: ProductDay) => sum + row.waste, 0
      );
      const stockoutDates: Set<string> = new Set(
        diagnosticProductDays
          .filter((row: ProductDay) => row.stockoutAt !== null)
          .map((row: ProductDay) => row.dateKey)
      );
      const replenishmentDates: Set<string> = new Set(
        diagnosticProductDays
          .filter((row: ProductDay) => row.hasReplenishment)
          .map((row: ProductDay) => row.dateKey)
      );
      const diagnosisStockoutDays: number = stockoutDates.size;
      const diagnosisReplenishmentDays: number = replenishmentDates.size;
      const wasteRatio: number = diagnosisReceived === 0
        ? 0
        : diagnosisWaste / diagnosisReceived;
      const isShort: boolean = diagnosisStockoutDays > diagnosisPeriodDays / 2
        || (diagnosisReplenishmentDays >= 2
          && diagnosisReplenishmentDays > diagnosisPeriodDays / 4);
      const isOverstocked: boolean = diagnosisStockoutDays <= diagnosisPeriodDays / 2
        && wasteRatio > 0.15;
      const diagnosis: WasteProductRow['diagnosis'] = isShort
        ? 'Te quedas corto'
        : isOverstocked ? 'Pides de más' : 'Ajustado';
      const diagnosisReason: string = isShort
        ? diagnosisStockoutDays > diagnosisPeriodDays / 2
          ? `Se agota ${diagnosisStockoutDays} de ${diagnosisPeriodDays} días`
          : `Reposiciones urgentes en ${diagnosisReplenishmentDays} de ${diagnosisPeriodDays} días`
        : isOverstocked
          ? `Sobra un ${Math.round(wasteRatio * 100)} % de lo recibido`
          : 'El recibido y las ventas están equilibrados en este periodo';
      const stockoutMinutes: number[] = productDays
        .filter((row: ProductDay) => row.stockoutAt !== null)
        .map((row: ProductDay) => {
          const parts = this.hourFormatter.formatToParts(row.stockoutAt!);
          return Number(parts.find((part) => part.type === 'hour')?.value) * 60
            + Number(parts.find((part) => part.type === 'minute')?.value);
        });
      const averageStockoutTime: string = stockoutMinutes.length === 0
        ? '—'
        : this.formatMinutes(Math.round(
          stockoutMinutes.reduce((sum: number, minutes: number) => sum + minutes, 0)
          / stockoutMinutes.length
        ));
      const currentStockoutDates: Set<string> = new Set(
        productDays
          .filter((row: ProductDay) => row.stockoutAt !== null)
          .map((row: ProductDay) => row.dateKey)
      );
      const stockoutTimeTitle: string = averageStockoutTime === '—'
        ? 'No se agotó en este periodo'
        : `Hora habitual de agotado: ${averageStockoutTime}`;
      return {
        id: product.id,
        name: product.name,
        received,
        sold,
        waste,
        wasteCostCents,
        stockoutDays: currentStockoutDates.size,
        periodDays,
        diagnosis,
        diagnosisReason,
        stockoutTimeTitle
      };
    });
  }

  private totals(days: ProductDay[], products: Product[]): Totals {
    const total: Totals = days.reduce((sum: Totals, row: ProductDay) => {
      const product: Product | undefined = products.find(
        (candidate: Product) => candidate.id === row.productId
      );
      if (!product) {
        throw new Error(`No se encuentra el producto ${row.productId} en el catálogo.`);
      }
      sum.received += row.received;
      sum.sold += row.sold;
      sum.waste += row.waste;
      sum.wasteCostCents += row.wasteCostCents;
      sum.rescued += row.rescued;
      sum.rescuedSalesCents += row.rescuedSalesCents;
      sum.foodSavedGrams += row.rescued * product.unitWeightGrams;
      return sum;
    }, {
      received: 0,
      sold: 0,
      waste: 0,
      wasteCostCents: 0,
      rescued: 0,
      rescuedSalesCents: 0,
      foodSavedGrams: 0
    });
    return total;
  }

  private series(
    days: ProductDay[],
    products: Product[],
    period: SalesPeriod,
    range: DateRange
  ): WasteSeriesPoint[] {
    const bucketMap: Map<string, { sold: number; rescued: number; waste: number }> = new Map();
    if (period === 'today') {
      for (const product of products) {
        bucketMap.set(product.id, { sold: 0, rescued: 0, waste: 0 });
      }
      for (const day of days) {
        const bucket = bucketMap.get(day.productId);
        if (bucket) {
          bucket.sold += Math.max(0, day.sold - day.rescued);
          bucket.rescued += day.rescued;
          bucket.waste += day.waste;
        }
      }
    } else {
      const firstDate: Date = new Date(`${this.dateKey(range.from)}T12:00:00Z`);
      const lastDate: Date = new Date(`${this.dateKey(new Date(range.to.getTime() - 1))}T12:00:00Z`);
      for (const date: Date = new Date(firstDate); date <= lastDate; date.setUTCDate(date.getUTCDate() + 1)) {
        const key: string = this.dateKey(date);
        bucketMap.set(key, { sold: 0, rescued: 0, waste: 0 });
      }
      for (const day of days) {
        const bucket = bucketMap.get(day.dateKey) ?? { sold: 0, rescued: 0, waste: 0 };
        bucket.sold += Math.max(0, day.sold - day.rescued);
        bucket.rescued += day.rescued;
        bucket.waste += day.waste;
        bucketMap.set(day.dateKey, bucket);
      }
    }
    const peak: number = Math.max(1, ...[...bucketMap.values()].map(
      (bucket) => bucket.sold + bucket.rescued + bucket.waste
    ));
    const bucketEntries = [...bucketMap.entries()];
    if (period !== 'today') {
      bucketEntries.sort(([firstKey], [secondKey]) => firstKey.localeCompare(secondKey));
    }
    return bucketEntries.map(([key, bucket]) => ({
      label: period === 'today'
        ? products.find((product: Product) => product.id === key)?.name ?? key
        : this.shortDate(key),
      startAt: period === 'today' ? range.from : madridDayStart(key),
      sold: bucket.sold,
      rescued: bucket.rescued,
      waste: bucket.waste,
      soldPercent: bucket.sold / peak * 100,
      rescuedPercent: bucket.rescued / peak * 100,
      wastePercent: bucket.waste / peak * 100
    }));
  }

  private suggestions(
    orders: CustomerOrder[],
    lines: OrderLine[],
    products: Product[],
    venues: Venue[],
    venueId: string | null,
    now: Date
  ): WasteSuggestedProduct[] {
    const tomorrow: Date = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);
    const dates: Set<string> = new Set();
    for (let week: number = 1; week <= 4; week += 1) {
      const date: Date = new Date(tomorrow);
      date.setDate(tomorrow.getDate() - week * 7);
      dates.add(this.dateKey(date));
    }
    const orderById: Map<string, CustomerOrder> = new Map(
      orders.map((order: CustomerOrder) => [order.id, order])
    );
    return products.map((product: Product) => {
      let sold: number = 0;
      for (const line of lines) {
        if (line.productId !== product.id) {
          continue;
        }
        const order: CustomerOrder | undefined = orderById.get(line.orderId);
        if (order && dates.has(this.dateKey(new Date(order.createdAt)))
          && (venueId === null || order.venueId === venueId)) {
          sold += line.quantity;
        }
      }
      return {
        id: product.id,
        name: product.name,
        quantity: Math.ceil((sold / 4) * 1.1)
      };
    });
  }

  private periodDayCount(range: DateRange): number {
    const firstDay: Date = new Date(`${this.dateKey(range.from)}T12:00:00Z`);
    const lastDay: Date = new Date(`${this.dateKey(new Date(range.to.getTime() - 1))}T12:00:00Z`);
    return Math.max(
      1,
      Math.round((lastDay.getTime() - firstDay.getTime()) / 86_400_000) + 1
    );
  }

  private lastFourWeeksRange(now: Date): DateRange {
    const from: Date = new Date(now);
    from.setHours(0, 0, 0, 0);
    from.setDate(from.getDate() - 27);
    return { from, to: now };
  }

  private kpiValue(id: WasteKpi['id'], totals: Totals): number {
    switch (id) {
      case 'utilization':
        return totals.received === 0 ? 0 : totals.sold / totals.received * 100;
      case 'waste':
        return totals.waste;
      case 'rescued':
        return totals.rescued;
      case 'foodSaved':
        return totals.foodSavedGrams / 1000;
    }
  }

  private secondaryKpiValue(id: WasteKpi['id'], totals: Totals): number {
    if (id === 'waste') {
      return totals.wasteCostCents;
    }
    if (id === 'rescued') {
      return totals.rescuedSalesCents;
    }
    return 0;
  }

  private variation(value: number, previousValue: number): number {
    if (previousValue === 0) {
      return value === 0 ? 0 : 100;
    }
    return (value - previousValue) / previousValue * 100;
  }

  private dateKey(date: Date): string {
    return this.dateFormatter.format(date);
  }

  private shortDate(dateKey: string): string {
    return new Intl.DateTimeFormat('es-ES', {
      timeZone: 'Europe/Madrid',
      weekday: 'short',
      day: 'numeric'
    }).format(new Date(`${dateKey}T12:00:00Z`));
  }

  private tomorrowLabel(now: Date): string {
    const tomorrow: Date = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    return new Intl.DateTimeFormat('es-ES', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      timeZone: 'Europe/Madrid'
    }).format(tomorrow);
  }

  private formatMinutes(totalMinutes: number): string {
    const hour: number = Math.floor(totalMinutes / 60);
    const minute: number = totalMinutes % 60;
    return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
  }
}
