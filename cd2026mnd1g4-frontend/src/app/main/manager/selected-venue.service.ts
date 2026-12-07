import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

/** Comparte el local seleccionado entre las vistas del gerente. */
@Injectable({ providedIn: 'root' })
export class SelectedVenueService {
  private readonly selectedVenueSubject: BehaviorSubject<string | null> =
    new BehaviorSubject<string | null>(null);
  readonly selectedVenue$: Observable<string | null> = this.selectedVenueSubject.asObservable();

  get selectedVenueId(): string | null {
    return this.selectedVenueSubject.value;
  }

  selectVenue(storeId: string | null): void {
    this.selectedVenueSubject.next(storeId);
  }
}
