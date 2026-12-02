import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Customer, Waiter, WaiterLocation } from './models/waiter.models';
import { WaiterBrandFooterComponent } from './waiter-brand-footer.component';
import { WaiterBrandHeaderComponent } from './waiter-brand-header.component';
import { WaiterDataService } from './waiter-data.service';
import { WaiterSessionService } from './waiter-session.service';

/** Identifica a un cliente mediante llavero simulado o teléfono. */
@Component({
  selector: 'app-customer-identify',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    WaiterBrandHeaderComponent,
    WaiterBrandFooterComponent
  ],
  templateUrl: './customer-identify.component.html',
  styleUrl: './customer-identify.component.scss'
})
export class CustomerIdentifyComponent {
  readonly currentWaiter: Waiter | null;
  readonly currentLocation: WaiterLocation | null;
  keyTagCode: string = '';
  phone: string = '';
  keyTagErrorMessage: string = '';
  phoneErrorMessage: string = '';
  isSearching: boolean = false;

  constructor(
    private readonly dataService: WaiterDataService,
    private readonly sessionService: WaiterSessionService,
    private readonly router: Router,
    private readonly route: ActivatedRoute
  ) {
    this.currentWaiter = this.sessionService.currentWaiter();
    this.currentLocation = this.sessionService.currentLocation();
    if (!this.currentWaiter) {
      this.router.navigate(['/main/waiter']);
    } else if (!this.currentLocation) {
      this.router.navigate(['/main/waiter/location']);
    }
  }

  searchByKeyTag(): void {
    this.searching();
    this.dataService.findCustomerByKeyTag(this.keyTagCode).subscribe({
      next: (customer: Customer | null) => this.handleSearchResult(
        customer,
        'Llavero no registrado',
        'keyTagErrorMessage'
      ),
      error: () => this.handleSearchError('No se ha podido buscar el llavero.', 'keyTagErrorMessage')
    });
  }

  searchByPhone(): void {
    this.searching();
    this.dataService.findCustomerByPhone(this.phone).subscribe({
      next: (customer: Customer | null) => this.handleSearchResult(
        customer,
        'Cliente no encontrado',
        'phoneErrorMessage'
      ),
      error: () => this.handleSearchError('Introduce un teléfono válido para buscar.', 'phoneErrorMessage')
    });
  }

  registerCustomer(): void {
    this.router.navigate(['/main/waiter/register'], {
      queryParams: { tagCode: this.keyTagCode.trim() },
      relativeTo: this.route
    });
  }

  continueWithoutCustomer(): void {
    this.sessionService.clearCustomer();
    this.router.navigate(['/main/waiter/order']);
  }

  changeWaiter(): void {
    this.sessionService.clear();
    this.router.navigate(['/main/waiter']);
  }

  changeLocation(): void {
    this.sessionService.clearLocation();
    this.router.navigate(['/main/waiter/location']);
  }

  private searching(): void {
    this.keyTagErrorMessage = '';
    this.phoneErrorMessage = '';
    this.isSearching = true;
  }

  private handleSearchResult(
    customer: Customer | null,
    notFoundMessage: string,
    errorField: 'keyTagErrorMessage' | 'phoneErrorMessage'
  ): void {
    this.isSearching = false;
    if (!customer) {
      this[errorField] = notFoundMessage;
      return;
    }
    this.sessionService.setCustomer(customer);
    this.router.navigate(['/main/waiter/order']);
  }

  private handleSearchError(message: string, errorField: 'keyTagErrorMessage' | 'phoneErrorMessage'): void {
    this.isSearching = false;
    this[errorField] = message;
  }
}
