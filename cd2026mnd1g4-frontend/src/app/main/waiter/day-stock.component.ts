import { CommonModule } from '@angular/common';
import { Component, ElementRef, QueryList, ViewChild, ViewChildren } from '@angular/core';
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
  @ViewChildren('quantityInput') private quantityInputs!: QueryList<ElementRef<HTMLInputElement>>;
  @ViewChild('confirmButton') private confirmButton?: ElementRef<HTMLButtonElement>;

  readonly currentWaiter: Waiter | null;
  stockItems: BakeryStockItem[] = [];
  stockHistory: BakeryStockConfirmation[] = [];
  draftQuantities: Record<string, number> = {};
  invalidQuantityIds: Record<string, boolean> = {};
  errorMessage: string = '';
  isModalOpen: boolean = false;
  isHistoryVisible: boolean = false;
  private readonly invalidQuantityTimers: Map<string, ReturnType<typeof setTimeout>> = new Map();

  constructor(
    private readonly dataService: WaiterDataService,
    private readonly sessionService: WaiterSessionService
  ) {
    this.currentWaiter = sessionService.currentWaiter();
  }

  get todayConfirmation(): BakeryStockConfirmation | null {
    return this.dataService.getTodayBakeryStockConfirmation(this.currentWaiter?.storeId);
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
    this.stockItems = this.dataService.getBakeryStock(this.currentWaiter?.storeId);
    this.stockHistory = this.dataService.getBakeryStockConfirmations();
    this.draftQuantities = {};
    this.clearInvalidQuantityTimers();
    for (const item of this.stockItems) {
      this.draftQuantities[item.productId] = item.quantity;
    }
    this.invalidQuantityIds = {};
    this.isModalOpen = true;
  }

  closeModal(): void {
    this.isModalOpen = false;
  }

  changeQuantity(productId: string, change: number): void {
    this.draftQuantities[productId] = Math.min(999, Math.max(
      0,
      (this.draftQuantities[productId] ?? 0) + change
    ));
  }

  selectQuantity(event: Event): void {
    (event.currentTarget as HTMLInputElement).select();
  }

  updateQuantity(productId: string, event: Event): void {
    const input: HTMLInputElement = event.currentTarget as HTMLInputElement;
    if (input.value === '') {
      this.draftQuantities[productId] = 0;
      return;
    }

    const quantity: number = input.valueAsNumber;
    if (Number.isInteger(quantity) && quantity >= 0 && quantity <= 999) {
      this.draftQuantities[productId] = quantity;
    }
  }

  validateQuantity(productId: string, event: Event): void {
    const input: HTMLInputElement = event.currentTarget as HTMLInputElement;
    const quantity: number = input.valueAsNumber;
    const isInvalid: boolean = input.value === ''
      || !Number.isInteger(quantity)
      || quantity < 0
      || quantity > 999;
    const correctedQuantity: number = quantity > 999 ? 999 : isInvalid ? 0 : quantity;

    input.value = String(correctedQuantity);
    this.draftQuantities[productId] = correctedQuantity;

    if (isInvalid) {
      this.showInvalidQuantity(productId);
    } else {
      this.clearInvalidQuantityTimer(productId);
      delete this.invalidQuantityIds[productId];
    }
  }

  focusNextQuantity(index: number, event: Event): void {
    event.preventDefault();
    const nextInput: ElementRef<HTMLInputElement> | undefined =
      this.quantityInputs.toArray()[index + 1];
    if (nextInput) {
      nextInput.nativeElement.focus();
      return;
    }
    this.confirmButton?.nativeElement.focus();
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

  private showInvalidQuantity(productId: string): void {
    this.clearInvalidQuantityTimer(productId);
    this.invalidQuantityIds[productId] = true;
    const timer: ReturnType<typeof setTimeout> = setTimeout(() => {
      delete this.invalidQuantityIds[productId];
      this.invalidQuantityTimers.delete(productId);
    }, 1000);
    this.invalidQuantityTimers.set(productId, timer);
  }

  private clearInvalidQuantityTimer(productId: string): void {
    const timer: ReturnType<typeof setTimeout> | undefined =
      this.invalidQuantityTimers.get(productId);
    if (timer !== undefined) {
      clearTimeout(timer);
      this.invalidQuantityTimers.delete(productId);
    }
  }

  private clearInvalidQuantityTimers(): void {
    for (const timer of this.invalidQuantityTimers.values()) {
      clearTimeout(timer);
    }
    this.invalidQuantityTimers.clear();
  }
}
