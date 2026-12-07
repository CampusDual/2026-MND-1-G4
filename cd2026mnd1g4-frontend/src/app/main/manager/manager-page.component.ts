import { CommonModule } from '@angular/common';
import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, NavigationEnd, Router } from '@angular/router';
import { combineLatest, filter } from 'rxjs';
import {
  DashboardInsight,
  DashboardMetric,
  DashboardMetricKey,
  DashboardSnapshot,
  ForecastSalesPoint,
  InsightSeverity
} from './manager.models';
import { DashboardService } from './dashboard.service';
import { InsightService } from './insight.service';
import { SelectedVenueService } from './selected-venue.service';
import { WaiterDataService } from '../waiter/waiter-data.service';

/** Presenta el Inicio del gerente y las secciones pendientes de implementar. */
@Component({
  selector: 'app-manager-page',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './manager-page.component.html'
})
export class ManagerPageComponent implements OnInit {
  private readonly destroyRef: DestroyRef = inject(DestroyRef);
  screenTitle: string = 'Inicio';
  isHome: boolean = true;
  isPromotions: boolean = false;
  activePromotionTab: string = '/main/manager/promociones/activas';
  readonly promotionTabs: { label: string; route: string }[] = [
    { label: 'Activas', route: '/main/manager/promociones/activas' },
    { label: 'Sugerencias automáticas', route: '/main/manager/promociones/sugerencias' },
    { label: 'Nueva promoción', route: '/main/manager/promociones/nueva' }
  ];
  selectedVenueId: string | null = null;
  snapshot: DashboardSnapshot = {
    metrics: [],
    todayOrders: [],
    forecast: {
      currentSalesCents: 0,
      projectedSalesCents: 0,
      targetSalesCents: 0,
      changePercent: 0,
      progressPercent: 0,
      projectedProgressPercent: 0,
      hourlySales: [],
      byVenue: []
    },
    bakery: [],
    customers: { identifiedToday: 0, newToday: 0, vipAtRisk: 0, byVenue: [] }
  };
  insights: DashboardInsight[] = [];
  attentionCount: number = 0;
  readonly currentDateLabel: string = new Intl.DateTimeFormat('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long'
  }).format(new Date());

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly dashboardService: DashboardService,
    private readonly insightService: InsightService,
    private readonly dataService: WaiterDataService,
    private readonly venueService: SelectedVenueService
  ) {}

  ngOnInit(): void {
    this.route.data.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((data) => {
      this.screenTitle = this.router.url.startsWith('/main/manager/promociones/')
        ? 'Promociones'
        : typeof data['title'] === 'string' ? data['title'] : 'Inicio';
      this.isHome = data['home'] === true;
      this.updatePromotionTab();
      if (this.isHome) {
        this.refreshDashboard(this.venueService.selectedVenueId);
      }
    });

    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(() => {
      this.isPromotions = this.router.url.startsWith('/main/manager/promociones/');
      this.updatePromotionTab();
    });

    combineLatest([
      this.venueService.selectedVenue$,
      this.dataService.dashboardOrders$
    ]).pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(([storeId]) => {
        this.selectedVenueId = storeId;
        if (this.isHome) {
          this.refreshDashboard(storeId);
        }
      });
  }

  formatMetric(metric: DashboardMetric): string {
    switch (metric.key) {
      case 'sales':
      case 'averageTicket':
        return this.formatCurrency(metric.value);
      case 'orders':
        return new Intl.NumberFormat('es-ES').format(metric.value);
      case 'loyalty':
        return `${metric.value.toFixed(1)} %`;
    }
  }

  formatVenueMetric(key: DashboardMetricKey, value: number): string {
    if (key === 'sales' || key === 'averageTicket') {
      return this.formatCurrency(value);
    }
    if (key === 'loyalty') {
      return `${value.toFixed(1)} %`;
    }
    return new Intl.NumberFormat('es-ES').format(value);
  }

  formatCurrency(cents: number): string {
    return new Intl.NumberFormat('es-ES', {
      style: 'currency',
      currency: 'EUR'
    }).format(cents / 100);
  }

  formatPercent(value: number): string {
    return `${Math.abs(value).toFixed(0)} %`;
  }

  forecastMessage(): string {
    const change: number = this.snapshot.forecast.changePercent;
    const direction: string = change >= 0 ? 'más' : 'menos';
    const weekday: string = new Intl.DateTimeFormat('es-ES', { weekday: 'long' })
      .format(new Date(Date.now() - 7 * 86_400_000))
      .toLowerCase();
    return `Si seguimos a este ritmo, cerraremos con ${this.formatCurrency(
      this.snapshot.forecast.projectedSalesCents
    )}: un ${this.formatPercent(change)} ${direction} que el ${weekday} pasado`;
  }

  forecastClass(): string {
    return this.snapshot.forecast.changePercent > 0
      ? 'manager-forecast-positive'
      : 'manager-forecast-warning';
  }

  forecastBarWidth(value: number): number {
    return Math.max(0, Math.min(100, value));
  }

  forecastLinePoints(
    points: ForecastSalesPoint[],
    valueKey: 'currentSalesCents' | 'typicalSalesCents'
  ): string {
    if (points.length === 0) {
      return '';
    }
    const maxValue: number = Math.max(
      1,
      ...points.flatMap((point: ForecastSalesPoint) => [
        point.currentSalesCents,
        point.typicalSalesCents
      ])
    );
    const firstHour: number = points[0].hour;
    const elapsedHours: number = points[points.length - 1].hour - firstHour;
    return points.map((point: ForecastSalesPoint) => {
      const x: number = elapsedHours === 0 ? 100 : (point.hour - firstHour) / elapsedHours * 100;
      const y: number = 45 - point[valueKey] / maxValue * 40;
      return `${x.toFixed(2)},${y.toFixed(2)}`;
    }).join(' ');
  }

  forecastHourLabel(hour: number): string {
    const totalMinutes: number = Math.round(hour * 60);
    return `${String(Math.floor(totalMinutes / 60)).padStart(2, '0')}:${String(
      totalMinutes % 60
    ).padStart(2, '0')}`;
  }

  insightIcon(severity: InsightSeverity): string {
    switch (severity) {
      case 'problem':
        return '!';
      case 'opportunity':
        return '↗';
      case 'good':
        return '✓';
    }
  }

  insightClass(severity: InsightSeverity): string {
    return `manager-insight-${severity}`;
  }

  variationLabel(metric: DashboardMetric): string {
    const sign: string = metric.changePercent > 0 ? '+' : '';
    return `${sign}${metric.changePercent.toFixed(1)} %`;
  }

  variationIcon(metric: DashboardMetric): string {
    if (metric.changePercent === 0) {
      return '→';
    }
    return metric.changePercent > 0 ? '↑' : '↓';
  }

  variationClass(metric: DashboardMetric): string {
    if (metric.changePercent === 0) {
      return 'manager-variation-neutral';
    }
    return metric.changePercent > 0 ? 'manager-variation-positive' : 'manager-variation-negative';
  }

  navigateTo(path: string, queryParams?: Record<string, string>): void {
    this.router.navigate([path], { queryParams });
  }

  private refreshDashboard(storeId: string | null): void {
    this.snapshot = this.dashboardService.getSnapshot(storeId);
    this.insights = this.insightService.getInsights(this.snapshot);
    this.attentionCount = this.insightService.getAlertCount(this.snapshot);
  }

  private updatePromotionTab(): void {
    this.isPromotions = this.router.url.startsWith('/main/manager/promociones/');
    const activeTab: { label: string; route: string } | undefined = this.promotionTabs.find(
      (tab: { label: string; route: string }) => this.router.url.startsWith(tab.route)
    );
    this.activePromotionTab = activeTab?.route ?? this.promotionTabs[0].route;
  }
}
