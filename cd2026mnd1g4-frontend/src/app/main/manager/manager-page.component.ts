import { CommonModule } from '@angular/common';
import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, NavigationEnd, Router } from '@angular/router';
import { combineLatest, filter, interval } from 'rxjs';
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
import {
  Product,
  ProductCategory,
  Promotion,
  PromotionKind,
  PromotionTarget,
  Store
} from '../waiter/models/waiter.models';
import { PromotionService } from './promotion.service';
import { visibleChartPoints } from './chart-point.util';
import { MonthlyChartData } from './monthly-chart.models';
import { MonthlyAnalysisChartComponent } from './monthly-analysis-chart.component';
import { PurchasesAnalysisService } from './purchases-analysis.service';
import { SalesPeriod } from './sales.service';

interface PromotionForm {
  name: string;
  kind: PromotionKind;
  target: PromotionTarget;
  productId: string;
  category: ProductCategory;
  discountPercent: number;
  storeIds: string[];
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
}

interface PromotionTemplate {
  id: string;
  label: string;
  kind: PromotionKind;
  name: string;
  discountPercent: number | null;
}

/** Presenta el Inicio del gerente y las secciones pendientes de implementar. */
@Component({
  selector: 'app-manager-page',
  standalone: true,
  imports: [CommonModule, FormsModule, MonthlyAnalysisChartComponent],
  templateUrl: './manager-page.component.html'
})
export class ManagerPageComponent implements OnInit {
  private readonly destroyRef: DestroyRef = inject(DestroyRef);
  private readonly currentTime = signal<Date>(new Date());
  screenTitle: string = 'Inicio';
  isHome: boolean = true;
  isPromotions: boolean = false;
  isPurchasesAnalysis: boolean = false;
  summaryPeriod: SalesPeriod = 'today';
  readonly summaryPeriods: { id: 'today' | 'month'; label: string }[] = [
    { id: 'today', label: 'Hoy' },
    { id: 'month', label: 'Mes' }
  ];
  activePromotionTab: string = '/main/manager/promociones/activas';
  readonly promotionTabs: { label: string; route: string }[] = [
    { label: 'Activas', route: '/main/manager/promociones/activas' },
    { label: 'Sugerencias automáticas', route: '/main/manager/promociones/sugerencias' },
    { label: 'Nueva promoción', route: '/main/manager/promociones/nueva' }
  ];
  selectedVenueId: string | null = null;
  summaryMonthlyChart!: MonthlyChartData;
  purchasesMonthlyChart!: MonthlyChartData;
  get visibleForecastPoints(): ForecastSalesPoint[] {
    return visibleChartPoints(
      this.snapshot.forecast.hourlySales,
      this.currentTime(),
      (point: ForecastSalesPoint) =>
        point.currentSalesCents > 0 || point.typicalSalesCents > 0
    );
  }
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
  selectedTemplate: boolean = false;
  promotions: Promotion[] = [];
  products: Product[] = [];
  stores: Store[] = [];
  promotionError: string = '';
  promotionSaved: string = '';
  readonly promotionTemplates: PromotionTemplate[] = [
    { id: 'template-15', label: '−15 %', kind: 'percentage', name: '−15 % en productos', discountPercent: 15 },
    { id: 'template-20', label: '−20 %', kind: 'percentage', name: '−20 % en productos', discountPercent: 20 },
    { id: 'template-2x1', label: '2x1', kind: 'twoForOne', name: '2x1 en producto', discountPercent: null },
    { id: 'template-free', label: 'Producto gratis', kind: 'freeProduct', name: 'Producto gratis', discountPercent: null }
  ];
  readonly promotionCategories: { id: ProductCategory; label: string }[] = [
    { id: 'coffee', label: 'Cafés' },
    { id: 'drink', label: 'Bebidas frías' },
    { id: 'pastry', label: 'Bollería' },
    { id: 'food', label: 'Tostadas y salado' },
    { id: 'dessert', label: 'Dulces' }
  ];
  promotionForm: PromotionForm = {
    name: '',
    kind: 'percentage',
    target: 'product',
    productId: '',
    category: 'coffee',
    discountPercent: 15,
    storeIds: [],
    startDate: this.dateInputValue(new Date()),
    endDate: this.dateInputValue(this.daysFromNow(7)),
    startTime: '',
    endTime: ''
  };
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
    private readonly venueService: SelectedVenueService,
    private readonly promotionService: PromotionService,
    private readonly purchasesAnalysisService: PurchasesAnalysisService
  ) {}

  ngOnInit(): void {
    this.route.data.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((data) => {
      this.screenTitle = this.router.url.startsWith('/main/manager/promociones/')
        ? 'Promociones'
        : typeof data['title'] === 'string' ? data['title'] : 'Inicio';
      this.isHome = data['home'] === true
        || this.router.url.endsWith('/analisis/resumen');
      this.isPurchasesAnalysis = this.router.url.endsWith('/analisis/compras');
      this.updatePromotionTab();
      if (this.isHome) {
        this.refreshDashboard(this.venueService.selectedVenueId);
      } else if (this.isPurchasesAnalysis) {
        this.refreshPurchasesChart(this.venueService.selectedVenueId);
      }
    });
    this.products = this.dataService.getProductsSnapshot();
    this.stores = this.dataService.getActiveStores();
    this.promotionForm.storeIds = this.stores.map((store: Store) => store.id);
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const productId: string | null = params.get('productId');
      const storeId: string | null = params.get('storeId');
      if (productId) {
        this.promotionForm.productId = productId;
        this.promotionForm.target = 'product';
        this.promotionForm.kind = 'twoForOne';
        this.promotionForm.name = '2x1 en producto';
        this.selectedTemplate = true;
      }
      if (storeId) {
        this.promotionForm.storeIds = [storeId];
      }
    });

    this.promotions = this.promotionService.getPromotions();
    this.promotionService.promotions$.pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((promotions: Promotion[]) => this.promotions = promotions);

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
        } else if (this.isPurchasesAnalysis) {
          this.refreshPurchasesChart(storeId);
        }
      });

    interval(30_000)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.currentTime.set(new Date());
        if (this.isHome) {
          this.refreshDashboard(this.selectedVenueId);
        } else if (this.isPurchasesAnalysis) {
          this.refreshPurchasesChart(this.selectedVenueId);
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

  selectSummaryPeriod(event: Event): void {
    if (!(event.target instanceof HTMLSelectElement)) {
      throw new Error('No se pudo leer el periodo del resumen.');
    }
    const period: string = event.target.value;
    if (period !== 'today' && period !== 'month') {
      throw new Error('El periodo seleccionado para el resumen no es válido.');
    }
    this.summaryPeriod = period;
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

  selectPromotionTemplate(template: PromotionTemplate): void {
    this.selectedTemplate = true;
    this.promotionForm.kind = template.kind;
    this.promotionForm.name = template.name;
    this.promotionForm.discountPercent = template.discountPercent ?? this.promotionForm.discountPercent;
    this.promotionForm.target = 'product';
    this.promotionSaved = '';
    this.promotionError = '';
  }

  setPromotionStore(storeId: string, checked: boolean): void {
    const selected: Set<string> = new Set(this.promotionForm.storeIds);
    if (checked) {
      selected.add(storeId);
    } else {
      selected.delete(storeId);
    }
    this.promotionForm.storeIds = [...selected];
  }

  setPromotionStoreFromEvent(storeId: string, event: Event): void {
    if (!(event.target instanceof HTMLInputElement)) {
      throw new Error('No se pudo leer la selección del local.');
    }
    this.setPromotionStore(storeId, event.target.checked);
  }

  selectAllPromotionStores(): void {
    this.promotionForm.storeIds = this.stores.map((store: Store) => store.id);
  }

  storeName(storeId: string): string {
    return this.stores.find((store: Store) => store.id === storeId)?.name ?? storeId;
  }

  promotionOriginLabel(origin: Promotion['origin']): string {
    switch (origin) {
      case 'manual':
        return 'Manual';
      case 'template':
        return 'Plantilla';
      case 'automatic':
        return 'Automática';
    }
  }

  promotionTypeLabel(promotion: Promotion): string {
    if (promotion.kind === 'twoForOne') {
      return '2x1';
    }
    if (promotion.kind === 'freeProduct') {
      return 'Producto gratis';
    }
    const discount: string = `${promotion.discountPercent ?? 0} %`;
    return promotion.target === 'order' ? `${discount} en el pedido` : `${discount} de descuento`;
  }

  promotionTargetLabel(promotion: Promotion): string {
    if (promotion.target === 'order') {
      return 'Todo el pedido';
    }
    if (promotion.target === 'category') {
      return this.promotionCategories.find((category) => category.id === promotion.category)?.label
        ?? 'Categoría';
    }
    return this.products.find((product: Product) => product.id === promotion.productId)?.name
      ?? 'Producto';
  }

  promotionStoresLabel(promotion: Promotion): string {
    return promotion.storeIds.length === 0
      ? 'Todos los locales'
      : promotion.storeIds.map((storeId: string) => this.storeName(storeId)).join(', ');
  }

  togglePromotion(promotion: Promotion): void {
    this.promotionService.setActive(promotion.id, !promotion.active);
  }

  savePromotion(): void {
    this.promotionError = '';
    this.promotionSaved = '';
    if (
      !this.promotionForm.name.trim()
      || this.promotionForm.storeIds.length === 0
      || !this.promotionForm.startDate
      || !this.promotionForm.endDate
      || this.promotionForm.endDate < this.promotionForm.startDate
    ) {
      this.promotionError = 'Revisa el nombre, los locales y las fechas de la promoción.';
      return;
    }
    if (
      this.promotionForm.kind === 'percentage'
      && (!Number.isFinite(this.promotionForm.discountPercent)
        || this.promotionForm.discountPercent < 5
        || this.promotionForm.discountPercent > 50)
    ) {
      this.promotionError = 'El descuento debe estar entre el 5 % y el 50 %.';
      return;
    }
    if (this.promotionForm.target === 'product' && !this.promotionForm.productId) {
      this.promotionError = 'Selecciona un producto.';
      return;
    }
    const product: Product | undefined = this.products.find(
      (candidate: Product) => candidate.id === this.promotionForm.productId
    );
    if (this.promotionForm.target === 'product' && !product) {
      this.promotionError = 'El producto seleccionado no es válido.';
      return;
    }
    if (this.promotionForm.kind !== 'percentage' && this.promotionForm.target === 'order') {
      this.promotionError = 'El 2x1 y el producto gratis necesitan un producto o categoría.';
      return;
    }
    if (this.promotionForm.kind === 'freeProduct' && this.promotionForm.target !== 'product') {
      this.promotionError = 'Elige un producto concreto para ofrecerlo gratis.';
      return;
    }
    const discountPercent: number | null = this.promotionForm.kind === 'percentage'
      ? this.promotionForm.discountPercent
      : null;
    const description: string = this.promotionDescription(product?.name ?? null, discountPercent);
    try {
      this.promotionService.createPromotion({
        name: this.promotionForm.name.trim(),
        description,
        kind: this.promotionForm.target === 'order' ? 'orderPercentage' : this.promotionForm.kind,
        target: this.promotionForm.target,
        productId: this.promotionForm.target === 'product' ? this.promotionForm.productId : null,
        category: this.promotionForm.target === 'category' ? this.promotionForm.category : null,
        discountPercent,
        storeIds: [...this.promotionForm.storeIds],
        startDate: this.promotionForm.startDate,
        endDate: this.promotionForm.endDate,
        startTime: this.promotionForm.startTime || null,
        endTime: this.promotionForm.endTime || null,
        origin: this.selectedTemplate ? 'template' : 'manual',
        active: true
      });
    } catch (error: unknown) {
      this.promotionError = error instanceof Error
        ? error.message
        : 'No se ha podido crear la promoción.';
      return;
    }
    this.promotionSaved = 'Promoción creada y activada.';
    this.promotionForm.name = '';
    this.selectedTemplate = false;
  }

  private refreshDashboard(storeId: string | null): void {
    const now: Date = this.currentTime();
    this.snapshot = this.dashboardService.getSnapshot(storeId, now);
    this.summaryMonthlyChart = this.dashboardService.getMonthlySummaryChart(storeId, now);
    this.insights = this.insightService.getInsights(this.snapshot);
    this.attentionCount = this.insightService.getAlertCount(this.snapshot);
  }

  private refreshPurchasesChart(storeId: string | null): void {
    this.purchasesMonthlyChart = this.purchasesAnalysisService.getMonthlyChart(storeId);
  }

  private updatePromotionTab(): void {
    this.isPromotions = this.router.url.startsWith('/main/manager/promociones/');
    const activeTab: { label: string; route: string } | undefined = this.promotionTabs.find(
      (tab: { label: string; route: string }) => this.router.url.startsWith(tab.route)
    );
    this.activePromotionTab = activeTab?.route ?? this.promotionTabs[0].route;
  }

  private promotionDescription(productName: string | null, discountPercent: number | null): string {
    const target: string = this.promotionForm.target === 'order'
      ? 'todo el pedido'
      : this.promotionForm.target === 'category'
        ? `la categoría ${
          this.promotionCategories.find(
            (category) => category.id === this.promotionForm.category
          )?.label ?? this.promotionForm.category
        }`
        : productName ?? 'el producto seleccionado';
    if (this.promotionForm.kind === 'twoForOne') {
      return `Promoción 2x1 en ${target}.`;
    }
    if (this.promotionForm.kind === 'freeProduct') {
      return `Unidades gratis de ${target}.`;
    }
    return `Descuento del ${discountPercent ?? 0} % en ${target}.`;
  }

  private daysFromNow(days: number): Date {
    const date: Date = new Date();
    date.setDate(date.getDate() + days);
    return date;
  }

  private dateInputValue(date: Date): string {
    const year: number = date.getFullYear();
    const month: string = String(date.getMonth() + 1).padStart(2, '0');
    const day: string = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
}
