import { Injectable } from '@angular/core';
import {
  DashboardInsight,
  DashboardSnapshot,
  ForecastVenue,
  ManagerOrder
} from './manager.models';
import { Product } from '../waiter/models/waiter.models';
import { WaiterDataService } from '../waiter/waiter-data.service';

/** Genera avisos accionables del Inicio y mantiene un orden de prioridad estable. */
@Injectable({ providedIn: 'root' })
export class InsightService {
  constructor(private readonly dataService: WaiterDataService) {}

  getInsights(snapshot: DashboardSnapshot, now: Date = new Date()): DashboardInsight[] {
    return this.buildInsights(snapshot, now).slice(0, 5);
  }

  getAlertCount(snapshot: DashboardSnapshot, now: Date = new Date()): number {
    return this.buildInsights(snapshot, now)
      .filter((insight: DashboardInsight) => insight.severity !== 'good')
      .length;
  }

  private buildInsights(snapshot: DashboardSnapshot, now: Date): DashboardInsight[] {
    const insights: DashboardInsight[] = [
      ...this.tpvInsights(snapshot.todayOrders),
      ...this.lowSalesInsights(snapshot.forecast.byVenue, now),
      ...this.surplusInsights(snapshot.bakery),
      ...this.vipInsights(snapshot.customers.vipAtRisk),
      ...this.goodNewsInsights(snapshot.forecast.byVenue, snapshot.todayOrders)
    ];
    return insights;
  }

  private tpvInsights(orders: ManagerOrder[]): DashboardInsight[] {
    const countsByVenue: Map<string, { name: string; count: number }> = new Map();
    for (const order of orders) {
      if (order.status !== 'TPV_ERROR') {
        continue;
      }
      const current = countsByVenue.get(order.storeId) ?? { name: order.storeName, count: 0 };
      current.count += 1;
      countsByVenue.set(order.storeId, current);
    }

    return [...countsByVenue.entries()]
      .sort((first, second) => second[1].count - first[1].count)
      .map(([storeId, details]) => ({
        id: `tpv-${storeId}`,
        severity: 'problem',
        message: `${details.count} ${details.count === 1 ? 'pedido con error' : 'pedidos con error'} de TPV en ${details.name}`,
        detail: 'Revisa su estado antes de volver a enviar los pedidos.',
        actionLabel: 'Ver pedidos',
        route: '/main/manager/analisis/ventas',
        storeId
      }));
  }

  private lowSalesInsights(venues: ForecastVenue[], now: Date): DashboardInsight[] {
    const weekday: string = new Intl.DateTimeFormat('es-ES', { weekday: 'long' })
      .format(now)
      .toLowerCase();
    return venues
      .filter((venue: ForecastVenue) =>
        venue.typicalSalesAtThisTimeCents > 0
        && venue.currentSalesCents < venue.typicalSalesAtThisTimeCents * 0.85
      )
      .map((venue: ForecastVenue) => {
        const belowPercent: number = Math.round(
          (1 - venue.currentSalesCents / venue.typicalSalesAtThisTimeCents) * 100
        );
        return {
          id: `low-sales-${venue.storeId}`,
          severity: 'problem',
          message: `${venue.storeName} va un ${belowPercent} % por debajo de un ${weekday} normal`,
          detail: `${this.formatCurrency(venue.currentSalesCents)} vendidos frente a ${this.formatCurrency(venue.typicalSalesAtThisTimeCents)} habituales a esta hora.`,
          actionLabel: 'Ver ventas',
          route: '/main/manager/analisis/ventas',
          storeId: venue.storeId
        };
      });
  }

  private surplusInsights(snapshot: DashboardSnapshot['bakery']): DashboardInsight[] {
    const productNames: Map<string, string> = new Map(
      this.dataService.getProductsSnapshot().map((product: Product) => [product.id, product.name])
    );
    return snapshot
      .flatMap((venue) => venue.items
        .filter((item) => item.projectedLeftover >= 5)
        .map((item) => ({ ...item, storeId: venue.storeId, storeName: venue.storeName })))
      .sort((first, second) => second.projectedLeftover - first.projectedLeftover)
      .map((item) => ({
        id: `surplus-${item.storeId}-${item.productId}`,
        severity: 'opportunity',
        message: `Sobrarán unos ${item.projectedLeftover} ${this.productLabel(
          productNames.get(item.productId) ?? item.productName,
          item.projectedLeftover
        )} en ${item.storeName}`,
        detail: `Vendidos ${item.soldQuantity} de ${item.openingQuantity} · quedan ${item.remainingQuantity} en vitrina.`,
        actionLabel: 'Activar 2x1',
        route: '/main/manager/promociones/nueva',
        storeId: item.storeId,
        queryParams: {
          productId: item.productId,
          storeId: item.storeId
        }
      }));
  }

  private vipInsights(vipAtRisk: number): DashboardInsight[] {
    if (vipAtRisk === 0) {
      return [];
    }
    const message: string = vipAtRisk === 1
      ? '1 cliente VIP no viene desde hace más de 3 semanas'
      : `${vipAtRisk} clientes VIP no vienen desde hace más de 3 semanas`;
    return [{
      id: 'vip-at-risk',
      severity: 'opportunity',
      message,
      detail: 'No registran una visita en los últimos 21 días.',
      actionLabel: 'Ver clientes',
      route: '/main/manager/clientes',
      storeId: null
    }];
  }

  private goodNewsInsights(
    venues: ForecastVenue[],
    orders: ManagerOrder[]
  ): DashboardInsight[] {
    const strongVenue: ForecastVenue | undefined = venues
      .filter((venue: ForecastVenue) => venue.changePercent > 10)
      .sort((first, second) => second.changePercent - first.changePercent)[0];
    if (strongVenue) {
      return [{
        id: `sales-ahead-${strongVenue.storeId}`,
        severity: 'good',
        message: `${strongVenue.storeName} va un ${Math.round(strongVenue.changePercent)} % por encima de lo normal`,
        detail: `${this.formatCurrency(strongVenue.projectedSalesCents)} previstos frente a ${this.formatCurrency(strongVenue.targetSalesCents)} de objetivo.`,
        actionLabel: 'Ver ventas',
        route: '/main/manager/analisis/ventas',
        storeId: strongVenue.storeId
      }];
    }

    const promotionUses: ManagerOrder[] = orders.filter(
      (order: ManagerOrder) => order.promotionId === 'promo-pastry-two-for-one'
    );
    if (promotionUses.length < 3) {
      return [];
    }
    const croissantPrice: number = this.dataService.getProductsSnapshot()
      .find((product: Product) => product.id === 'pastry-croissant')?.unitPriceCents ?? 0;
    const unitsWithDiscount: number = promotionUses.reduce((total: number, order: ManagerOrder) =>
      total + Math.floor(order.lines
        .filter((line) => line.productId === 'pastry-croissant')
        .reduce((sum: number, line) => sum + line.quantity, 0) / 2), 0);
    const savingsCents: number = unitsWithDiscount * croissantPrice;
    return [{
      id: 'promotion-two-for-one-used',
      severity: 'good',
      message: `El 2x1 de bollería se ha usado ${promotionUses.length} veces hoy (${this.formatCurrency(savingsCents)} en descuentos)`,
      detail: 'La promoción está generando actividad en la vitrina.',
      actionLabel: 'Ver promociones',
      route: '/main/manager/promociones/activas',
      storeId: null
    }];
  }

  private productLabel(name: string, quantity: number): string {
    const normalizedName: string = name.toLowerCase();
    return quantity === 1 ? normalizedName : `${normalizedName}s`;
  }

  private formatCurrency(cents: number): string {
    return new Intl.NumberFormat('es-ES', {
      style: 'currency',
      currency: 'EUR',
      maximumFractionDigits: 0
    }).format(cents / 100);
  }
}
