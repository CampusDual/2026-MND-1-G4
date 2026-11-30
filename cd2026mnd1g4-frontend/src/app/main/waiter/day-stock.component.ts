import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BakeryStockConfirmation, BakeryStockItem, Waiter } from './models/waiter.models';
import { WaiterDataService } from './waiter-data.service';
import { WaiterSessionService } from './waiter-session.service';

/** Permite consultar, actualizar y revisar el historial de la vitrina del día. */
@Component({
  selector: 'app-day-stock',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './day-stock.component.html',
  styleUrl: './day-stock.component.scss'
})
export class DayStockComponent implements OnInit {
  @Input() showConfirmationWarning: boolean = false;
  @Output() stockConfirmed = new EventEmitter<void>();

  readonly currentWaiter: Waiter | null;
  waiters: Waiter[] = [];
  stockItems: BakeryStockItem[] = [];
  stockHistory: BakeryStockConfirmation[] = [];
  draftQuantities: Record<string, number> = {};
  selectedWaiterId: string = '';
  errorMessage: string = '';
  waiterLoadError: string = '';
  isModalOpen: boolean = false;
  isHistoryVisible: boolean = false;

  constructor(
    private readonly dataService: WaiterDataService,
    sessionService: WaiterSessionService
  ) {
    this.currentWaiter = sessionService.currentWaiter();
    this.selectedWaiterId = this.currentWaiter?.id ?? '';
  }

  ngOnInit(): void {
    this.dataService.listWaiters().subscribe({
      next: (waiters: Waiter[]) => {
        const storeId: string | undefined = this.currentWaiter?.storeId;
        this.waiters = storeId
          ? waiters.filter((waiter: Waiter) => waiter.storeId === storeId)
          : waiters;
      },
      error: () => {
        this.waiterLoadError = 'No se ha podido cargar la lista de camareros.';
      }
    });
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
    this.errorMessage = this.waiterLoadError;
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
    if (!this.selectedWaiterId) {
      this.errorMessage = 'Selecciona quién actualiza el stock.';
      return;
    }

    try {
      this.dataService.confirmBakeryStock(this.selectedWaiterId, this.draftQuantities);
      this.isModalOpen = false;
      this.stockConfirmed.emit();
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
