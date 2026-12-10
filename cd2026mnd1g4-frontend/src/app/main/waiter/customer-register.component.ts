import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Customer, Waiter } from './models/waiter.models';
import { WaiterBrandFooterComponent } from './waiter-brand-footer.component';
import { WaiterBrandHeaderComponent } from './waiter-brand-header.component';
import { WaiterDataService } from './waiter-data.service';
import { WaiterSessionService } from './waiter-session.service';

/** Registra un cliente nuevo. */
@Component({
  selector: 'app-customer-register',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    WaiterBrandHeaderComponent,
    WaiterBrandFooterComponent
  ],
  templateUrl: './customer-register.component.html',
  styleUrl: './customer-register.component.scss'
})
export class CustomerRegisterComponent {
  errorMessage: string = '';
  isSaving: boolean = false;

  readonly customerForm;

  constructor(
    formBuilder: FormBuilder,
    private readonly dataService: WaiterDataService,
    private readonly sessionService: WaiterSessionService,
    private readonly router: Router,
    route: ActivatedRoute
  ) {
    const waiter: Waiter | null = this.sessionService.currentWaiter();
    const location = this.sessionService.currentLocation();
    if (!waiter) {
      this.router.navigate(['/main/waiter']);
    } else if (!location) {
      this.router.navigate(['/main/waiter/location']);
    }
    const tagCode: string = route.snapshot.queryParamMap.get('tagCode') ?? '';
    this.customerForm = formBuilder.nonNullable.group({
      fullName: ['', [Validators.required, Validators.maxLength(120)]],
      phone: ['', [Validators.required, Validators.pattern(/^[0-9+()\s-]{6,20}$/)]],
      email: ['', [Validators.email, Validators.maxLength(160)]],
      keyTagCode: [tagCode, [Validators.maxLength(80)]]
    });
  }

  saveCustomer(): void {
    this.errorMessage = '';
    if (this.customerForm.invalid) {
      this.customerForm.markAllAsTouched();
      return;
    }

    this.isSaving = true;
    const waiter: Waiter | null = this.sessionService.currentWaiter();
    if (!waiter) {
      this.errorMessage = 'Selecciona un camarero antes de registrar al cliente.';
      this.isSaving = false;
      return;
    }
    const formValue = this.customerForm.getRawValue();
    this.dataService.registerCustomer({
      fullName: formValue.fullName,
      phone: formValue.phone,
      email: formValue.email,
      keyTagCode: formValue.keyTagCode,
      registeredVenueId: waiter.venueId
    }).subscribe({
      next: (customer: Customer) => {
        this.sessionService.setCustomer(customer);
        this.router.navigate(['/main/waiter/order']);
      },
      error: (error: Error) => {
        this.errorMessage = error.message || 'No se ha podido dar de alta al cliente.';
        this.isSaving = false;
      }
    });
  }

  generateKeyTagCode(): void {
    const code: string | null = this.dataService.getNextFreeNfcCode();
    if (!code) {
      this.errorMessage = 'No quedan llaveros disponibles';
      return;
    }

    this.customerForm.controls.keyTagCode.setValue(code);
    this.errorMessage = '';
  }

  cancel(): void {
    this.router.navigate(['/main/waiter/identify']);
  }
}
