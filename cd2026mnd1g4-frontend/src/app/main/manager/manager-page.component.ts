import { CommonModule } from '@angular/common';
import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, NavigationEnd, Router } from '@angular/router';
import { combineLatest, filter } from 'rxjs';
import { DashboardMetric, DashboardMetricKey, DashboardSnapshot } from './manager.models';
import { DashboardService } from './dashboard.service';
import { SelectedVenueService } from './selected-venue.service';
import { WaiterDataService } from '../waiter/waiter-data.service';

/** Presenta el Inicio del gerente y las secciones pendientes de implementar. */
@Component({
  selector: 'app-manager-page',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './manager-page.component.html',
  styleUrl: './manager-page.component.scss'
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
  snapshot: DashboardSnapshot = { metrics: [], orders: [], alerts: [] };
  readonly currentDateLabel: string = new Intl.DateTimeFormat('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long'
  }).format(new Date());

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly dashboardService: DashboardService,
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
        this.snapshot = this.dashboardService.getSnapshot(this.venueService.selectedVenueId);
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
          this.snapshot = this.dashboardService.getSnapshot(storeId);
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

  formatTime(dateTime: string): string {
    return new Intl.DateTimeFormat('es-ES', {
      hour: '2-digit',
      minute: '2-digit'
    }).format(new Date(dateTime));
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

  orderStatusLabel(status: string): string {
    return status === 'TPV_ERROR' ? 'TPV_ERROR' : 'Enviado';
  }

  navigateTo(path: string): void {
    this.router.navigate([path]);
  }

  private updatePromotionTab(): void {
    this.isPromotions = this.router.url.startsWith('/main/manager/promociones/');
    const activeTab: { label: string; route: string } | undefined = this.promotionTabs.find(
      (tab: { label: string; route: string }) => this.router.url.startsWith(tab.route)
    );
    this.activePromotionTab = activeTab?.route ?? this.promotionTabs[0].route;
  }
}
