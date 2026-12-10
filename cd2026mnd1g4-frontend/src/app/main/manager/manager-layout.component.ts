import { CommonModule } from '@angular/common';
import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  NavigationEnd,
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet
} from '@angular/router';
import { combineLatest, filter, startWith } from 'rxjs';
import { AuthService } from '../../core/auth.service';
import { WaiterSessionService } from '../waiter/waiter-session.service';
import { WaiterDataService } from '../waiter/waiter-data.service';
import { DashboardService } from './dashboard.service';
import { InsightService } from './insight.service';
import { SelectedVenueService } from './selected-venue.service';
import { Store } from '../waiter/models/waiter.models';

interface ManagerMenuItem {
  label: string;
  icon: string;
  route: string;
  question: string;
  onlyForAllVenues?: boolean;
}

interface ManagerMenuGroup {
  id: string;
  title: string;
  icon: string;
  items: ManagerMenuItem[];
}

/** Presenta la navegación y el contexto global/por local del gerente. */
@Component({
  selector: 'app-manager-layout',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './manager-layout.component.html',
  styleUrl: './manager-layout.component.scss'
})
export class ManagerLayoutComponent implements OnInit {
  private readonly destroyRef: DestroyRef = inject(DestroyRef);
  readonly stores: Store[];
  selectedVenueId: string | null = null;
  screenTitle: string = 'Inicio';
  screenQuestion: string = '';
  isGlobalScope: boolean = false;
  isSalesPage: boolean = false;
  isSidebarCollapsed: boolean = false;
  openGroupId: string | null = null;
  floatingGroupId: string | null = null;
  alertCount: number = 0;
  readonly homeItem: ManagerMenuItem = {
    label: 'Inicio',
    icon: 'home',
    route: '/main/manager/inicio',
    question: '¿Qué está pasando hoy en mis locales?'
  };
  readonly menuGroups: ManagerMenuGroup[] = [
    {
      id: 'analysis',
      title: 'Análisis',
      icon: 'chart',
      items: [
        {
          label: 'Resumen',
          icon: 'chart',
          route: '/main/manager/analisis/resumen',
          question: '¿Cómo va el negocio frente al periodo anterior?'
        },
        {
          label: 'Ventas',
          icon: 'trend',
          route: '/main/manager/sales',
          question: '¿Qué vendo, cuándo y dónde consumen mis clientes?'
        },
        {
          label: 'Fidelización',
          icon: 'heart',
          route: '/main/manager/analisis/fidelizacion',
          question: '¿Funciona el programa de puntos? ¿Vuelven mis clientes?'
        },
        {
          label: 'Compras y merma',
          icon: 'cart',
          route: '/main/manager/analisis/compras-merma',
          question: '¿Cuánto me cuesta lo que vendo y cuánto tiro?'
        },
        {
          label: 'Equipo',
          icon: 'user',
          route: '/main/manager/analisis/equipo',
          question: '¿Cómo rinde cada mesero?'
        },
        {
          label: 'Comparar locales',
          icon: 'compare',
          route: '/main/manager/analisis/comparar-locales',
          question: '¿Qué local va mejor y por qué?',
          onlyForAllVenues: true
        }
      ]
    },
    {
      id: 'loyalty',
      title: 'Fidelización',
      icon: 'heart',
      items: [
        {
          label: 'Promociones',
          icon: 'sparkle',
          route: '/main/manager/promociones/activas',
          question: '¿Qué ofertas tengo activas y cuáles debería lanzar?'
        },
        {
          label: 'Recompensas',
          icon: 'gift',
          route: '/main/manager/recompensas',
          question: '¿Qué regalo a cambio de los puntos?'
        },
        {
          label: 'Clientes',
          icon: 'users',
          route: '/main/manager/clientes',
          question: '¿Quiénes son mis clientes y cuánto consumen?'
        }
      ]
    },
    {
      id: 'purchasing',
      title: 'Compras y proveedores',
      icon: 'truck',
      items: [
        {
          label: 'Vitrina del día',
          icon: 'grid',
          route: '/main/manager/vitrina',
          question: '¿Qué bollería tengo hoy y cuánto me va a sobrar?'
        },
        {
          label: 'Pedidos a proveedores',
          icon: 'cart',
          route: '/main/manager/compras/pedidos-proveedores',
          question: '¿Qué tengo que pedir para mañana?'
        },
        {
          label: 'Proveedores',
          icon: 'truck',
          route: '/main/manager/compras/proveedores',
          question: '¿Quién me suministra, qué y cuándo?'
        }
      ]
    },
    {
      id: 'business',
      title: 'Negocio',
      icon: 'storefront',
      items: [
        {
          label: 'Carta y productos',
          icon: 'cup',
          route: '/main/manager/carta',
          question: '¿Qué vendo, a qué precio y con qué margen?'
        },
        {
          label: 'Meseros',
          icon: 'user-check',
          route: '/main/manager/meseros',
          question: '¿Quién trabaja en cada local?'
        },
        {
          label: 'Locales y dispositivos',
          icon: 'store-pin',
          route: '/main/manager/locales',
          question: '¿Qué locales y tablets tengo funcionando?'
        }
      ]
    }
  ];

  constructor(
    readonly authService: AuthService,
    private readonly dataService: WaiterDataService,
    private readonly dashboardService: DashboardService,
    private readonly insightService: InsightService,
    private readonly router: Router,
    private readonly sessionService: WaiterSessionService,
    private readonly venueService: SelectedVenueService
  ) {
    this.stores = this.dataService.getActiveStores();
  }

  ngOnInit(): void {
    this.venueService.selectedVenue$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((storeId: string | null) => {
        this.selectedVenueId = storeId;
      });

    combineLatest([
      this.venueService.selectedVenue$,
      this.dataService.dashboardOrders$
    ]).pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(([storeId]) => {
        this.updateAlertCount(this.isGlobalScope ? null : storeId);
      });

    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      startWith(null),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(() => this.updateRouteContext());
  }

  selectVenue(event: Event): void {
    const select: HTMLSelectElement = event.currentTarget as HTMLSelectElement;
    const storeId: string | null = select.value || null;
    if (storeId && !this.stores.some((store: Store) => store.id === storeId)) {
      return;
    }
    this.venueService.selectVenue(storeId);
  }

  toggleSidebar(): void {
    this.isSidebarCollapsed = !this.isSidebarCollapsed;
    this.floatingGroupId = null;
  }

  toggleGroup(group: ManagerMenuGroup, event: Event): void {
    event.stopPropagation();
    if (this.isSidebarCollapsed) {
      this.floatingGroupId = this.floatingGroupId === group.id ? null : group.id;
      return;
    }
    this.openGroupId = this.openGroupId === group.id ? null : group.id;
  }

  closeFloatingMenu(): void {
    this.floatingGroupId = null;
  }

  isGroupOpen(group: ManagerMenuGroup): boolean {
    return this.isSidebarCollapsed
      ? this.floatingGroupId === group.id
      : this.openGroupId === group.id;
  }

  isGroupActive(group: ManagerMenuGroup): boolean {
    return group.items.some((item: ManagerMenuItem) => this.isRouteActive(item.route));
  }

  isRouteActive(route: string): boolean {
    const currentPath: string = this.currentPath();
    if (route === '/main/manager/promociones/activas') {
      return currentPath.startsWith('/main/manager/promociones/');
    }
    return currentPath === route;
  }

  goToWaiter(): void {
    this.router.navigate(['/main/waiter']);
  }

  selectView(event: Event): void {
    if (!(event.target instanceof HTMLSelectElement)) {
      throw new Error('No se pudo leer la vista seleccionada.');
    }
    if (event.target.value === 'waiter') {
      this.goToWaiter();
      return;
    }
    if (event.target.value === 'manager') {
      this.router.navigate(['/main/manager/sales']);
      return;
    }
    throw new Error('La vista seleccionada no es válida.');
  }

  goToAlerts(): void {
    this.router.navigate(['/main/manager/inicio']);
  }

  logout(): void {
    this.authService.logout();
    this.sessionService.clear();
    this.venueService.selectVenue(null);
    this.router.navigate(['/login']);
  }

  private updateRouteContext(): void {
    let activeRoute = this.router.routerState.root;
    while (activeRoute.firstChild) {
      activeRoute = activeRoute.firstChild;
    }
    const routeTitle: string = activeRoute.snapshot.data['title'] ?? 'Inicio';
    this.screenTitle = this.router.url.startsWith('/main/manager/promociones/')
      ? 'Promociones'
      : routeTitle;
    this.screenQuestion = this.activeMenuItem()?.question ?? '';
    this.isGlobalScope = activeRoute.snapshot.data['scope'] === 'global';
    this.isSalesPage = this.currentPath() === '/main/manager/sales';
    this.openGroupId = this.activeGroupId();
    this.floatingGroupId = null;
    this.updateAlertCount(this.isGlobalScope ? null : this.selectedVenueId);
  }

  private updateAlertCount(storeId: string | null): void {
    const snapshot = this.dashboardService.getSnapshot(storeId);
    this.alertCount = this.insightService.getAlertCount(snapshot);
  }

  private activeGroupId(): string | null {
    const activeGroup: ManagerMenuGroup | undefined = this.menuGroups.find(
      (group: ManagerMenuGroup) => this.isGroupActive(group)
    );
    return activeGroup?.id ?? null;
  }

  private activeMenuItem(): ManagerMenuItem | undefined {
    if (this.isRouteActive(this.homeItem.route)) {
      return this.homeItem;
    }
    return this.menuGroups
      .flatMap((group: ManagerMenuGroup) => group.items)
      .find((item: ManagerMenuItem) => this.isRouteActive(item.route));
  }

  private currentPath(): string {
    const primaryRoute = this.router.parseUrl(this.router.url).root.children['primary'];
    const segments: string[] = primaryRoute?.segments.map((segment) => segment.path) ?? [];
    return `/${segments.join('/')}`;
  }
}
