import { Routes } from '@angular/router';
import { authGuard } from './core/auth.guard';
import { managerGuard } from './core/manager.guard';
import { LoginComponent } from './auth/login.component';
import { ItWorksComponent } from './main/it-works.component';
import { ManagerLayoutComponent } from './main/manager/manager-layout.component';
import { ManagerPageComponent } from './main/manager/manager-page.component';
import { SalesPanelComponent } from './main/manager/sales-panel.component';
import { LoyaltyAnalysisComponent } from './main/manager/loyalty-analysis.component';
import { WasteAnalysisComponent } from './main/manager/waste-analysis.component';
import { CustomerIdentifyComponent } from './main/waiter/customer-identify.component';
import { CustomerRegisterComponent } from './main/waiter/customer-register.component';
import { WaiterLocationComponent } from './main/waiter/waiter-location.component';
import { OrderComponent } from './main/waiter/order.component';
import { WaiterSelectComponent } from './main/waiter/waiter-select.component';

export const routes: Routes = [
	{ path: 'login', component: LoginComponent },
	{ path: 'it-works', component: ItWorksComponent, canActivate: [authGuard] },
	{
		path: 'main',
		canActivate: [authGuard],
		children: [
			{ path: '', pathMatch: 'full', redirectTo: 'waiter' },
			{
				path: 'manager',
				canActivate: [managerGuard],
				component: ManagerLayoutComponent,
				children: [
					{ path: '', pathMatch: 'full', redirectTo: 'inicio' },
					{ path: 'sales', component: SalesPanelComponent, data: { title: 'Panel de ventas', scope: 'venue' } },
					{ path: 'inicio', component: ManagerPageComponent, data: { title: 'Inicio', scope: 'venue', home: true } },
					{
						path: 'analisis',
						children: [
							{ path: 'resumen', component: ManagerPageComponent, data: { title: 'Resumen', scope: 'venue' } },
							{ path: 'ventas', pathMatch: 'full', redirectTo: '/main/manager/sales' },
							{ path: 'fidelizacion', component: LoyaltyAnalysisComponent, data: { title: 'Análisis de fidelización', scope: 'venue' } },
							{ path: 'merma', component: WasteAnalysisComponent, data: { title: 'Merma', scope: 'venue' } },
							{ path: 'compras', component: ManagerPageComponent, data: { title: 'Compras', scope: 'venue' } },
							{ path: 'compras-merma', pathMatch: 'full', redirectTo: 'merma' },
							{ path: 'equipo', component: ManagerPageComponent, data: { title: 'Equipo', scope: 'venue' } },
							{ path: 'comparar-locales', component: ManagerPageComponent, data: { title: 'Comparar locales', scope: 'venue' } }
						]
					},
					{
						path: 'promociones',
						children: [
							{ path: 'activas', component: ManagerPageComponent, data: { title: 'Promociones activas', scope: 'venue' } },
							{ path: 'sugerencias', component: ManagerPageComponent, data: { title: 'Sugerencias automáticas', scope: 'venue' } },
							{ path: 'nueva', component: ManagerPageComponent, data: { title: 'Nueva promoción', scope: 'venue' } }
						]
					},
					{ path: 'recompensas', component: ManagerPageComponent, data: { title: 'Recompensas', scope: 'global' } },
					{ path: 'clientes', component: ManagerPageComponent, data: { title: 'Clientes', scope: 'global' } },
					{ path: 'carta', component: ManagerPageComponent, data: { title: 'Carta y productos', scope: 'global' } },
					{ path: 'vitrina', component: ManagerPageComponent, data: { title: 'Vitrina del día', scope: 'venue' } },
					{
						path: 'compras',
						children: [
							{ path: 'pedidos-proveedores', component: ManagerPageComponent, data: { title: 'Pedidos a proveedores', scope: 'venue' } },
							{ path: 'proveedores', component: ManagerPageComponent, data: { title: 'Proveedores', scope: 'global' } }
						]
					},
					{ path: 'meseros', component: ManagerPageComponent, data: { title: 'Meseros', scope: 'venue' } },
					{ path: 'locales', component: ManagerPageComponent, data: { title: 'Locales y dispositivos', scope: 'venue' } },
					{ path: 'configuracion', component: ManagerPageComponent, data: { title: 'Configuración', scope: 'global' } }
				]
			},
			{
				path: 'waiter',
				children: [
					{ path: '', component: WaiterSelectComponent },
					{ path: 'location', component: WaiterLocationComponent },
					{ path: 'identify', component: CustomerIdentifyComponent },
					{ path: 'register', component: CustomerRegisterComponent },
					{ path: 'order', component: OrderComponent }
				]
			}
		]
	},
	{ path: '', pathMatch: 'full', redirectTo: 'login' },
	{ path: '**', redirectTo: 'login' }
];
