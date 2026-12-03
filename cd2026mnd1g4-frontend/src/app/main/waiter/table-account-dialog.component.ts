import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { LocationAccount } from './models/waiter.models';

/** Presenta el detalle de una cuenta abierta de mesa o barra. */
@Component({
  selector: 'app-table-account-dialog',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './table-account-dialog.component.html',
  styleUrl: './table-account-dialog.component.scss'
})
export class TableAccountDialogComponent {
  @Input({ required: true }) account!: LocationAccount;
  @Input() message: string = '';
  @Input() errorMessage: string = '';

  @Output() readonly closed: EventEmitter<void> = new EventEmitter<void>();
  @Output() readonly addOrder: EventEmitter<void> = new EventEmitter<void>();
  @Output() readonly printAccount: EventEmitter<void> = new EventEmitter<void>();
  @Output() readonly releaseAccount: EventEmitter<void> = new EventEmitter<void>();

  /** Formatea un importe en céntimos para el desglose de la cuenta. */
  formatPrice(cents: number): string {
    return new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(cents / 100);
  }

  /** Añade el signo negativo al importe de un descuento. */
  formatNegativePrice(cents: number): string {
    return `−${this.formatPrice(cents)}`;
  }

  /** Solicita confirmación antes de emitir la liberación de la cuenta. */
  confirmRelease(): void {
    if (window.confirm('¿Seguro?')) {
      this.releaseAccount.emit();
    }
  }
}
