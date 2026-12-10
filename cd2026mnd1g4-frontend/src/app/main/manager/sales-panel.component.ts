import { CommonModule } from '@angular/common';
import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { SelectedVenueService } from './selected-venue.service';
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
  imports: [CommonModule, RouterLink],
  templateUrl: './sales-panel.component.html',
})
export class SalesPanelComponent implements OnInit {
  private readonly destroyRef: DestroyRef = inject(DestroyRef);
  readonly venues: Venue[];
  readonly periods: { id: SalesPeriod; label: string }[] = [
    { id: 'today', label: 'Hoy' },
    { id: 'week', label: 'Semana' },
    { id: 'month', label: 'Mes' }
  ];
  selectedPeriod: SalesPeriod = 'today';
  selectedVenueId: string | null = null;
  stats: SalesStats;

  constructor(
    private readonly salesService: SalesService,
    private readonly dataService: WaiterDataService,
    private readonly venueService: SelectedVenueService
  ) {
    this.venues = this.dataService.getVenues().filter((venue: Venue) => venue.active);
    this.stats = this.currentStats();
  }

  ngOnInit(): void {
    this.venueService.selectedVenue$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((venueId: string | null) => {
        this.selectedVenueId = venueId;
        this.refresh();
      });
    this.dataService.dashboardOrders$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.refresh());
  }

  selectPeriod(period: SalesPeriod): void {
    this.selectedPeriod = period;
    this.refresh();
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

  private refresh(): void {
    this.stats = this.currentStats();
  }

  private currentStats(): SalesStats {
    const range = this.salesService.getPeriodRange(this.selectedPeriod);
    return this.salesService.getSalesStats(range.from, range.to, this.selectedVenueId);
  }
}
