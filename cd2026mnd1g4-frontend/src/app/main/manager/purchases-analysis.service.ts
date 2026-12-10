import { Injectable } from '@angular/core';
import { DemoSupplierOrder } from '../waiter/demo-data/demo-data.models';
import { CustomerOrder } from '../waiter/models/waiter.models';
import { WaiterDataService } from '../waiter/waiter-data.service';
import { MonthlyChartData } from './monthly-chart.models';
import { buildMonthlyChart, lastSixMonthBuckets, monthKey } from './monthly-chart.util';

/** Agrupa compras de proveedores y ventas compartidas para el análisis mensual. */
@Injectable({ providedIn: 'root' })
export class PurchasesAnalysisService {
  constructor(private readonly dataService: WaiterDataService) {}

  getMonthlyChart(venueId: string | null, now: Date = new Date()): MonthlyChartData {
    const suppliers: DemoSupplierOrder[] = this.dataService.getDemoSupplierOrders();
    const salesOrders: CustomerOrder[] = this.dataService.getSalesOrders();
    const salesByMonth: Map<string, number> = new Map();
    const purchasesByMonth: Map<string, number> = new Map();

    for (const order of salesOrders) {
      const createdAt: Date = new Date(order.createdAt);
      if (order.status !== 'SENT_TO_TPV' || createdAt > now
        || (venueId !== null && order.venueId !== venueId)) {
        continue;
      }
      const key: string = monthKey(createdAt);
      salesByMonth.set(key, (salesByMonth.get(key) ?? 0) + order.total);
    }

    for (const purchase of suppliers) {
      if (purchase.status !== 'Recibido'
        || (venueId !== null && purchase.store_id !== venueId)) {
        continue;
      }
      const orderedAt: Date = new Date(now);
      orderedAt.setDate(now.getDate() - purchase.ordered_day_offset);
      const key: string = monthKey(orderedAt);
      const purchaseCents: number = purchase.lines.reduce(
        (sum: number, line) => sum + line.quantity * line.unit_cost_cents,
        0
      );
      purchasesByMonth.set(key, (purchasesByMonth.get(key) ?? 0) + purchaseCents);
    }

    const values: Map<string, { bars: number[]; lineValue: number }> = new Map();
    for (const bucket of lastSixMonthBuckets(now)) {
      const purchases: number = purchasesByMonth.get(bucket.key) ?? 0;
      const sales: number = salesByMonth.get(bucket.key) ?? 0;
      values.set(bucket.key, {
        bars: [purchases],
        lineValue: sales === 0 ? 0 : purchases / sales * 100
      });
    }

    return buildMonthlyChart(
      'Evolución de compras',
      'Compras',
      'currency',
      '% compras sobre ventas',
      'percent',
      lastSixMonthBuckets(now),
      values,
      ['Compras'],
      ['#8b6246']
    );
  }
}
