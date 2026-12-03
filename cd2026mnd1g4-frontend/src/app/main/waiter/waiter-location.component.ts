import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { Router } from '@angular/router';
import {
  FloorLocation,
  LocationAccount,
  LocationAccountSummary,
  Waiter,
  WaiterLocation
} from './models/waiter.models';
import { DayStockComponent } from './day-stock.component';
import { WaiterBrandFooterComponent } from './waiter-brand-footer.component';
import { WaiterBrandHeaderComponent } from './waiter-brand-header.component';
import { TableAccountDialogComponent } from './table-account-dialog.component';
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
    TableAccountDialogComponent,
    WaiterBrandHeaderComponent,
    WaiterBrandFooterComponent
  ],
  templateUrl: './waiter-location.component.html',
})
export class WaiterLocationComponent {
  readonly tables: FloorLocation[];
  readonly barSeats: FloorLocation[];
  readonly takeawayLocation: WaiterLocation;
  selectedLocationId: string | null = null;
  selectedAccount: LocationAccount | null = null;
  accountMessage: string = '';
  accountErrorMessage: string = '';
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
    if (location.kind !== 'takeaway') {
      const account: LocationAccount | null = this.dataService.getLocationAccount(location.id);
      if (account) {
        this.selectedLocationId = location.id;
        this.selectedAccount = account;
        this.accountMessage = '';
        this.accountErrorMessage = '';
        return;
      }
    }
    this.isNavigating = true;
    this.selectedLocationId = location.id;
    this.sessionService.setLocation(location);
    this.sessionService.setCustomer(null);
    window.setTimeout(() => {
      this.router.navigate(['/main/waiter/identify']);
    }, 350);
  }

  /** Consulta el estado y total actuales de una ubicación. */
  accountSummaryFor(locationId: string): LocationAccountSummary {
    return this.dataService.getLocationAccountSummary(locationId);
  }

  /** Formatea un importe en céntimos para mostrarlo en el plano. */
  formatPrice(cents: number): string {
    return new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(cents / 100);
  }

  /** Cierra el panel de cuenta y limpia sus mensajes. */
  closeAccountPanel(): void {
    this.selectedAccount = null;
    this.accountMessage = '';
    this.accountErrorMessage = '';
  }

  /** Abre el pedido con la ubicación y el cliente de la cuenta seleccionada. */
  addOrderToAccount(): void {
    if (!this.selectedAccount) {
      return;
    }
    this.sessionService.setLocation(this.selectedAccount.location);
    this.sessionService.setCustomer(this.selectedAccount.customer);
    this.selectedAccount = null;
    this.router.navigate(['/main/waiter/order']);
  }

  /** Imprime la cuenta completa y actualiza su estado en el plano. */
  printAccountTicket(): void {
    if (!this.selectedAccount) {
      return;
    }
    const locationId: string = this.selectedAccount.location.id;
    this.accountMessage = '';
    this.accountErrorMessage = '';
    this.dataService.printLocationAccount(locationId).subscribe({
      next: () => {
        this.selectedAccount = this.dataService.getLocationAccount(locationId);
        this.accountMessage = 'Ticket impreso (simulación).';
      },
      error: (error: Error) => {
        this.accountErrorMessage = error.message || 'No se ha podido imprimir el ticket.';
      }
    });
  }

  /** Libera la cuenta después de la confirmación del panel. */
  releaseAccount(): void {
    if (!this.selectedAccount) {
      return;
    }
    try {
      this.dataService.releaseLocationAccount(this.selectedAccount.location.id);
      this.selectedLocationId = null;
      this.closeAccountPanel();
    } catch (error: unknown) {
      this.accountErrorMessage = error instanceof Error
        ? error.message
        : 'No se ha podido liberar la cuenta.';
    }
  }

  changeWaiter(): void {
    this.sessionService.clear();
    this.router.navigate(['/main/waiter']);
  }
}
