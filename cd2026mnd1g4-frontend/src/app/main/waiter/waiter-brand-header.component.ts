import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { DistributorBrand, Waiter, WaiterLocation } from './models/waiter.models';
import { WaiterDataService } from './waiter-data.service';
import { WaiterSessionService } from './waiter-session.service';

/** Presenta la marca y el contexto activo de atención. */
@Component({
  selector: 'app-waiter-brand-header',
  standalone: true,
  template: `
    <header class="waiter-brand-header">
      <div class="waiter-brand-identity">
        <img class="waiter-brand-logo" src="/brand/siboney-logo.png" alt="Siboney">
      </div>
      <div class="waiter-brand-context">
        <span>{{ storeName }}</span>
        @if (waiter && location) {
          <span>Atiende: {{ waiter.name }}</span>
          <span>{{ location.label }}</span>
        }
        <label class="waiter-role-switch">
          <span>Ver como:</span>
          <select value="waiter" (change)="selectView($event)" aria-label="Ver como">
            <option value="waiter">Camarero</option>
            <option value="manager">Gerente</option>
          </select>
        </label>
      </div>
    </header>
  `,
  styleUrl: '../../shared/styles/waiter-brand.scss'
})
export class WaiterBrandHeaderComponent {
  readonly brand: DistributorBrand;
  readonly waiter: Waiter | null;
  readonly location: WaiterLocation | null;
  readonly storeName: string;

  constructor(
    dataService: WaiterDataService,
    sessionService: WaiterSessionService,
    private readonly router: Router
  ) {
    this.brand = dataService.getDistributorBrand();
    this.waiter = sessionService.currentWaiter();
    this.location = sessionService.currentLocation();
    this.storeName = this.waiter
      ? this.brand.storeNames[this.waiter.storeId] ?? 'Local'
      : 'Local Rúa Nova';
  }

  selectView(event: Event): void {
    if (!(event.target instanceof HTMLSelectElement)) {
      throw new Error('No se pudo leer la vista seleccionada.');
    }
    if (event.target.value === 'manager') {
      this.router.navigateByUrl('/main/manager/sales');
      return;
    }
    if (event.target.value !== 'waiter') {
      throw new Error('La vista seleccionada no es válida.');
    }
  }
}
