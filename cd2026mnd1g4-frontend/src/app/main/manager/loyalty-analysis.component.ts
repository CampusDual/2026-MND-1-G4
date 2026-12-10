import { CommonModule } from '@angular/common';
import { Component, DestroyRef, Signal, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { interval } from 'rxjs';
import { visibleChartPoints } from './chart-point.util';
import { MonthlyAnalysisChartComponent } from './monthly-analysis-chart.component';
import { InfoPopoverComponent } from './info-popover.component';
import { PromotionService } from './promotion.service';
import { SalesPeriod, SalesService } from './sales.service';
import { SelectedVenueService } from './selected-venue.service';
import {
  LOYALTY_PROMOTION_THRESHOLDS,
  LoyaltyAnalysisService,
  LoyaltyKpiValue,
  LoyaltyStats,
  PromotionPerformance
} from './loyalty-analysis.service';
import { Promotion, Reward, Venue } from '../waiter/models/waiter.models';
import { WaiterDataService } from '../waiter/waiter-data.service';

/** Presenta las métricas de fidelización sobre pedidos y movimientos compartidos. */
@Component({
  selector: 'app-loyalty-analysis',
  standalone: true,
  imports: [CommonModule, InfoPopoverComponent, MonthlyAnalysisChartComponent],
  templateUrl: './loyalty-analysis.component.html',
  styleUrl: './loyalty-analysis.component.scss'
})
export class LoyaltyAnalysisComponent {
  private readonly destroyRef: DestroyRef = inject(DestroyRef);
  readonly venues: Venue[];
  readonly rewards: Reward[];
  readonly promotionThresholds = LOYALTY_PROMOTION_THRESHOLDS;
  readonly periods: { id: SalesPeriod; label: string }[] = [
    { id: 'today', label: 'Hoy' },
    { id: 'week', label: 'Semana' },
    { id: 'month', label: 'Mes' }
  ];
  readonly selectedPeriod = signal<SalesPeriod>('today');
  readonly selectedVenueId = signal<string | null>(null);
  private readonly currentTime = signal<Date>(new Date());
  private readonly promotions = signal<Promotion[]>([]);
  readonly stats: Signal<LoyaltyStats>;

  get barrasVisibles(): LoyaltyStats['series'] {
    return visibleChartPoints(
      this.stats().series,
      this.currentTime(),
      (point) => point.identified + point.unidentified > 0
    );
  }

  constructor(
    private readonly analysisService: LoyaltyAnalysisService,
    private readonly salesService: SalesService,
    private readonly dataService: WaiterDataService,
    private readonly venueService: SelectedVenueService,
    private readonly promotionService: PromotionService
  ) {
    this.venues = this.dataService.getVenues().filter((venue: Venue) => venue.active);
    this.rewards = this.dataService.getRewardsSnapshot();
    this.promotions.set(this.promotionService.getPromotions());
    this.stats = computed(() => {
      const range = this.salesService.getPeriodRange(this.selectedPeriod());
      return this.analysisService.getLoyaltyStats(
        this.dataService.salesOrders(),
        this.dataService.salesOrderLines(),
        this.dataService.pointsMovements(),
        this.dataService.customerDirectory(),
        this.promotions(),
        this.rewards,
        this.dataService.getProductsSnapshot(),
        this.venues,
        range.from,
        range.to,
        this.selectedVenueId(),
        this.selectedPeriod()
      );
    });
    this.promotionService.promotions$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((promotions: Promotion[]) => this.promotions.set(promotions));
    this.venueService.selectedVenue$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((venueId: string | null) => this.selectedVenueId.set(venueId));
    interval(30_000)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.currentTime.set(new Date()));
  }

  selectPeriod(period: SalesPeriod): void {
    this.selectedPeriod.set(period);
  }

  selectVenue(event: Event): void {
    if (!(event.target instanceof HTMLSelectElement)) {
      throw new Error('No se pudo leer el local seleccionado.');
    }
    const venueId: string | null = event.target.value || null;
    if (venueId !== null && !this.venues.some((venue: Venue) => venue.id === venueId)) {
      throw new Error('El local seleccionado no existe.');
    }
    this.venueService.selectVenue(venueId);
  }

  formatKpi(kpi: LoyaltyKpiValue): string {
    if (kpi.format === 'percent') {
      return `${kpi.value.toFixed(1)} %`;
    }
    if (kpi.format === 'points') {
      return `${this.formatNumber(this.stats().pointsEarned)} / ${this.formatNumber(this.stats().pointsRedeemed)}`;
    }
    return this.formatNumber(kpi.value);
  }

  formatNumber(value: number): string {
    return new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0 }).format(value);
  }

  formatNumberDecimal(value: number): string {
    return new Intl.NumberFormat('es-ES', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(value);
  }

  promotionTooltip(promotion: PromotionPerformance): string {
    const discount: string = `Inversión en descuento: ${this.formatCurrency(promotion.discountCents)}.`;
    if (promotion.uses < this.promotionThresholds.minimumUses) {
      return `${discount} Solo ${this.formatNumber(promotion.uses)} usos: se necesitan al menos ${this.promotionThresholds.minimumUses} para valorarla. Cada 1 € invertido generó ${this.formatNumberDecimal(promotion.returnRatio)} € en ventas.`;
    }
    return `${discount} Cada 1 € invertido generó ${this.formatNumberDecimal(promotion.returnRatio)} € en ventas.`;
  }

  formatCurrency(cents: number): string {
    return new Intl.NumberFormat('es-ES', {
      style: 'currency',
      currency: 'EUR'
    }).format(cents / 100);
  }

  variationLabel(percent: number): string {
    return `${Math.abs(percent).toFixed(1)} %`;
  }

  variationClass(percent: number): string {
    return percent >= 0 ? 'loyalty-positive' : 'loyalty-negative';
  }
}
