import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { BakeryStockConfirmation, BakeryStockItem, Waiter } from './models/waiter.models';
import { WaiterDataService } from './waiter-data.service';
import { WaiterSessionService } from './waiter-session.service';

/** Permite consultar, actualizar y revisar el historial de la vitrina del día. */
@Component({
  selector: 'app-day-stock',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './day-stock.component.html',
  styleUrl: './day-stock.component.scss'
})
export class DayStockComponent {
  readonly currentWaiter: Waiter | null;
  stockItems: BakeryStockItem[] = [];
  stockHistory: BakeryStockConfirmation[] = [];
  draftQuantities: Record<string, number> = {};
  errorMessage: string = '';
  isModalOpen: boolean = false;
  isHistoryVisible: boolean = false;

  constructor(
    private readonly dataService: WaiterDataService,
    private readonly sessionService: WaiterSessionService
  ) {
    this.currentWaiter = sessionService.currentWaiter();
  }

  get todayConfirmation(): BakeryStockConfirmation | null {
    return this.dataService.getTodayBakeryStockConfirmation();
  }

  get confirmationMessage(): string {
    const confirmation: BakeryStockConfirmation | null = this.todayConfirmation;
    return confirmation
      ? `Vitrina confirmada a ${this.formatTime(confirmation.confirmedAt)} por ${confirmation.waiterName}`
      : '';
  }

  openModal(): void {
    this.errorMessage = '';
    this.isHistoryVisible = false;
    this.stockItems = this.dataService.getBakeryStock();
    this.stockHistory = this.dataService.getBakeryStockConfirmations();
    this.draftQuantities = {};
    for (const item of this.stockItems) {
      this.draftQuantities[item.productId] = item.quantity;
    }
    this.isModalOpen = true;
  }

  closeModal(): void {
    this.isModalOpen = false;
  }

  changeQuantity(productId: string, change: number): void {
    this.draftQuantities[productId] = Math.max(
      0,
      (this.draftQuantities[productId] ?? 0) + change
    );
  }

  confirmStock(): void {
    this.errorMessage = '';
    const waiter: Waiter | null = this.sessionService.currentWaiter();
    if (!waiter) {
      this.errorMessage = 'No se encuentra el camarero que atiende.';
      return;
    }

    try {
      this.dataService.confirmBakeryStock(waiter.id, this.draftQuantities);
      this.isModalOpen = false;
    } catch (error: unknown) {
      this.errorMessage = error instanceof Error
        ? error.message
        : 'No se ha podido confirmar la vitrina.';
    }
  }

  formatTime(dateTime: string): string {
    return new Intl.DateTimeFormat('es-ES', {
      hour: '2-digit',
      minute: '2-digit'
    }).format(new Date(dateTime));
  }
}
