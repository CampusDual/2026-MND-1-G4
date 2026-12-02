import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { FloorLocation, Waiter, WaiterLocation } from './models/waiter.models';
import { DayStockComponent } from './day-stock.component';
import { WaiterBrandFooterComponent } from './waiter-brand-footer.component';
import { WaiterBrandHeaderComponent } from './waiter-brand-header.component';
import { WaiterDataService } from './waiter-data.service';
import { WaiterSessionService } from './waiter-session.service';

interface SeatPosition {
  x: number;
  y: number;
}

/** Muestra el plano y registra la ubicación donde se atiende. */
@Component({
  selector: 'app-waiter-location',
  standalone: true,
  imports: [
    CommonModule,
    DayStockComponent,
    WaiterBrandHeaderComponent,
    WaiterBrandFooterComponent
  ],
  templateUrl: './waiter-location.component.html',
  styleUrl: './waiter-location.component.scss'
})
export class WaiterLocationComponent {
  readonly tables: FloorLocation[];
  readonly barSeats: FloorLocation[];
  readonly takeawayLocation: WaiterLocation;
  selectedLocationId: string | null = null;
  isNavigating: boolean = false;

  constructor(
    private readonly dataService: WaiterDataService,
    private readonly sessionService: WaiterSessionService,
    private readonly router: Router
  ) {
    const waiter: Waiter | null = this.sessionService.currentWaiter();
    this.tables = this.dataService.getLocations().filter(
      (location: FloorLocation) => location.kind === 'table'
    );
    this.barSeats = this.dataService.getLocations().filter(
      (location: FloorLocation) => location.kind === 'bar'
    );
    this.takeawayLocation = this.dataService.getTakeawayLocation();
    if (!waiter) {
      this.router.navigate(['/main/waiter']);
    }
  }

  chairPositions(location: FloorLocation): SeatPosition[] {
    if (location.seats === 2) {
      return [{ x: 50, y: -15 }, { x: 50, y: 115 }];
    }
    if (location.seats === 4) {
      return [
        { x: 50, y: -15 },
        { x: 115, y: 50 },
        { x: 50, y: 115 },
        { x: -15, y: 50 }
      ];
    }
    return [];
  }

  selectLocation(location: WaiterLocation): void {
    if (this.isNavigating) {
      return;
    }
    this.isNavigating = true;
    this.selectedLocationId = location.id;
    this.sessionService.setLocation(location);
    window.setTimeout(() => {
      this.router.navigate(['/main/waiter/identify']);
    }, 350);
  }

  changeWaiter(): void {
    this.sessionService.clear();
    this.router.navigate(['/main/waiter']);
  }
}
