import { Component } from '@angular/core';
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
    sessionService: WaiterSessionService
  ) {
    this.brand = dataService.getDistributorBrand();
    this.waiter = sessionService.currentWaiter();
    this.location = sessionService.currentLocation();
    this.storeName = this.waiter
      ? this.brand.storeNames[this.waiter.storeId] ?? 'Local'
      : 'Local Rúa Nova';
  }
}
