import { CommonModule } from '@angular/common';
import { Component, DestroyRef, Signal, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { interval } from 'rxjs';
import { Venue } from '../waiter/models/waiter.models';
import { WaiterDataService } from '../waiter/waiter-data.service';
import { visibleChartPoints } from './chart-point.util';
import { MonthlyAnalysisChartComponent } from './monthly-analysis-chart.component';
import { InfoPopoverComponent } from './info-popover.component';
import { SalesPeriod, SalesService } from './sales.service';
import { SelectedVenueService } from './selected-venue.service';
import { WasteKpi, WasteStats, WasteAnalysisService } from './waste-analysis.service';

/** Presenta el aprovechamiento de la vitrina, la merma y el pedido recomendado. */
@Component({
  selector: 'app-waste-analysis',
  standalone: true,
  imports: [CommonModule, InfoPopoverComponent, MonthlyAnalysisChartComponent],
  templateUrl: './waste-analysis.component.html',
  styleUrl: './waste-analysis.component.scss'
})
export class WasteAnalysisComponent {
  private readonly destroyRef: DestroyRef = inject(DestroyRef);
  readonly venues: Venue[];
  readonly periods: { id: SalesPeriod; label: string }[] = [
    { id: 'today', label: 'Hoy' },
    { id: 'week', label: 'Semana' },
    { id: 'month', label: 'Mes' }
  ];
  readonly selectedPeriod = signal<SalesPeriod>('today');
  readonly selectedVenueId = signal<string | null>(null);
  private readonly currentTime = signal<Date>(new Date());
  readonly stats: Signal<WasteStats>;

  get visibleSeries(): WasteStats['series'] {
    return visibleChartPoints(
      this.stats().series,
      this.currentTime(),
      (point) => point.sold + point.rescued + point.waste > 0
    );
  }

  constructor(
    private readonly analysisService: WasteAnalysisService,
    private readonly salesService: SalesService,
    private readonly dataService: WaiterDataService,
    private readonly venueService: SelectedVenueService
  ) {
    this.venues = this.dataService.getVenues().filter((venue: Venue) => venue.active);
    this.stats = computed(() => {
      const now: Date = this.currentTime();
      const range = this.salesService.getPeriodRange(this.selectedPeriod(), now);
      return this.analysisService.getWasteStats(
        this.dataService.salesOrders(),
        this.dataService.salesOrderLines(),
        this.dataService.bakeryStockConfirmations(),
        this.dataService.getProductsSnapshot(),
        this.venues,
        range.from,
        range.to,
        this.selectedVenueId(),
        this.selectedPeriod(),
        now
      );
    });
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

  primaryValue(kpi: WasteKpi): string {
    if (kpi.id === 'utilization') {
      return `${kpi.value.toFixed(1)} %`;
    }
    if (kpi.id === 'foodSaved') {
      return `${this.formatDecimal(kpi.value)} kg`;
    }
    return `${this.formatNumber(kpi.value)} uds`;
  }

  secondaryValue(kpi: WasteKpi): string {
    return kpi.id === 'waste' || kpi.id === 'rescued'
      ? this.formatCurrency(kpi.secondaryValue)
      : '';
  }

  variationClass(kpi: WasteKpi): string {
    if (kpi.changePercent === 0) {
      return 'waste-neutral';
    }
    const improved: boolean = (kpi.changePercent > 0) === kpi.moreIsBetter;
    return improved ? 'waste-positive' : 'waste-negative';
  }

  variationLabel(kpi: WasteKpi): string {
    return `${Math.abs(kpi.changePercent).toFixed(1)} %`;
  }

  formatNumber(value: number): string {
    return new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0 }).format(value);
  }

  unitLabel(value: number): string {
    return value === 1 ? 'ud' : 'uds';
  }

  formatDecimal(value: number): string {
    return new Intl.NumberFormat('es-ES', {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1
    }).format(value);
  }

  formatCurrency(cents: number): string {
    return new Intl.NumberFormat('es-ES', {
      style: 'currency',
      currency: 'EUR'
    }).format(cents / 100);
  }

  variationArrow(kpi: WasteKpi): string {
    if (kpi.changePercent === 0) {
      return '—';
    }
    return kpi.changePercent > 0 ? '▲' : '▼';
  }
}
