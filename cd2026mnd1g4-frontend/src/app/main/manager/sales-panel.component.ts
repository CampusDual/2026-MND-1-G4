import { CommonModule } from '@angular/common';
import { Component, DestroyRef, OnInit, Signal, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { interval } from 'rxjs';
import { SelectedVenueService } from './selected-venue.service';
import { visibleChartPoints } from './chart-point.util';
import { MonthlyAnalysisChartComponent } from './monthly-analysis-chart.component';
import {
  SalesKpiValue,
  SalesPeriod,
  SalesService,
  SalesStats
} from './sales.service';
import { Venue } from '../waiter/models/waiter.models';
import { WaiterDataService } from '../waiter/waiter-data.service';

/** Presenta ventas agregadas del historial compartido de pedidos. */
@Component({
  selector: 'app-sales-panel',
  standalone: true,
  imports: [CommonModule, MonthlyAnalysisChartComponent],
  templateUrl: './sales-panel.component.html',
  styleUrl: './sales-panel.component.scss'
})
export class SalesPanelComponent implements OnInit {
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
  readonly stats: Signal<SalesStats>;

  get visibleEvolution(): SalesStats['evolution'] {
    return visibleChartPoints(
      this.stats().evolution,
      this.currentTime(),
      (point) => point.value > 0
    );
  }

  constructor(
    private readonly salesService: SalesService,
    private readonly dataService: WaiterDataService,
    private readonly venueService: SelectedVenueService
  ) {
    this.venues = this.dataService.getVenues().filter((venue: Venue) => venue.active);
    this.stats = computed(() => {
      const now: Date = this.currentTime();
      const range = this.salesService.getPeriodRange(this.selectedPeriod(), now);
      return this.salesService.getSalesStats(
        this.dataService.salesOrders(),
        this.dataService.salesOrderLines(),
        range.from,
        range.to,
        this.selectedVenueId(),
        now,
        this.selectedPeriod()
      );
    });
  }

  ngOnInit(): void {
    this.venueService.selectedVenue$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((venueId: string | null) => {
        this.selectedVenueId.set(venueId);
      });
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

  formatKpi(kpi: SalesKpiValue): string {
    return kpi.format === 'currency'
      ? this.formatCurrency(kpi.value)
      : new Intl.NumberFormat('es-ES').format(kpi.value);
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
    return percent >= 0 ? 'sales-positive' : 'sales-negative';
  }

}
