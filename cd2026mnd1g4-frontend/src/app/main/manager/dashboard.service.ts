import { Injectable } from '@angular/core';
import {
  BakeryForecastItem,
  BakeryVenueForecast,
  CustomerSummary,
  DashboardForecast,
  DashboardMetric,
  DashboardMetricKey,
  DashboardSnapshot,
  ForecastSalesPoint,
  ForecastVenue,
  ManagerOrder,
  VenueMetricValue
} from './manager.models';
import { DemoCustomer } from '../waiter/demo-data/demo-data.models';
import { CustomerOrder, OrderLine, Product, Store } from '../waiter/models/waiter.models';
import { WaiterDataService } from '../waiter/waiter-data.service';
import { MonthlyChartData } from './monthly-chart.models';
import { buildMonthlyChart, lastSixMonthBuckets, monthKey } from './monthly-chart.util';

interface MetricTotals {
  sales: number;
  orders: number;
  identifiedOrders: number;
}

interface SalesPeriod {
  current: number;
  typicalAtThisTime: number;
  projected: number;
  target: number;
  changePercent: number;
}

/** Calcula los indicadores y el contexto diario del panel del gerente. */
@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly openingHour: number = 7;
  private readonly closingHour: number = 20;

  constructor(private readonly dataService: WaiterDataService) {}

  getSnapshot(storeId: string | null, now: Date = new Date()): DashboardSnapshot {
    const activeStores: Store[] = this.dataService.getActiveStores();
    const relevantStores: Store[] = storeId
      ? activeStores.filter((store: Store) => store.id === storeId)
      : activeStores;
    const orders: ManagerOrder[] = this.dataService.getDashboardOrders();
    const todayOrders: ManagerOrder[] = this.ordersForDate(orders, now, relevantStores)
      .filter((order: ManagerOrder) => new Date(order.createdAt) <= now);
    const previousDate: Date = new Date(now);
    previousDate.setDate(now.getDate() - 7);
    const previousOrders: ManagerOrder[] = this.ordersForDate(orders, previousDate, relevantStores);
    const forecastByVenue: ForecastVenue[] = relevantStores.map((store: Store) => {
      const period: SalesPeriod = this.salesPeriod(store, orders, now);
      return {
        storeId: store.id,
        storeName: store.name,
        currentSalesCents: period.current,
        typicalSalesAtThisTimeCents: period.typicalAtThisTime,
        projectedSalesCents: period.projected,
        targetSalesCents: period.target,
        changePercent: period.changePercent,
        hourlySales: this.hourlySales(store, orders, now)
      };
    });
    const forecast: DashboardForecast = this.aggregateForecast(forecastByVenue);

    return {
      metrics: this.buildMetrics(relevantStores, todayOrders, previousOrders),
      todayOrders,
      forecast,
      bakery: this.getBakeryForecast(relevantStores, now),
      customers: this.getCustomerSummary(relevantStores, orders, todayOrders, now)
    };
  }

  getMonthlySummaryChart(storeId: string | null, now: Date = new Date()): MonthlyChartData {
    const orders: CustomerOrder[] = this.dataService.getSalesOrders();
    const lines: OrderLine[] = this.dataService.getSalesOrderLines();
    const products: Product[] = this.dataService.getProductsSnapshot();
    const productsById: Map<string, Product> = new Map(
      products.map((product: Product) => [product.id, product])
    );
    const ordersById: Map<string, CustomerOrder> = new Map();
    const monthly = new Map<string, { sales: number; orders: number; costs: number }>();
    let hasCostData: boolean = false;

    for (const order of orders) {
      const createdAt: Date = new Date(order.createdAt);
      if (createdAt > now || (storeId !== null && order.venueId !== storeId)) {
        continue;
      }
      const key: string = monthKey(createdAt);
      const totals = monthly.get(key) ?? { sales: 0, orders: 0, costs: 0 };
      totals.sales += order.total;
      totals.orders += 1;
      monthly.set(key, totals);
      ordersById.set(order.id, order);
    }

    for (const line of lines) {
      const order: CustomerOrder | undefined = ordersById.get(line.orderId);
      const product: Product | undefined = productsById.get(line.productId);
      if (!order || !product) {
        continue;
      }
      const key: string = monthKey(new Date(order.createdAt));
      const totals = monthly.get(key);
      if (totals) {
        const unitCostCents: number = product.costCents > 0
          ? product.costCents
          : Math.round(product.costPrice * 100);
        if (unitCostCents > 0) {
          hasCostData = true;
          totals.costs += unitCostCents * line.quantity;
        }
      }
    }

    const values: Map<string, { bars: number[]; lineValue: number }> = new Map();
    for (const bucket of lastSixMonthBuckets(now)) {
      const totals = monthly.get(bucket.key) ?? { sales: 0, orders: 0, costs: 0 };
      values.set(bucket.key, {
        bars: [totals.sales],
        lineValue: hasCostData
          ? totals.sales === 0 ? 0 : Math.max(0, (totals.sales - totals.costs) / totals.sales * 100)
          : totals.orders === 0 ? 0 : Math.round(totals.sales / totals.orders)
      });
    }
    return buildMonthlyChart(
      'Evolución de ventas',
      'Ventas',
      'currency',
      hasCostData ? 'Margen' : 'Ticket medio',
      hasCostData ? 'percent' : 'currency',
      lastSixMonthBuckets(now),
      values,
      ['Ventas'],
      ['#8b6246']
    );
  }

  private buildMetrics(
    stores: Store[],
    todayOrders: ManagerOrder[],
    previousOrders: ManagerOrder[]
  ): DashboardMetric[] {
    const values: { key: DashboardMetricKey; label: string }[] = [
      { key: 'sales', label: 'Ventas' },
      { key: 'orders', label: 'Pedidos' },
      { key: 'averageTicket', label: 'Ticket medio' },
      { key: 'loyalty', label: '% fidelización' }
    ];

    return values.map(({ key, label }) => {
      const currentTotals: MetricTotals = this.totals(todayOrders);
      const previousTotals: MetricTotals = this.totals(previousOrders);
      const value: number = this.metricValue(key, currentTotals);
      const previousValue: number = this.metricValue(key, previousTotals);
      const byVenue: VenueMetricValue[] = stores.map((store: Store) => {
        const venueOrders: ManagerOrder[] = todayOrders.filter(
          (order: ManagerOrder) => order.storeId === store.id
        );
        return {
          storeId: store.id,
          storeName: store.name,
          value: this.metricValue(key, this.totals(venueOrders))
        };
      });

      return {
        key,
        label,
        value,
        previousValue,
        changePercent: this.variationPercent(value, previousValue),
        byVenue
      };
    });
  }

  private salesPeriod(store: Store, orders: ManagerOrder[], now: Date): SalesPeriod {
    const comparableDays: Date[] = [7, 14, 21, 28].map((daysAgo: number) => {
      const date: Date = new Date(now);
      date.setDate(now.getDate() - daysAgo);
      return date;
    });
    const comparableSales: number[] = comparableDays.map((date: Date) => {
      const dayOrders: ManagerOrder[] = this.ordersForDate(orders, date, [store]);
      return this.salesUntil(dayOrders, now);
    });
    const comparableTotals: number[] = comparableDays.map((date: Date) =>
      this.salesUntil(this.ordersForDate(orders, date, [store]), null)
    );
    const target: number = this.average(comparableTotals);
    const averageSalesAtThisTime: number = this.average(comparableSales);
    const averageProgress: number = target === 0 ? 0 : averageSalesAtThisTime / target;
    const current: number = this.salesUntil(
      this.ordersForDate(orders, now, [store]).filter(
        (order: ManagerOrder) => new Date(order.createdAt) <= now
      ),
      null
    );
    const projected: number = averageProgress > 0 ? current / averageProgress : current;

    return {
      current,
      typicalAtThisTime: averageSalesAtThisTime,
      projected,
      target,
      changePercent: this.variationPercent(projected, target)
    };
  }

  private hourlySales(store: Store, orders: ManagerOrder[], now: Date): ForecastSalesPoint[] {
    const endHour: number = Math.max(
      this.openingHour,
      Math.min(this.closingHour, this.timeOfDay(now) / 60)
    );
    const hours: number[] = [];
    for (let hour: number = this.openingHour; hour < Math.floor(endHour); hour += 1) {
      hours.push(hour);
    }
    if (hours.length === 0 || hours[hours.length - 1] !== endHour) {
      hours.push(endHour);
    }

    const comparableDates: Date[] = [7, 14, 21, 28].map((daysAgo: number) => {
      const date: Date = new Date(now);
      date.setDate(now.getDate() - daysAgo);
      return date;
    });
    const currentDayOrders: ManagerOrder[] = this.ordersForDate(orders, now, [store])
      .filter((order: ManagerOrder) => new Date(order.createdAt) <= now);
    const comparableDayOrders: ManagerOrder[][] = comparableDates.map(
      (date: Date) => this.ordersForDate(orders, date, [store])
    );

    return hours.map((hour: number) => {
      const currentTime: Date = this.dateAtHour(now, hour);
      const typicalSalesCents: number = this.average(comparableDayOrders.map(
        (dayOrders: ManagerOrder[], index: number) =>
          this.salesUntil(dayOrders, this.dateAtHour(comparableDates[index], hour))
      ));
      const startAt: Date = new Date(now);
      startAt.setHours(Math.floor(hour), 0, 0, 0);
      return {
        hour,
        startAt,
        currentSalesCents: this.salesUntil(currentDayOrders, currentTime),
        typicalSalesCents
      };
    });
  }

  private salesUntil(orders: ManagerOrder[], time: Date | null): number {
    return orders.reduce((sales: number, order: ManagerOrder) => {
      const createdAt: Date = new Date(order.createdAt);
      return sales + (time === null || this.timeOfDay(createdAt) <= this.timeOfDay(time)
        ? order.totalCents
        : 0);
    }, 0);
  }

  private aggregateForecast(venues: ForecastVenue[]): DashboardForecast {
    const currentSalesCents: number = venues.reduce(
      (total: number, venue: ForecastVenue) => total + venue.currentSalesCents,
      0
    );
    const projectedSalesCents: number = venues.reduce(
      (total: number, venue: ForecastVenue) => total + venue.projectedSalesCents,
      0
    );
    const targetSalesCents: number = venues.reduce(
      (total: number, venue: ForecastVenue) => total + venue.targetSalesCents,
      0
    );
    const hourlySales: ForecastSalesPoint[] = venues[0]?.hourlySales.map(
      (point: ForecastSalesPoint, index: number) => ({
        hour: point.hour,
        startAt: point.startAt,
        currentSalesCents: venues.reduce(
          (total: number, venue: ForecastVenue) =>
            total + (venue.hourlySales[index]?.currentSalesCents ?? 0),
          0
        ),
        typicalSalesCents: venues.reduce(
          (total: number, venue: ForecastVenue) =>
            total + (venue.hourlySales[index]?.typicalSalesCents ?? 0),
          0
        )
      })
    ) ?? [];

    return {
      currentSalesCents,
      projectedSalesCents,
      targetSalesCents,
      changePercent: this.variationPercent(projectedSalesCents, targetSalesCents),
      progressPercent: targetSalesCents === 0 ? 0 : currentSalesCents / targetSalesCents * 100,
      projectedProgressPercent: targetSalesCents === 0 ? 0 : projectedSalesCents / targetSalesCents * 100,
      hourlySales,
      byVenue: venues
    };
  }

  private getBakeryForecast(stores: Store[], now: Date): BakeryVenueForecast[] {
    const elapsedHours: number = Math.max(
      0.25,
      Math.min(this.closingHour - this.openingHour, this.timeOfDay(now) / 60 - this.openingHour)
    );
    const remainingHours: number = Math.max(0, this.closingHour - this.timeOfDay(now) / 60);
    const products: Product[] = this.dataService.getProductsSnapshot().filter(
      (product: Product) => product.category === 'pastry'
    );
    return stores.map((store: Store): BakeryVenueForecast => {
      const items: BakeryForecastItem[] = this.dataService
        .getBakeryStockSnapshot(store.id)
        .map((stock): BakeryForecastItem => {
        const product: Product | undefined = products.find(
          (candidate: Product) => candidate.id === stock.productId
        );
        if (!product) {
          throw new Error(`No se encuentra el producto de vitrina ${stock.productId}.`);
        }
        const expectedFutureSales: number = stock.soldQuantity / elapsedHours * remainingHours;
        return {
          productId: stock.productId,
          productName: stock.productName,
          openingQuantity: stock.openingQuantity,
          soldQuantity: stock.soldQuantity,
          remainingQuantity: stock.quantity,
          projectedLeftover: Math.max(0, Math.round(stock.quantity - expectedFutureSales))
        };
      });
      return { storeId: store.id, storeName: store.name, items };
    });
  }

  private getCustomerSummary(
    stores: Store[],
    orders: ManagerOrder[],
    todayOrders: ManagerOrder[],
    now: Date
  ): CustomerSummary {
    const customers: DemoCustomer[] = this.dataService.getDemoCustomers();
    const byVenue = stores.map((store: Store) => {
      const todayVenueOrders: ManagerOrder[] = todayOrders.filter(
        (order: ManagerOrder) => order.storeId === store.id
      );
      const seenToday: Set<string> = new Set();
      for (const order of todayVenueOrders) {
        if (order.customerId !== null) {
          seenToday.add(order.customerId);
        }
      }
      const newToday: number = customers.filter((customer: DemoCustomer) =>
        customer.created_day_offset === 0 && customer.store_ids.includes(store.id)
      ).length;
      const vipAtRisk: number = customers.filter((customer: DemoCustomer) =>
        customer.segment === 'VIP'
        && customer.store_ids.includes(store.id)
        && this.daysSinceLastVisit(customer.id, orders, [store], now) > 21
      ).length;
      return {
        storeId: store.id,
        storeName: store.name,
        identifiedToday: seenToday.size,
        newToday,
        vipAtRisk
      };
    });
    const relevantStoreIds: Set<string> = new Set(stores.map((store: Store) => store.id));
    const identifiedToday: Set<string> = new Set(
      todayOrders
        .filter((order: ManagerOrder) => order.customerId !== null)
        .map((order: ManagerOrder) => order.customerId)
        .filter((customerId): customerId is string => customerId !== null)
    );
    return {
      identifiedToday: identifiedToday.size,
      newToday: customers.filter((customer: DemoCustomer) =>
        customer.created_day_offset === 0
        && customer.store_ids.some((storeId: string) => relevantStoreIds.has(storeId))
      ).length,
      vipAtRisk: customers.filter((customer: DemoCustomer) =>
        customer.segment === 'VIP'
        && customer.store_ids.some((storeId: string) => relevantStoreIds.has(storeId))
        && this.daysSinceLastVisit(customer.id, orders, stores, now) > 21
      ).length,
      byVenue
    };
  }

  private daysSinceLastVisit(
    customerId: string,
    orders: ManagerOrder[],
    stores: Store[],
    now: Date
  ): number {
    const lastVisit: number = orders
      .filter((order: ManagerOrder) =>
        order.customerId === customerId
        && stores.some((store: Store) => store.id === order.storeId)
        && new Date(order.createdAt) <= now
      )
      .reduce(
        (latest: number, order: ManagerOrder) => Math.max(latest, new Date(order.createdAt).getTime()),
        0
      );
    return lastVisit === 0
      ? Number.POSITIVE_INFINITY
      : Math.floor((now.getTime() - lastVisit) / 86_400_000);
  }

  private ordersForDate(orders: ManagerOrder[], date: Date, stores: Store[]): ManagerOrder[] {
    const dateKey: string = this.localDateKey(date);
    const activeStoreIds: Set<string> = new Set(stores.map((store: Store) => store.id));
    return orders.filter((order: ManagerOrder) =>
      activeStoreIds.has(order.storeId)
      && this.localDateKey(new Date(order.createdAt)) === dateKey
    );
  }

  private totals(orders: ManagerOrder[]): MetricTotals {
    return orders.reduce((totals: MetricTotals, order: ManagerOrder) => ({
      sales: totals.sales + order.totalCents,
      orders: totals.orders + 1,
      identifiedOrders: totals.identifiedOrders + (order.customerId ? 1 : 0)
    }), { sales: 0, orders: 0, identifiedOrders: 0 });
  }

  private metricValue(key: DashboardMetricKey, totals: MetricTotals): number {
    switch (key) {
      case 'sales':
        return totals.sales;
      case 'orders':
        return totals.orders;
      case 'averageTicket':
        return totals.orders === 0 ? 0 : totals.sales / totals.orders;
      case 'loyalty':
        return totals.orders === 0 ? 0 : totals.identifiedOrders / totals.orders * 100;
    }
  }

  private average(values: number[]): number {
    return values.length === 0
      ? 0
      : values.reduce((total: number, value: number) => total + value, 0) / values.length;
  }

  private variationPercent(current: number, previous: number): number {
    if (previous === 0) {
      return current === 0 ? 0 : 100;
    }
    return (current - previous) / previous * 100;
  }

  private timeOfDay(date: Date): number {
    return date.getHours() * 60 + date.getMinutes() + date.getSeconds() / 60;
  }

  private dateAtHour(date: Date, hour: number): Date {
    const point: Date = new Date(date);
    const totalMinutes: number = Math.round(hour * 60);
    point.setHours(Math.floor(totalMinutes / 60), totalMinutes % 60, 59, 999);
    return point;
  }

  private localDateKey(date: Date): string {
    const year: number = date.getFullYear();
    const month: string = String(date.getMonth() + 1).padStart(2, '0');
    const day: string = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
}
