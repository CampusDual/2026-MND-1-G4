import { Injectable } from '@angular/core';
import {
  DashboardAlert,
  DashboardMetric,
  DashboardMetricKey,
  DashboardSnapshot,
  ManagerOrder,
  VenueMetricValue
} from './manager.models';
import { Product, Store } from '../waiter/models/waiter.models';
import { WaiterDataService } from '../waiter/waiter-data.service';

interface MetricTotals {
  sales: number;
  orders: number;
  identifiedOrders: number;
}

/** Calcula las métricas y alertas del panel a partir de los pedidos compartidos. */
@Injectable({ providedIn: 'root' })
export class DashboardService {
  constructor(private readonly dataService: WaiterDataService) {}

  getSnapshot(storeId: string | null, now: Date = new Date()): DashboardSnapshot {
    const activeStores: Store[] = this.dataService.getActiveStores();
    const relevantStores: Store[] = storeId
      ? activeStores.filter((store: Store) => store.id === storeId)
      : activeStores;
    const orders: ManagerOrder[] = this.dataService.getDashboardOrders();
    const todayOrders: ManagerOrder[] = this.ordersForDate(orders, now, relevantStores);
    const previousDate: Date = new Date(now);
    previousDate.setDate(now.getDate() - 7);
    const previousOrders: ManagerOrder[] = this.ordersForDate(orders, previousDate, relevantStores);

    return {
      metrics: this.buildMetrics(relevantStores, todayOrders, previousOrders),
      orders: todayOrders.slice(0, 8),
      alerts: this.getAlerts(storeId, now, orders, relevantStores)
    };
  }

  getAlertCount(storeId: string | null, now: Date = new Date()): number {
    const activeStores: Store[] = this.dataService.getActiveStores();
    const relevantStores: Store[] = storeId
      ? activeStores.filter((store: Store) => store.id === storeId)
      : activeStores;
    return this.getAlerts(
      storeId,
      now,
      this.dataService.getDashboardOrders(),
      relevantStores
    ).length;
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

  private getAlerts(
    storeId: string | null,
    now: Date,
    orders: ManagerOrder[],
    stores: Store[]
  ): DashboardAlert[] {
    const activeStoreIds: Set<string> = new Set(stores.map((store: Store) => store.id));
    const todayErrors: DashboardAlert[] = this.ordersForDate(orders, now, stores)
      .filter((order: ManagerOrder) => order.status === 'TPV_ERROR')
      .map((order: ManagerOrder) => ({
        id: `tpv-${order.id}`,
        type: 'TPV_ERROR',
        title: `Pedido con error de TPV · ${order.storeName}`,
        description: `${order.waiterName} · ${this.formatTime(order.createdAt)}`,
        storeId: order.storeId,
        createdAt: order.createdAt
      }));

    const lowSalesAlerts: DashboardAlert[] = this.lowSalesAlerts(
      storeId,
      now,
      orders,
      stores,
      activeStoreIds
    );
    return [...todayErrors, ...lowSalesAlerts];
  }

  private lowSalesAlerts(
    storeId: string | null,
    now: Date,
    orders: ManagerOrder[],
    stores: Store[],
    activeStoreIds: Set<string>
  ): DashboardAlert[] {
    const products: Product[] = this.dataService.getProductsSnapshot();
    const endDate: Date = new Date(now);
    endDate.setHours(23, 59, 59, 999);
    const startDate: Date = new Date(now);
    startDate.setDate(now.getDate() - 6);
    startDate.setHours(0, 0, 0, 0);
    const weekOrders: ManagerOrder[] = orders.filter((order: ManagerOrder) => {
      const createdAt: Date = new Date(order.createdAt);
      return activeStoreIds.has(order.storeId)
        && createdAt >= startDate
        && createdAt <= endDate
        && (!storeId || order.storeId === storeId);
    });
    const targetStores: Store[] = storeId
      ? stores.filter((store: Store) => store.id === storeId)
      : stores;
    const alerts: DashboardAlert[] = [];

    for (const store of targetStores) {
      const storeOrders: ManagerOrder[] = weekOrders.filter(
        (order: ManagerOrder) => order.storeId === store.id
      );
      const soldQuantities: Map<string, number> = new Map(
        products.map((product: Product) => [product.id, 0])
      );
      for (const order of storeOrders) {
        for (const line of order.lines) {
          soldQuantities.set(
            line.productId,
            (soldQuantities.get(line.productId) ?? 0) + line.quantity
          );
        }
      }

      const averageQuantity: number = [...soldQuantities.values()].reduce(
        (total: number, quantity: number) => total + quantity,
        0
      ) / Math.max(products.length, 1);
      const threshold: number = averageQuantity / 2;
      for (const product of products) {
        const quantity: number = soldQuantities.get(product.id) ?? 0;
        if (quantity >= threshold) {
          continue;
        }
        const suggestion: string = product.category === 'pastry'
          ? 'Sugerencia: 2x1 en la última hora por ser perecedero.'
          : 'Sugerencia: promoción de −20 %.';
        alerts.push({
          id: `low-sales-${store.id}-${product.id}`,
          type: 'LOW_SALES',
          title: `Pocas ventas: ${product.name} · ${store.name}`,
          description: `${quantity} unidades en 7 días. ${suggestion}`,
          storeId: store.id,
          createdAt: null
        });
      }
    }
    return alerts;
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

  private variationPercent(current: number, previous: number): number {
    if (previous === 0) {
      return current === 0 ? 0 : 100;
    }
    return (current - previous) / previous * 100;
  }

  private localDateKey(date: Date): string {
    const year: number = date.getFullYear();
    const month: string = String(date.getMonth() + 1).padStart(2, '0');
    const day: string = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  private formatTime(dateTime: string): string {
    return new Intl.DateTimeFormat('es-ES', {
      hour: '2-digit',
      minute: '2-digit'
    }).format(new Date(dateTime));
  }
}
