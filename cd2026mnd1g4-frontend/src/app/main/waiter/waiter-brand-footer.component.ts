import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

/** Identifica de forma discreta el entorno de demostración. */
@Component({
  selector: 'app-waiter-brand-footer',
  standalone: true,
  imports: [RouterLink],
  template: `
    <footer class="waiter-brand-footer">
      <span>SmartCafé · Demo · cliente simulado</span>
      <a routerLink="/main/manager/sales">Ir a gerencia</a>
    </footer>
  `,
  styleUrl: '../../shared/styles/waiter-brand.scss'
})
export class WaiterBrandFooterComponent {}
