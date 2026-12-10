import { Injectable, signal } from '@angular/core';
import { BehaviorSubject, Observable, of, throwError } from 'rxjs';
import { ManagerOrder, ManagerOrderLine, ManagerOrderStatus } from '../manager/manager.models';
import { PromotionService } from '../manager/promotion.service';
import { DEMO_CUSTOMERS } from './demo-data/customer.data';
import { DEMO_PRODUCTS } from './demo-data/product.data';
import { DEMO_REWARDS } from './demo-data/reward.data';
import { DEMO_SUPPLIERS } from './demo-data/supplier.data';
import { DEMO_SUPPLIER_ORDERS } from './demo-data/supplier-order.data';
import { DEMO_VENUES } from './demo-data/venue.data';
import { DEMO_WAITERS } from './demo-data/waiter.data';
import {
  DemoCustomer,
  DemoProduct,
  DemoShowcaseStock,
  DemoSupplier,
  DemoSupplierOrder
} from './demo-data/demo-data.models';
import {
  BakeryStockConfirmation,
  BakeryStockItem,
  BakeryStockSnapshotItem,
  Customer,
  CustomerOrder,
  CustomerRegistration,
  DistributorBrand,
  FloorLocation,
  LocationAccount,
  LocationAccountRound,
  LocationAccountSummary,
  LocationAccountStatus,
  OrderDiscountLine,
  OrderLineInput,
  OrderLine,
  OrderQuote,
  OrderQuoteLine,
  OrderReceipt,
  OrderSubmission,
  PointsMovement,
  Product,
  Promotion,
  Reward,
  Supplier,
  Store,
  Venue,
  Waiter,
  WaiterLocation
} from './models/waiter.models';

interface PersistedLiveOrder {
  order: CustomerOrder;
  lines: OrderLine[];
  pointsMovements?: PointsMovement[];
  customer?: Customer;
}

const MONTHLY_IDENTIFICATION_RATES: number[] = [38, 41, 40, 44, 47, 46];

/** Proporciona datos y operaciones simuladas sustituibles por el servicio HTTP real. */
@Injectable({ providedIn: 'root' })
export class WaiterDataService {
  private readonly distributorBrand: DistributorBrand = {
    name: 'Siboney',
    slogan: 'Café con historia',
    storeNames: {
      'store-main': 'Local Rúa Nova',
      'store-outage': 'Local Calle Ferrol'
    },
    colors: {
      brand: '#5B4636',
      brandDark: '#43332A',
      accent: '#B3262E',
      secondary: '#43332A',
      background: '#F7F5F0',
      surface: '#FFFFFF',
      text: '#1E1E1E',
      muted: '#6F6A63',
      warning: '#B3262E',
      error: '#B3262E'
    }

  };

  private readonly waiters: Waiter[] = DEMO_WAITERS.map((waiter) => ({
    id: waiter.id,
    name: waiter.name,
    storeId: waiter.store_id,
    venueId: waiter.store_id,
    active: waiter.active
  }));

  private readonly stores: Store[] = DEMO_VENUES.map((venue) => ({
    id: venue.id,
    name: venue.name,
    active: venue.active,
    distributorId: venue.distributor_id
  }));

  private readonly floorLocations: FloorLocation[] = [
    { id: 'table-1', label: 'Mesa 1', kind: 'table', x: 14, y: 22, shape: 'round', seats: 2 },
    { id: 'table-2', label: 'Mesa 2', kind: 'table', x: 34, y: 22, shape: 'round', seats: 2 },
    { id: 'table-3', label: 'Mesa 3', kind: 'table', x: 54, y: 22, shape: 'round', seats: 2 },
    { id: 'table-4', label: 'Mesa 4', kind: 'table', x: 14, y: 50, shape: 'round', seats: 2 },
    { id: 'table-5', label: 'Mesa 5', kind: 'table', x: 34, y: 50, shape: 'round', seats: 2 },
    { id: 'table-6', label: 'Mesa 6', kind: 'table', x: 54, y: 50, shape: 'round', seats: 2 },
    { id: 'table-7', label: 'Mesa 7', kind: 'table', x: 14, y: 78, shape: 'round', seats: 2 },
    { id: 'table-8', label: 'Mesa 8', kind: 'table', x: 34, y: 78, shape: 'round', seats: 2 },
    { id: 'table-9', label: 'Mesa 9', kind: 'table', x: 54, y: 78, shape: 'round', seats: 2 },
    { id: 'table-10', label: 'Mesa 10', kind: 'table', x: 70, y: 22, shape: 'square', seats: 4 },
    { id: 'table-11', label: 'Mesa 11', kind: 'table', x: 70, y: 50, shape: 'square', seats: 4 },
    { id: 'table-12', label: 'Mesa 12', kind: 'table', x: 70, y: 78, shape: 'square', seats: 4 },
    { id: 'bar-b1', label: 'Barra B1', kind: 'bar', x: 84, y: 16, shape: 'stool', seats: 1 },
    { id: 'bar-b2', label: 'Barra B2', kind: 'bar', x: 84, y: 29, shape: 'stool', seats: 1 },
    { id: 'bar-b3', label: 'Barra B3', kind: 'bar', x: 84, y: 42, shape: 'stool', seats: 1 },
    { id: 'bar-b4', label: 'Barra B4', kind: 'bar', x: 84, y: 55, shape: 'stool', seats: 1 },
    { id: 'bar-b5', label: 'Barra B5', kind: 'bar', x: 84, y: 68, shape: 'stool', seats: 1 },
    { id: 'bar-b6', label: 'Barra B6', kind: 'bar', x: 84, y: 81, shape: 'stool', seats: 1 }
  ];
  private readonly takeawayLocation: WaiterLocation = {
    id: 'takeaway',
    label: 'Para llevar',
    kind: 'takeaway'
  };

  private readonly customers: Customer[] = DEMO_CUSTOMERS.map(
    (customer: DemoCustomer): Customer => ({
      id: customer.id,
      name: `${customer.first_name} ${customer.last_name}`,
      fullName: `${customer.first_name} ${customer.last_name}`,
      phone: customer.phone,
      email: customer.email,
      nfcTag: customer.nfc_tag,
      keyTagCode: customer.nfc_tag,
      points: customer.points_balance,
      favoriteProductNames: this.favoriteProductNames(customer),
      createdAt: this.customerCreatedAt(customer.created_day_offset),
      registeredVenueId: customer.store_ids[0] ?? DEMO_VENUES[0].id
    })
  );
  private readonly customerVenues: Map<string, string[]> = new Map(
    DEMO_CUSTOMERS.map((customer: DemoCustomer) => [customer.id, [...customer.store_ids]])
  );

  private readonly products: Product[] = DEMO_PRODUCTS.map(
    (product: DemoProduct): Product => ({
      id: product.id,
      name: product.name,
      category: product.category,
      price: product.sale_price_cents,
      active: true,
      unitPriceCents: product.sale_price_cents,
      costCents: product.cost_cents,
      costPrice: product.cost_cents,
      unitWeightGrams: this.productWeightGrams(product.id),
      supplierId: product.supplier_id,
      perishable: product.is_perishable
    })
  );

  private readonly defaultPastryStockQuantities: Record<string, number> = {
    'pastry-croissant': 6,
    'pastry-chocolate-napolitana': 4,
    'pastry-madeleine': 5,
    'pastry-chocolate-muffin': 3,
    'pastry-homemade-sponge': 2,
    'pastry-grandmother-cake': 2
  };
  private readonly pastryStockQuantities: Record<string, Record<string, number>> = {};
  private readonly pastryOpeningQuantities: Record<string, Record<string, number>> = {};
  readonly bakeryStockConfirmations = signal<BakeryStockConfirmation[]>([]);

  private readonly rewards: Reward[] = DEMO_REWARDS.map((reward) => ({
    id: reward.id,
    name: reward.name,
    productId: reward.product_id,
    pointsCost: reward.points_cost,
    active: reward.active
  }));

  private readonly receipts = new Map<string, OrderReceipt>();
  readonly salesOrders = signal<CustomerOrder[]>([]);
  readonly salesOrderLines = signal<OrderLine[]>([]);
  readonly pointsMovements = signal<PointsMovement[]>([]);
  readonly customerDirectory = signal<Customer[]>(this.customers);
  private readonly dashboardOrdersSubject: BehaviorSubject<ManagerOrder[]> =
    new BehaviorSubject<ManagerOrder[]>([]);
  readonly dashboardOrders$: Observable<ManagerOrder[]> = this.dashboardOrdersSubject.asObservable();
  private dashboardOrders: ManagerOrder[] = [];
  private readonly locationAccounts = new Map<string, LocationAccount>();
  private readonly locationAccountStatuses = new Map<string, LocationAccountStatus>();
  private nextCustomerNumber: number = 81;
  private nextOrderNumber: number = 1;
  private readonly liveOrdersStorageKey: string = 'smartcafe.liveOrders';

  constructor(private readonly promotionService: PromotionService = new PromotionService()) {
    this.seedLoyaltyCustomers();
    this.customerDirectory.set(this.customers.map((customer: Customer) => this.copyCustomer(customer)!));
    for (const store of this.stores) {
      this.pastryStockQuantities[store.id] = { ...this.defaultPastryStockQuantities };
      this.pastryOpeningQuantities[store.id] = { ...this.defaultPastryStockQuantities };
    }
    for (const location of this.floorLocations) {
      this.locationAccountStatuses.set(location.id, 'LIBRE');
    }
    this.dashboardOrders = this.generateHistoricalOrders();
    this.generateHistoricalShowcaseHistory();
    this.loadLiveOrders();
    this.publishDashboardOrders();
  }

  listWaiters(): Observable<Waiter[]> {
    return of(this.waiters.map((waiter: Waiter) => ({ ...waiter })));
  }

  getDistributorBrand(): DistributorBrand {
    return {
      ...this.distributorBrand,
      storeNames: { ...this.distributorBrand.storeNames },
      colors: { ...this.distributorBrand.colors }
    };
  }

  getLocations(): FloorLocation[] {
    return this.floorLocations.map((location: FloorLocation) => ({ ...location }));
  }

  getActiveStores(): Store[] {
    return this.stores
      .filter((store: Store) => store.active)
      .map((store: Store) => ({ ...store }));
  }

  getVenues(): Venue[] {
    return this.stores.map((store: Store) => ({
      id: store.id,
      distributorId: store.distributorId,
      name: store.name,
      active: store.active
    }));
  }

  getDashboardOrders(): ManagerOrder[] {
    return this.dashboardOrders.map((order: ManagerOrder) => this.copyDashboardOrder(order));
  }

  getSalesOrders(): CustomerOrder[] {
    return this.salesOrders().map((order: CustomerOrder) => ({ ...order }));
  }

  getSalesOrderLines(): OrderLine[] {
    return this.salesOrderLines().map((line: OrderLine) => ({ ...line }));
  }

  getDemoCustomers(): DemoCustomer[] {
    return DEMO_CUSTOMERS.map((customer: DemoCustomer) => ({
      ...customer,
      favorite_product_ids: [...customer.favorite_product_ids],
      store_ids: [...customer.store_ids]
    }));
  }

  /** Devuelve una copia de los proveedores de la semilla de demo. */
  getDemoSuppliers(): DemoSupplier[] {
    return DEMO_SUPPLIERS.map((supplier: DemoSupplier) => ({
      ...supplier,
      product_ids: [...supplier.product_ids]
    }));
  }

  getSuppliers(): Supplier[] {
    return DEMO_SUPPLIERS.map((supplier: DemoSupplier) => ({
      id: supplier.id,
      name: supplier.name
    }));
  }

  /** Genera un historial determinista de pedidos a proveedores para los últimos 180 días. */
  getDemoSupplierOrders(): DemoSupplierOrder[] {
    const history: DemoSupplierOrder[] = [];
    for (let dayOffset: number = 179; dayOffset >= 0; dayOffset -= 1) {
      if (dayOffset % 3 !== 0) {
        continue;
      }
      const orderDateKey: string = this.dateOffsetKey(dayOffset);
      const orderDate: Date = new Date(`${orderDateKey}T12:00:00`);
      const seed: number = this.historicalOrderSeed(orderDate, 'suppliers', 0);
      const templateIndex: number = seed % DEMO_SUPPLIER_ORDERS.length;
      const template: DemoSupplierOrder | undefined = DEMO_SUPPLIER_ORDERS[templateIndex];
      if (!template) {
        throw new Error('No hay pedidos de ejemplo para generar el historial de compras.');
      }
      history.push({
        ...template,
        id: `${template.id}-${orderDateKey}`,
        ordered_day_offset: dayOffset,
        expected_day_offset: Math.max(0, dayOffset - 1),
        status: dayOffset === 0
          ? template.status
          : template.status === 'Incidencia' && dayOffset % 9 === 0
            ? 'Incidencia'
            : 'Recibido',
        lines: template.lines.map((line) => ({ ...line }))
      });
    }
    return history;
  }

  /** Devuelve el histórico de stock diario de vitrina sin alterar el stock operativo. */
  getDemoShowcaseStock(): DemoShowcaseStock[] {
    const now: Date = new Date();
    const todayKey: string = this.localDateKey(now);
    const ordersById: Map<string, CustomerOrder> = new Map(
      this.salesOrders().map((order: CustomerOrder) => [order.id, order])
    );
    const soldByDay: Map<string, number> = new Map();
    for (const line of this.salesOrderLines()) {
      const order: CustomerOrder | undefined = ordersById.get(line.orderId);
      if (!order) {
        continue;
      }
      const key: string = `${this.localDateKey(new Date(order.createdAt))}|${order.venueId}|${line.productId}`;
      soldByDay.set(key, (soldByDay.get(key) ?? 0) + line.quantity);
    }
    const stockByKey: Map<string, DemoShowcaseStock> = new Map();
    for (const confirmation of this.bakeryStockConfirmations()) {
      const confirmationDate: Date = new Date(confirmation.confirmedAt);
      const dateKey: string = this.localDateKey(confirmationDate);
      const dayOffset: number = this.daysBetweenDateKeys(dateKey, todayKey);
      if (dayOffset < 0 || dayOffset >= 90) {
        continue;
      }
      for (const product of this.products) {
        if (product.category !== 'pastry') {
          continue;
        }
        const received: number = confirmation.receivedQuantities[product.id] ?? 0;
        if (received <= 0) {
          continue;
        }
        const key: string = `${dayOffset}|${confirmation.venueId}|${product.id}`;
        const row: DemoShowcaseStock = stockByKey.get(key) ?? {
          day_offset: dayOffset,
          store_id: confirmation.venueId,
          product_id: product.id,
          stock_initial: 0,
          sold: 0,
          leftover: 0,
          confirmed_by_waiter_id: confirmation.waiterId
        };
        row.stock_initial += received;
        row.confirmed_by_waiter_id = confirmation.waiterId;
        stockByKey.set(key, row);
      }
    }
    for (const row of stockByKey.values()) {
      row.sold = soldByDay.get(
        `${this.dateOffsetKey(row.day_offset)}|${row.store_id}|${row.product_id}`
      ) ?? 0;
      row.leftover = Math.max(0, row.stock_initial - row.sold);
    }
    return [...stockByKey.values()].sort(
      (first: DemoShowcaseStock, second: DemoShowcaseStock) =>
        first.day_offset - second.day_offset
        || first.store_id.localeCompare(second.store_id)
        || first.product_id.localeCompare(second.product_id)
    );
  }

  getTakeawayLocation(): WaiterLocation {
    return { ...this.takeawayLocation };
  }

  /** Devuelve el estado y el importe acumulado de una mesa o taburete. */
  getLocationAccountSummary(locationId: string): LocationAccountSummary {
    const status: LocationAccountStatus | undefined = this.locationAccountStatuses.get(locationId);
    if (status === undefined) {
      throw new Error('No se encuentra la ubicación seleccionada.');
    }
    return {
      status,
      totalCents: this.locationAccounts.get(locationId)?.totalCents ?? 0
    };
  }

  /** Devuelve una copia de la cuenta abierta de una ubicación. */
  getLocationAccount(locationId: string): LocationAccount | null {
    if (!this.locationAccountStatuses.has(locationId)) {
      throw new Error('No se encuentra la ubicación seleccionada.');
    }
    const account: LocationAccount | undefined = this.locationAccounts.get(locationId);
    return account ? this.copyLocationAccount(account) : null;
  }

  /** Simula la impresión del ticket de cuenta y cambia su estado a pendiente de pago. */
  printLocationAccount(locationId: string): Observable<void> {
    const account: LocationAccount | undefined = this.locationAccounts.get(locationId);
    if (!account) {
      return throwError(() => new Error('No hay una cuenta abierta para esta ubicación.'));
    }
    account.status = 'PENDIENTE_PAGO';
    this.locationAccountStatuses.set(locationId, 'PENDIENTE_PAGO');
    return of(void 0);
  }

  /** Libera una ubicación con cuenta abierta. */
  releaseLocationAccount(locationId: string): void {
    if (!this.locationAccounts.has(locationId)) {
      throw new Error('No hay una cuenta abierta para liberar en esta ubicación.');
    }
    this.locationAccounts.delete(locationId);
    this.locationAccountStatuses.set(locationId, 'LIBRE');
  }

  getBakeryStock(storeId: string = 'store-main'): BakeryStockItem[] {
    const quantities: Record<string, number> | undefined = this.pastryStockQuantities[storeId];
    if (!quantities) {
      throw new Error('No se encuentra el local de la vitrina.');
    }
    return this.products
      .filter((product: Product) => product.category === 'pastry')
      .map((product: Product) => ({
        productId: product.id,
        productName: product.name,
        quantity: quantities[product.id]
      }));
  }

  getBakeryStockSnapshot(storeId: string): BakeryStockSnapshotItem[] {
    const currentQuantities: Record<string, number> | undefined = this.pastryStockQuantities[storeId];
    const openingQuantities: Record<string, number> | undefined = this.pastryOpeningQuantities[storeId];
    if (!currentQuantities || !openingQuantities) {
      throw new Error('No se encuentra el local de la vitrina.');
    }
    return this.products
      .filter((product: Product) => product.category === 'pastry')
      .map((product: Product) => ({
        productId: product.id,
        productName: product.name,
        openingQuantity: openingQuantities[product.id],
        soldQuantity: openingQuantities[product.id] - currentQuantities[product.id],
        quantity: currentQuantities[product.id]
      }));
  }

  getBakeryStockConfirmations(): BakeryStockConfirmation[] {
    return this.bakeryStockConfirmations()
      .filter((confirmation: BakeryStockConfirmation) => !confirmation.isHistorical)
      .map((confirmation: BakeryStockConfirmation) => ({
        ...confirmation,
        quantities: { ...confirmation.quantities },
        receivedQuantities: { ...confirmation.receivedQuantities },
        unitCostsCents: { ...confirmation.unitCostsCents }
      }));
  }

  getTodayBakeryStockConfirmation(storeId?: string): BakeryStockConfirmation | null {
    const today: string = this.localDateKey(new Date());
    return this.bakeryStockConfirmations().find(
      (confirmation: BakeryStockConfirmation) =>
        !confirmation.isHistorical
        && this.localDateKey(new Date(confirmation.confirmedAt)) === today
        && (!storeId || this.waiters.find((waiter) => waiter.id === confirmation.waiterId)?.storeId === storeId)
    ) ?? null;
  }

  confirmBakeryStock(
    waiterId: string,
    quantities: Record<string, number>
  ): BakeryStockConfirmation {
    const waiter: Waiter | undefined = this.waiters.find(
      (candidate: Waiter) => candidate.id === waiterId
    );
    if (!waiter) {
      throw new Error('Selecciona un camarero válido para confirmar la vitrina.');
    }

    const pastryProducts: Product[] = this.products.filter(
      (product: Product) => product.category === 'pastry'
    );
    const updatedQuantities: Record<string, number> = {};
    for (const product of pastryProducts) {
      const quantity: number | undefined = quantities[product.id];
      if (quantity === undefined || !Number.isInteger(quantity) || quantity < 0) {
        throw new Error('Revisa las cantidades de la vitrina.');
      }
      updatedQuantities[product.id] = quantity;
    }

    for (const productId of Object.keys(quantities)) {
      if (!pastryProducts.some((product: Product) => product.id === productId)) {
        throw new Error('La vitrina contiene un producto no válido.');
      }
    }

    const currentQuantities: Record<string, number> | undefined = this.pastryStockQuantities[waiter.storeId];
    const openingQuantities: Record<string, number> | undefined = this.pastryOpeningQuantities[waiter.storeId];
    if (!currentQuantities || !openingQuantities) {
      throw new Error('No se encuentra el local de la vitrina.');
    }
    const confirmedAt: Date = new Date();
    const today: string = this.localDateKey(confirmedAt);
    const hasConfirmedToday: boolean = this.bakeryStockConfirmations().some(
      (entry: BakeryStockConfirmation) => !entry.isHistorical
        && entry.venueId === waiter.storeId
        && this.localDateKey(new Date(entry.confirmedAt)) === today
    );
    const receivedQuantities: Record<string, number> = {};
    const unitCostsCents: Record<string, number> = {};
    for (const product of pastryProducts) {
      receivedQuantities[product.id] = hasConfirmedToday
        ? Math.max(0, updatedQuantities[product.id] - currentQuantities[product.id])
        : updatedQuantities[product.id];
      unitCostsCents[product.id] = product.costPrice;
      currentQuantities[product.id] = updatedQuantities[product.id];
      openingQuantities[product.id] = updatedQuantities[product.id];
    }

    const confirmation: BakeryStockConfirmation = {
      id: `bakery-stock-${Date.now()}-${this.bakeryStockConfirmations().length}`,
      confirmedAt: confirmedAt.toISOString(),
      venueId: waiter.storeId,
      waiterId: waiter.id,
      waiterName: waiter.name,
      quantities: updatedQuantities,
      receivedQuantities,
      unitCostsCents,
      isReplenishment: hasConfirmedToday
        && Object.values(receivedQuantities).some((quantity: number) => quantity > 0)
    };
    this.bakeryStockConfirmations.update((history: BakeryStockConfirmation[]) =>
      [confirmation, ...history]
    );
    return {
      ...confirmation,
      quantities: { ...confirmation.quantities },
      receivedQuantities: { ...confirmation.receivedQuantities },
      unitCostsCents: { ...confirmation.unitCostsCents }
    };
  }

  getNextFreeNfcCode(): string | null {
    for (let codeNumber: number = 1; codeNumber <= 20; codeNumber++) {
      const code: string = `NFC-${String(codeNumber).padStart(4, '0')}`;
      if (!this.customers.some(
        (customer: Customer) => customer.keyTagCode?.toUpperCase() === code
      )) {
        return code;
      }
    }
    return null;
  }

  findCustomerByKeyTag(code: string): Observable<Customer | null> {
    const normalizedCode: string = code.trim().toUpperCase();
    if (!normalizedCode) {
      return throwError(() => new Error('El código del llavero es obligatorio.'));
    }
    return of(this.copyCustomer(this.customers.find(
      (customer: Customer) => customer.keyTagCode?.toUpperCase() === normalizedCode
    ) ?? null));
  }

  findCustomerByPhone(phone: string): Observable<Customer | null> {
    const normalizedPhone: string = this.normalizePhone(phone);
    if (normalizedPhone.length < 6) {
      return throwError(() => new Error('Introduce un teléfono válido.'));
    }
    return of(this.copyCustomer(this.customers.find(
      (customer: Customer) => this.normalizePhone(customer.phone) === normalizedPhone
    ) ?? null));
  }

  registerCustomer(request: CustomerRegistration): Observable<Customer> {
    const fullName: string = request.fullName.trim();
    const phone: string = this.normalizePhone(request.phone);
    const keyTagCode: string | null = request.keyTagCode?.trim().toUpperCase() || null;

    if (!fullName || phone.length < 6
      || !this.stores.some((store: Store) => store.id === request.registeredVenueId)) {
      return throwError(() => new Error('Revisa los campos obligatorios.'));
    }
    if (this.customers.some((customer: Customer) => this.normalizePhone(customer.phone) === phone)) {
      return throwError(() => new Error('Ya existe un cliente con ese teléfono.'));
    }
    if (keyTagCode && this.customers.some((customer: Customer) => customer.keyTagCode === keyTagCode)) {
      return throwError(() => new Error('Ese código de llavero ya está registrado.'));
    }

    const customer: Customer = {
      id: `customer-${this.nextCustomerNumber++}`,
      name: fullName,
      fullName,
      phone,
      email: request.email?.trim() || null,
      nfcTag: keyTagCode,
      keyTagCode,
      points: 0,
      favoriteProductNames: [],
      createdAt: new Date().toISOString(),
      registeredVenueId: request.registeredVenueId
    };
    this.customers.push(customer);
    this.customerVenues.set(customer.id, [customer.registeredVenueId]);
    this.customerDirectory.set(this.customers.map((entry: Customer) => this.copyCustomer(entry)!));
    return of({ ...customer, favoriteProductNames: [...customer.favoriteProductNames] });
  }

  getProducts(): Observable<Product[]> {
    return of(this.products.map((product: Product) => ({ ...product })));
  }

  getProductsSnapshot(): Product[] {
    return this.products.map((product: Product) => ({ ...product }));
  }

  getPromotions(storeId?: string, now: Date = new Date()): Observable<Promotion[]> {
    const promotions: Promotion[] = storeId
      ? this.promotionService.getAvailablePromotions(storeId, now)
      : this.promotionService.getPromotions().filter((promotion: Promotion) => promotion.active);
    return of(promotions);
  }

  getRewards(): Observable<Reward[]> {
    return of(this.rewards
      .filter((reward: Reward) => reward.active)
      .map((reward: Reward) => ({ ...reward })));
  }

  getRewardsSnapshot(): Reward[] {
    return this.rewards.map((reward: Reward) => ({ ...reward }));
  }

  setRewardActive(rewardId: string, active: boolean): void {
    const reward: Reward | undefined = this.rewards.find(
      (candidate: Reward) => candidate.id === rewardId
    );
    if (!reward) {
      throw new Error(`No se encuentra la recompensa ${rewardId}.`);
    }
    reward.active = active;
  }

  quoteOrder(
    items: OrderLineInput[],
    promotionId: string | null,
    rewardId: string | null,
    customer: Customer | null,
    storeId?: string,
    now: Date = new Date()
  ): OrderQuote {
    this.validateQuoteItems(items);
    const promotion: Promotion | undefined = promotionId
      ? this.promotionService.getPromotion(promotionId)
      : undefined;
    if (promotionId && !promotion) {
      throw new Error('La promoción seleccionada no está disponible.');
    }
    if (
      promotion
      && (!promotion.active || (storeId && !this.promotionService.isAvailable(promotion, storeId, now)))
    ) {
      throw new Error('La promoción seleccionada ya no está disponible para este local.');
    }

    const reward: Reward | undefined = rewardId
      ? this.rewards.find((candidate: Reward) => candidate.id === rewardId)
      : undefined;
    if (rewardId && (!reward || !reward.active)) {
      throw new Error('La recompensa seleccionada no está disponible.');
    }
    if (reward && (
      !customer
      || customer.points < reward.pointsCost
      || !items.some((item: OrderLineInput) => item.productId === reward.productId)
    )) {
      throw new Error('El cliente no puede realizar el canje seleccionado.');
    }

    const lines: OrderQuoteLine[] = items.map((item: OrderLineInput) => {
      const product: Product | undefined = this.products.find(
        (candidate: Product) => candidate.id === item.productId
      );
      if (!product) {
        throw new Error('El pedido contiene un producto no válido.');
      }
      const subtotalCents: number = product.unitPriceCents * item.quantity;
      const discounts: OrderDiscountLine[] = [];
      const rewardApplies: boolean = reward?.productId === product.id;
      const rewardDiscountCents: number = rewardApplies
        ? Math.min(product.unitPriceCents, subtotalCents)
        : 0;
      if (reward && rewardApplies) {
        discounts.push({
          name: reward.name,
          amountCents: rewardDiscountCents,
          kind: 'reward',
          pointsCost: reward.pointsCost
        });
      }

      const remainingQuantity: number = item.quantity - (rewardApplies ? 1 : 0);
      const remainingCents: number = subtotalCents - rewardDiscountCents;
      const promotionDiscountCents: number = this.calculateProductPromotionDiscount(
        product,
        remainingQuantity,
        remainingCents,
        promotion
      );
      if (promotion && promotionDiscountCents > 0) {
        discounts.push({
          name: promotion.name,
          amountCents: promotionDiscountCents,
          kind: 'promotion',
          pointsCost: null
        });
      }

      return {
        productId: product.id,
        productName: product.name,
        quantity: item.quantity,
        unitPriceCents: product.unitPriceCents,
        subtotalCents,
        discounts,
        totalCents: Math.max(0, remainingCents - promotionDiscountCents)
      };
    });

    const subtotalCents: number = lines.reduce(
      (total: number, line: OrderQuoteLine) => total + line.subtotalCents,
      0
    );
    const rewardDiscountCents: number = lines.reduce(
      (total: number, line: OrderQuoteLine) => total + line.discounts
        .filter((discount: OrderDiscountLine) => discount.kind === 'reward')
        .reduce((lineTotal: number, discount: OrderDiscountLine) => lineTotal + discount.amountCents, 0),
      0
    );
    const linePromotionDiscountCents: number = lines.reduce(
      (total: number, line: OrderQuoteLine) => total + line.discounts
        .filter((discount: OrderDiscountLine) => discount.kind === 'promotion')
        .reduce((lineTotal: number, discount: OrderDiscountLine) => lineTotal + discount.amountCents, 0),
      0
    );
    const postRewardCents: number = subtotalCents - rewardDiscountCents;
    const orderDiscountPercent: number | null = promotion?.target === 'order'
      ? promotion.discountPercent
      : null;
    if (promotion?.target === 'order' && orderDiscountPercent === null) {
      throw new Error(`La promoción ${promotion.id} no tiene un porcentaje válido.`);
    }
    const orderDiscountCents: number = orderDiscountPercent === null
      ? 0
      : Math.min(postRewardCents, Math.round(postRewardCents * orderDiscountPercent / 100));
    const promotionDiscountCents: number = linePromotionDiscountCents + orderDiscountCents;
    const totalDiscountCents: number = rewardDiscountCents + promotionDiscountCents;
    const totalCents: number = Math.max(0, subtotalCents - totalDiscountCents);
    const pointsEarned: number = customer ? Math.floor(totalCents / 100) : 0;
    const customerPointsAfterOrder: number | null = customer
      ? Math.max(0, customer.points - (reward?.pointsCost ?? 0)) + pointsEarned
      : null;

    return {
      lines,
      subtotalCents,
      orderDiscountCents,
      orderDiscountName: orderDiscountCents > 0 ? promotion?.name ?? null : null,
      promotionDiscountCents,
      rewardDiscountCents,
      totalDiscountCents,
      totalCents,
      pointsEarned,
      customerPointsAfterOrder
    };
  }

  sendOrder(request: OrderSubmission): Observable<OrderReceipt> {
    if (!request.waiterId || request.items.length === 0) {
      return throwError(() => new Error('Selecciona al menos un producto antes de enviar el pedido.'));
    }
    if (!request.location) {
      return throwError(() => new Error('Selecciona una ubicación válida antes de enviar el pedido.'));
    }
    const location: WaiterLocation | undefined = this.resolveLocation(request.location);
    if (!location) {
      return throwError(() => new Error('Selecciona una ubicación válida antes de enviar el pedido.'));
    }
    if (request.items.some((item) =>
      !this.products.some((product: Product) => product.id === item.productId)
      || !Number.isInteger(item.quantity)
      || item.quantity <= 0
    )) {
      return throwError(() => new Error('El pedido contiene productos o cantidades no válidas.'));
    }
    if (new Set(request.items.map((item: OrderLineInput) => item.productId)).size !== request.items.length) {
      return throwError(() => new Error('El pedido contiene productos repetidos en distintas líneas.'));
    }
    const waiter: Waiter | undefined = this.waiters.find(
      (candidate: Waiter) => candidate.id === request.waiterId
    );
    if (!waiter) {
      return throwError(() => new Error('No se encuentra el camarero seleccionado.'));
    }
    const store: Store | undefined = this.stores.find(
      (candidate: Store) => candidate.id === waiter.storeId
    );
    if (!store) {
      return throwError(() => new Error('No se encuentra el local del camarero seleccionado.'));
    }
    const pastryQuantities: Record<string, number> | undefined =
      this.pastryStockQuantities[store.id];
    if (!pastryQuantities) {
      return throwError(() => new Error('No se encuentra el stock de bollería del local.'));
    }
    for (const item of request.items) {
      const product: Product | undefined = this.products.find(
        (candidate: Product) => candidate.id === item.productId
      );
      if (product?.category === 'pastry' && item.quantity > pastryQuantities[product.id]) {
        return throwError(() => new Error(`No quedan suficientes unidades de ${product.name}.`));
      }
    }

    const customer: Customer | null = request.customerId
      ? this.customers.find((candidate: Customer) => candidate.id === request.customerId) ?? null
      : null;
    if (request.customerId && !customer) {
      return throwError(() => new Error('No se encuentra el cliente seleccionado.'));
    }
    const openAccount: LocationAccount | undefined = location.kind === 'takeaway'
      ? undefined
      : this.locationAccounts.get(location.id);
    if (openAccount && openAccount.customer?.id !== (customer?.id ?? null)) {
      return throwError(() => new Error('La cuenta abierta pertenece a otro cliente.'));
    }

    let quote: OrderQuote;
    try {
      quote = this.quoteOrder(
        request.items,
        request.promotionId,
        request.rewardId,
        customer,
        store.id
      );
    } catch (error: unknown) {
      return throwError(() => error instanceof Error
        ? error
        : new Error('No se ha podido calcular el pedido.'));
    }
    for (const item of request.items) {
      const product: Product | undefined = this.products.find(
        (candidate: Product) => candidate.id === item.productId
      );
      if (product?.category === 'pastry') {
        pastryQuantities[product.id] -= item.quantity;
      }
    }
    if (customer) {
      customer.points = quote.customerPointsAfterOrder ?? customer.points;
      this.customerDirectory.set(this.customers.map((entry: Customer) => this.copyCustomer(entry)!));
    }

    const receipt: OrderReceipt = {
      id: `order-${Date.now()}-${this.nextOrderNumber++}`,
      waiterId: waiter.id,
      location: { ...location },
      quote,
      totalCents: quote.totalCents,
      pointsEarned: quote.pointsEarned,
      customerPointsAfterOrder: quote.customerPointsAfterOrder,
      status: 'SENT_TO_TPV'
    };
    this.receipts.set(receipt.id, receipt);
    this.addDashboardOrder(receipt, store, waiter, customer, request);
    if (location.kind !== 'takeaway') {
      this.addLocationAccountRound(location, waiter, customer, receipt);
    }
    return of(receipt);
  }

  printTicket(receiptId: string): Observable<void> {
    const receipt: OrderReceipt | undefined = this.receipts.get(receiptId);
    if (!receipt) {
      return throwError(() => new Error('No se encuentra el pedido para imprimir el ticket.'));
    }
    if (receipt.location.kind !== 'takeaway') {
      const account: LocationAccount | undefined =
        this.locationAccounts.get(receipt.location.id);
      if (!account) {
        return throwError(() => new Error('No hay una cuenta abierta para esta ubicación.'));
      }
      account.status = 'PENDIENTE_PAGO';
      this.locationAccountStatuses.set(receipt.location.id, 'PENDIENTE_PAGO');
    }
    return of(void 0);
  }

  private validateQuoteItems(items: OrderLineInput[]): void {
    if (items.some((item: OrderLineInput) =>
      !this.products.some((product: Product) => product.id === item.productId)
      || !Number.isInteger(item.quantity)
      || item.quantity <= 0
    )) {
      throw new Error('El pedido contiene productos o cantidades no válidas.');
    }

  }

  private resolveLocation(location: WaiterLocation): WaiterLocation | undefined {
    if (location.kind === 'takeaway') {
      return location.id === this.takeawayLocation.id ? this.takeawayLocation : undefined;
    }
    return this.floorLocations.find(
      (candidate: FloorLocation) => candidate.id === location.id && candidate.kind === location.kind
    );
  }

  private calculateProductPromotionDiscount(
    product: Product,
    remainingQuantity: number,
    remainingCents: number,
    promotion: Promotion | undefined
  ): number {
    if (!promotion || promotion.target === 'order') {
      return 0;
    }
    const targetMatches: boolean = promotion.target === 'product'
      ? promotion.productId === product.id
      : promotion.category === product.category;
    if (!targetMatches) {
      return 0;
    }
    if (promotion.kind === 'twoForOne') {
      return Math.min(
        remainingCents,
        Math.floor(remainingQuantity / 2) * product.unitPriceCents
      );
    }
    if (promotion.kind === 'freeProduct') {
      return Math.min(remainingCents, product.unitPriceCents);
    }
    if (promotion.discountPercent === null) {
      throw new Error(`La promoción ${promotion.id} no tiene un porcentaje válido.`);
    }
    return Math.min(
      remainingCents,
      Math.round(product.unitPriceCents * promotion.discountPercent / 100) * remainingQuantity
    );
  }

  private copyQuote(quote: OrderQuote): OrderQuote {
    return {
      ...quote,
      lines: quote.lines.map((line: OrderQuoteLine) => ({
        ...line,
        discounts: line.discounts.map((discount: OrderDiscountLine) => ({ ...discount }))
      }))
    };
  }

  private addLocationAccountRound(
    location: FloorLocation,
    waiter: Waiter,
    customer: Customer | null,
    receipt: OrderReceipt
  ): void {
    const account: LocationAccount | undefined = this.locationAccounts.get(location.id);
    const round: LocationAccountRound = {
      receipt: this.copyReceipt(receipt),
      createdAt: new Date().toISOString()
    };
    if (account) {
      account.status = 'OCUPADA';
      account.customer = customer ? this.copyCustomer(customer) : null;
      account.rounds.push(round);
      account.totalCents += receipt.totalCents;
      this.locationAccountStatuses.set(location.id, 'OCUPADA');
      return;
    }

    this.locationAccounts.set(location.id, {
      location: { ...location },
      status: 'OCUPADA',
      customer: customer ? this.copyCustomer(customer) : null,
      waiter: { ...waiter },
      openedAt: new Date().toISOString(),
      rounds: [round],
      totalCents: receipt.totalCents
    });
    this.locationAccountStatuses.set(location.id, 'OCUPADA');
  }

  private copyLocationAccount(account: LocationAccount): LocationAccount {
    return {
      ...account,
      location: { ...account.location },
      customer: account.customer ? this.copyCustomer(account.customer) : null,
      waiter: { ...account.waiter },
      rounds: account.rounds.map((round: LocationAccountRound) => ({
        ...round,
        receipt: this.copyReceipt(round.receipt)
      }))
    };
  }

  private copyReceipt(receipt: OrderReceipt): OrderReceipt {
    return {
      ...receipt,
      location: { ...receipt.location },
      quote: this.copyQuote(receipt.quote)
    };
  }

  private generateHistoricalOrders(): ManagerOrder[] {
    const now: Date = new Date();
    const today: Date = new Date(now);
    today.setHours(0, 0, 0, 0);
    const hourlyPattern: number[] = [
      7, 8, 8, 9, 9, 10, 10, 11, 12, 13, 16, 16, 17, 17, 18, 18
    ];
    const orders: ManagerOrder[] = [];
    const salesOrders: CustomerOrder[] = [];
    const salesOrderLines: OrderLine[] = [];
    const pointsMovements: PointsMovement[] = [];
    const customerBalances: Map<string, number> = new Map(
      this.customers.map((customer: Customer) => [customer.id, customer.points])
    );

    for (let dayOffset: number = 179; dayOffset >= 0; dayOffset -= 1) {
      for (let venueIndex: number = 0; venueIndex < this.stores.length; venueIndex += 1) {
        const store: Store = this.stores[venueIndex];
        const orderCount: number = venueIndex === 0 ? 70 : 65;
        for (let orderIndex: number = 0; orderIndex < orderCount; orderIndex += 1) {
          const createdAt: Date = new Date(today);
          createdAt.setDate(today.getDate() - dayOffset);
          const seed: number = this.historicalOrderSeed(createdAt, store.id, orderIndex);
          const promotionId: string | null = this.historicalPromotionForSeed(seed);
          const hour: number = hourlyPattern[orderIndex % hourlyPattern.length];
          const isToday: boolean = this.localDateKey(createdAt) === this.localDateKey(now);
          const latestMinute: number = isToday && hour === now.getHours()
            ? now.getMinutes()
            : 59;
          const minute: number = latestMinute > 0 ? seed % (latestMinute + 1) : 0;
          createdAt.setHours(hour, minute, 0, 0);
          if (createdAt > now) {
            continue;
          }

          const waiterId: string = this.historicalWaiterId(store.id, hour, seed);
          const waiter: Waiter | undefined = this.waiters.find(
            (candidate: Waiter) => candidate.id === waiterId
          );
          if (!waiter) {
            throw new Error(`No se encuentra el camarero ${waiterId} del historial.`);
          }

          const isRewardOrder: boolean = seed % 35 === 0;
          const reward: Reward | undefined = isRewardOrder
            ? this.rewards[(dayOffset + venueIndex + orderIndex) % this.rewards.length]
            : undefined;
          const rewardId: string | null = reward?.id ?? null;
          const products: Product[] = this.historicalProducts(seed, promotionId, rewardId);
          const lineQuantities: number[] = products.map(() => 2);
          const subtotal: number = products.reduce(
            (total: number, product: Product, index: number) =>
              total + product.unitPriceCents * lineQuantities[index],
            0
          );
          const promotionDiscount: number = this.historicalPromotionDiscount(
            promotionId,
            products,
            lineQuantities,
            subtotal
          );
          const rewardDiscount: number = reward
            ? this.products.find((product: Product) => product.id === reward.productId)?.unitPriceCents ?? 0
            : 0;
          const monthOffset: number = (now.getFullYear() - createdAt.getFullYear()) * 12
            + now.getMonth() - createdAt.getMonth();
          const identificationRate: number = monthOffset >= 0 && monthOffset < 6
            ? MONTHLY_IDENTIFICATION_RATES[5 - monthOffset]
            : venueIndex === 0 ? 50 : 35;
          const identified: boolean = isRewardOrder
            || (seed % 100 < identificationRate);
          const customerPool: Customer[] = this.customers.filter((candidate: Customer) =>
            this.customerVenues.get(candidate.id)?.includes(store.id)
          );
          const desiredOriginVenueId: string = isRewardOrder && seed % 5 === 0
            ? this.stores.find((candidate: Store) => candidate.id !== store.id)?.id ?? store.id
            : store.id;
          const eligibleRewardCustomers: Customer[] = this.customers.filter(
            (candidate: Customer) =>
              (customerBalances.get(candidate.id) ?? 0) >= (reward?.pointsCost ?? 0)
              && candidate.registeredVenueId === desiredOriginVenueId
          );
          const customer: Customer | null = isRewardOrder
            ? eligibleRewardCustomers[(dayOffset + venueIndex + orderIndex) % Math.max(1, eligibleRewardCustomers.length)]
              ?? null
            : !identified || customerPool.length === 0
              ? null
              : customerPool[(seed + orderIndex * dayOffset) % customerPool.length];
          const orderId: string = `demo-${store.id}-${dayOffset}-${orderIndex}`;
          const canRedeem: boolean = Boolean(
            reward && customer && (customerBalances.get(customer.id) ?? 0) >= reward.pointsCost
          );
          const effectiveRewardId: string | null = canRedeem ? rewardId : null;
          const discount: number = Math.min(
            subtotal,
            promotionDiscount + (canRedeem ? rewardDiscount : 0)
          );
          const total: number = subtotal - discount;
          const order: CustomerOrder = {
            id: orderId,
            venueId: store.id,
            waiterId: waiter.id,
            ...(customer ? { customerId: customer.id } : {}),
            location: ['Mesa 1', 'Barra B2', 'Para llevar'][seed % 3],
            ...(promotionId ? { promotionId } : {}),
            ...(effectiveRewardId ? { rewardId: effectiveRewardId } : {}),
            subtotal,
            discount: promotionDiscount + (canRedeem ? rewardDiscount : 0),
            total,
            pointsEarned: customer ? Math.floor(total / 100) : 0,
            status: 'SENT_TO_TPV',
            createdAt: createdAt.toISOString()
          };
          salesOrders.push(order);
          products.forEach((product: Product, lineIndex: number) => {
            const quantity: number = lineQuantities[lineIndex];
            salesOrderLines.push({
              id: `${orderId}-line-${lineIndex + 1}`,
              orderId,
              productId: product.id,
              quantity,
              unitPrice: product.unitPriceCents,
              lineTotal: product.unitPriceCents * quantity
            });
          });
          if (customer && order.pointsEarned > 0) {
            pointsMovements.push({
              id: `earn-${orderId}`,
              customerId: customer.id,
              orderId,
              movementType: 'EARN',
              points: order.pointsEarned,
              createdAt: order.createdAt
            });
          }
          if (customer && canRedeem && reward) {
              pointsMovements.push({
              id: `redeem-${orderId}`,
              customerId: customer.id,
              orderId,
              movementType: 'REDEEM',
              points: reward.pointsCost,
              createdAt: order.createdAt,
              sourceVenueId: customer.registeredVenueId
            });
          }
          if (customer) {
            const currentBalance: number = customerBalances.get(customer.id) ?? 0;
            customerBalances.set(
              customer.id,
              currentBalance - (canRedeem && reward ? reward.pointsCost : 0) + order.pointsEarned
            );
          }
          orders.push({
            id: order.id,
            createdAt: order.createdAt,
            storeId: store.id,
            storeName: store.name,
            waiterId: waiter.id,
            waiterName: waiter.name,
            customerId: customer?.id ?? null,
            customerName: customer?.fullName ?? null,
            totalCents: total,
            status: 'SENT',
            promotionId,
            lines: products.map((product: Product, index: number) => ({
              productId: product.id,
              quantity: lineQuantities[index]
            }))
          });
        }
      }
    }

    this.salesOrders.set(salesOrders);
    this.salesOrderLines.set(salesOrderLines);
    this.pointsMovements.set(pointsMovements);
    this.customerDirectory.set(this.customers.map((customer: Customer) => this.copyCustomer(customer)!));
    return orders.sort(
      (first: ManagerOrder, second: ManagerOrder) =>
        new Date(second.createdAt).getTime() - new Date(first.createdAt).getTime()
    );
  }

  private generateHistoricalShowcaseHistory(): void {
    const now: Date = new Date();
    const today: Date = new Date(now);
    today.setHours(0, 0, 0, 0);
    const pastryProducts: Product[] = this.products.filter(
      (product: Product) => product.category === 'pastry'
    );
    const waiterByStore: Map<string, Waiter> = new Map(
      this.waiters.map((waiter: Waiter) => [waiter.storeId, waiter])
    );
    const orderById: Map<string, CustomerOrder> = new Map(
      this.salesOrders().map((order: CustomerOrder) => [order.id, order])
    );
    const salesByDayProduct: Map<string, number> = new Map();
    for (const line of this.salesOrderLines()) {
      const order: CustomerOrder | undefined = orderById.get(line.orderId);
      if (!order) {
        continue;
      }
      const product: Product | undefined = pastryProducts.find(
        (candidate: Product) => candidate.id === line.productId
      );
      if (!product) {
        continue;
      }
      const dayKey: string = this.localDateKey(new Date(order.createdAt));
      const key: string = `${dayKey}|${order.venueId}|${product.id}`;
      salesByDayProduct.set(key, (salesByDayProduct.get(key) ?? 0) + line.quantity);
    }

    const history: BakeryStockConfirmation[] = [];
    for (let dayOffset: number = 179; dayOffset >= 0; dayOffset -= 1) {
      const date: Date = new Date(today);
      date.setDate(today.getDate() - dayOffset);
      const dayKey: string = this.localDateKey(date);
      for (let venueIndex: number = 0; venueIndex < this.stores.length; venueIndex += 1) {
        const store: Store = this.stores[venueIndex];
        const waiter: Waiter | undefined = waiterByStore.get(store.id);
        if (!waiter) {
          throw new Error(`No se encuentra el camarero para el local ${store.id}.`);
        }
        const morningQuantities: Record<string, number> = {};
        const replenishmentQuantities: Record<string, number> = {};
        const unitCostsCents: Record<string, number> = {};
        pastryProducts.forEach((product: Product, productIndex: number) => {
          const key: string = `${dayKey}|${store.id}|${product.id}`;
          const sold: number = salesByDayProduct.get(key) ?? 0;
          const hasReplenishment: boolean = (dayOffset + productIndex + venueIndex) % 4 === 0;
          const received: number = sold === 0
            ? dayOffset % 3 === productIndex % 3 ? 1 : 0
            : Math.ceil(sold * (hasReplenishment ? 1.16 : 1.12));
          const morning: number = hasReplenishment
            ? Math.max(1, Math.floor(received * 0.72))
            : received;
          morningQuantities[product.id] = morning;
          replenishmentQuantities[product.id] = Math.max(0, received - morning);
          unitCostsCents[product.id] = this.historicalUnitCost(product, date);
        });

        const morningAt: Date = new Date(date);
        morningAt.setHours(7, 30, 0, 0);
        if (morningAt <= now) {
          history.push({
            id: `showcase-${store.id}-${dayOffset}-morning`,
            confirmedAt: morningAt.toISOString(),
            venueId: store.id,
            waiterId: waiter.id,
            waiterName: waiter.name,
            quantities: { ...morningQuantities },
            receivedQuantities: { ...morningQuantities },
            unitCostsCents: { ...unitCostsCents },
            isHistorical: true,
            isReplenishment: false
          });
        }

        if (Object.values(replenishmentQuantities).some((quantity: number) => quantity > 0)) {
          const replenishmentAt: Date = new Date(date);
          replenishmentAt.setHours(13, 15, 0, 0);
          if (replenishmentAt <= now) {
            history.push({
              id: `showcase-${store.id}-${dayOffset}-replenishment`,
              confirmedAt: replenishmentAt.toISOString(),
              venueId: store.id,
              waiterId: waiter.id,
              waiterName: waiter.name,
              quantities: { ...replenishmentQuantities },
              receivedQuantities: { ...replenishmentQuantities },
              unitCostsCents: { ...unitCostsCents },
              isHistorical: true,
              isReplenishment: true
            });
          }
        }
      }
    }
    this.bakeryStockConfirmations.set(history.sort(
      (first: BakeryStockConfirmation, second: BakeryStockConfirmation) =>
        new Date(second.confirmedAt).getTime() - new Date(first.confirmedAt).getTime()
    ));
  }

  private historicalUnitCost(product: Product, date: Date): number {
    if (product.supplierId !== 'supplier-ferreiro') {
      return product.costPrice;
    }
    const now: Date = new Date();
    const monthsAgo: number = Math.max(
      0,
      (now.getFullYear() - date.getFullYear()) * 12 + now.getMonth() - date.getMonth()
    );
    return Math.round(product.costPrice / Math.pow(1.02, monthsAgo));
  }

  private productWeightGrams(productId: string): number {
    const weights: Record<string, number> = {
      'pastry-croissant': 60,
      'pastry-chocolate-napolitana': 80,
      'pastry-madeleine': 50,
      'pastry-chocolate-muffin': 90,
      'pastry-homemade-sponge': 100,
      'pastry-grandmother-cake': 120
    };
    return weights[productId] ?? 70;
  }

  private historicalWaiterId(storeId: string, hour: number, seed: number): string {
    if (storeId === 'store-main') {
      return hour < 12
        ? seed % 2 === 0 ? 'waiter-lucia' : 'waiter-andres'
        : 'waiter-marta';
    }
    return hour < 12 ? 'waiter-ivan' : 'waiter-sara';
  }

  private historicalOrderSeed(date: Date, storeId: string, orderIndex: number): number {
    const seedText: string = `${this.localDateKey(date)}|${storeId}|${orderIndex}`;
    let seed: number = 2_166_136_261;
    for (let index: number = 0; index < seedText.length; index += 1) {
      seed ^= seedText.charCodeAt(index);
      seed = Math.imul(seed, 16_777_619);
    }
    return seed >>> 0;
  }

  private historicalPromotionForSeed(seed: number): string | null {
    const promotionSlot: number = seed % 1000;
    if (promotionSlot < 10) {
      return 'promo-pastry-two-for-one';
    }
    if (promotionSlot < 15) {
      return 'promo-napolitana-20';
    }
    if (promotionSlot < 21) {
      return 'promo-order-15';
    }
    return null;
  }

  private historicalProducts(
    seed: number,
    promotionId: string | null,
    rewardId: string | null
  ): Product[] {
    const activeProducts: Product[] = this.products.filter((product: Product) => product.active);
    const coffeeProducts: Product[] = activeProducts.filter(
      (product: Product) => product.category === 'coffee'
    );
    if (activeProducts.length === 0 || coffeeProducts.length === 0) {
      throw new Error('No hay productos activos para generar el historial de ventas.');
    }
    const selected: Product[] = [
      seed % 10 < 7
        ? coffeeProducts[seed % coffeeProducts.length]
        : activeProducts[seed % activeProducts.length]
    ];
    if (seed % 3 !== 0) {
      const additional: Product = activeProducts[(seed * 7 + 5) % activeProducts.length];
      if (additional.id !== selected[0].id) {
        selected.push(additional);
      }
    }
    const requiredProductIds: string[] = [];
    if (promotionId === 'promo-pastry-two-for-one') {
      requiredProductIds.push('pastry-croissant');
    } else if (promotionId === 'promo-napolitana-20') {
      requiredProductIds.push('pastry-chocolate-napolitana');
    }
    if (rewardId) {
      const reward: Reward | undefined = this.rewards.find(
        (candidate: Reward) => candidate.id === rewardId
      );
      if (!reward) {
        throw new Error(`No se encuentra la recompensa ${rewardId} del historial.`);
      }
      requiredProductIds.push(reward.productId);
    }
    for (const productId of requiredProductIds) {
      const required: Product | undefined = activeProducts.find((product: Product) => product.id === productId);
      if (!required) {
        throw new Error(`No se encuentra el producto ${productId} requerido por el historial de fidelización.`);
      }
      if (!selected.some((product: Product) => product.id === productId)) {
        selected.push(required);
      }
    }
    return selected;
  }

  private historicalPromotionDiscount(
    promotionId: string | null,
    products: Product[],
    quantities: number[],
    subtotal: number
  ): number {
    if (promotionId === 'promo-pastry-two-for-one') {
      const index: number = products.findIndex((product: Product) => product.id === 'pastry-croissant');
      return index < 0 ? 0 : Math.floor(quantities[index] / 2) * products[index].unitPriceCents;
    }
    if (promotionId === 'promo-napolitana-20') {
      const product: Product | undefined = products.find(
        (candidate: Product) => candidate.id === 'pastry-chocolate-napolitana'
      );
      return product ? Math.round(product.unitPriceCents * 0.2) : 0;
    }
    return promotionId === 'promo-order-15' ? Math.round(subtotal * 0.15) : 0;
  }

  private seedLoyaltyCustomers(): void {
    const names: string[] = [
      'Alba', 'Nicolás', 'Noa', 'Leo', 'Paula', 'Daniel', 'Valeria', 'Diego',
      'Inés', 'Mario', 'Aitana', 'Gabriel', 'Celia', 'Bruno', 'Irene', 'Álvaro'
    ];
    let sequence: number = 1;
    for (const store of this.stores) {
      const currentCount: number = this.customers.filter((customer: Customer) =>
        this.customerVenues.get(customer.id)?.includes(store.id)
      ).length;
      for (let index: number = currentCount; index < 150; index += 1) {
        const firstName: string = names[(sequence * 7) % names.length];
        const lastName: string = names[(sequence * 11 + 3) % names.length];
        const customer: Customer = {
          id: `loyalty-customer-${store.id}-${index + 1}`,
          name: `${firstName} ${lastName}`,
          fullName: `${firstName} ${lastName}`,
          phone: `699${String(100000 + sequence).slice(-6)}`,
          email: null,
          nfcTag: null,
          keyTagCode: null,
          points: 40 + (sequence % 8) * 10,
          favoriteProductNames: [],
          createdAt: this.customerCreatedAt((sequence * 13) % 90),
          registeredVenueId: store.id
        };
        this.customers.push(customer);
        this.customerVenues.set(customer.id, [store.id]);
        sequence += 1;
      }
    }
  }

  private customerCreatedAt(dayOffset: number): string {
    const createdAt: Date = new Date();
    createdAt.setUTCDate(createdAt.getUTCDate() - dayOffset);
    createdAt.setUTCHours(12, 0, 0, 0);
    return createdAt.toISOString();
  }

  private pointsMovementsForOrder(order: CustomerOrder, venueId: string): PointsMovement[] {
    if (!order.customerId) {
      return [];
    }
    const movements: PointsMovement[] = [];
    if (order.pointsEarned > 0) {
      movements.push({
        id: `earn-${order.id}`,
        customerId: order.customerId,
        orderId: order.id,
        movementType: 'EARN',
        points: order.pointsEarned,
        createdAt: order.createdAt
      });
    }
    if (order.rewardId) {
      const reward: Reward | undefined = this.rewards.find(
        (candidate: Reward) => candidate.id === order.rewardId
      );
      if (!reward) {
        throw new Error(`No se encuentra la recompensa ${order.rewardId} del pedido ${order.id}.`);
      }
      const customer: Customer | undefined = this.customers.find(
        (candidate: Customer) => candidate.id === order.customerId
      );
      if (!customer) {
        throw new Error(`No se encuentra el cliente ${order.customerId} del pedido ${order.id}.`);
      }
      movements.push({
        id: `redeem-${order.id}`,
        customerId: order.customerId,
        orderId: order.id,
        movementType: 'REDEEM',
        points: reward.pointsCost,
        createdAt: order.createdAt,
        sourceVenueId: customer.registeredVenueId
      });
    }
    return movements;
  }

  private favoriteProductNames(customer: DemoCustomer): string[] {
    if (customer.id === 'customer-carmen') {
      return ['Croissant', 'Café con leche'];
    }
    if (customer.id === 'customer-pablo') {
      return ['Tostada con tomate', 'Café solo'];
    }
    return customer.favorite_product_ids
      .map((productId: string) => DEMO_PRODUCTS.find((product) => product.id === productId)?.name)
      .filter((name): name is string => name !== undefined);
  }

  private addDashboardOrder(
    receipt: OrderReceipt,
    store: Store,
    waiter: Waiter,
    customer: Customer | null,
    request: OrderSubmission
  ): void {
    const createdAt: string = new Date().toISOString();
    const order: CustomerOrder = {
      id: receipt.id,
      venueId: store.id,
      waiterId: waiter.id,
      ...(customer ? { customerId: customer.id } : {}),
      location: receipt.location.label,
      ...(request.promotionId ? { promotionId: request.promotionId } : {}),
      ...(request.rewardId ? { rewardId: request.rewardId } : {}),
      subtotal: receipt.quote.subtotalCents,
      discount: receipt.quote.totalDiscountCents,
      total: receipt.totalCents,
      pointsEarned: receipt.pointsEarned,
      status: 'SENT_TO_TPV',
      createdAt
    };
    this.salesOrders.update((orders: CustomerOrder[]) => [...orders, order]);
    const newLines: OrderLine[] = receipt.quote.lines.map((line, index: number) => ({
        id: `${receipt.id}-line-${index + 1}`,
        orderId: receipt.id,
        productId: line.productId,
        quantity: line.quantity,
        unitPrice: line.unitPriceCents,
        lineTotal: line.subtotalCents
      }));
    this.salesOrderLines.update((lines: OrderLine[]) => [...lines, ...newLines]);
    const newMovements: PointsMovement[] = this.pointsMovementsForOrder(order, store.id);
    this.pointsMovements.update((movements: PointsMovement[]) => [...movements, ...newMovements]);
    this.persistLiveOrders(order);
    this.dashboardOrders.push({
      id: order.id,
      createdAt,
      storeId: store.id,
      storeName: store.name,
      waiterId: waiter.id,
      waiterName: waiter.name,
      customerId: customer?.id ?? null,
      customerName: customer?.fullName ?? null,
      totalCents: order.total,
      status: this.managerOrderStatus(),
      promotionId: request.promotionId,
      lines: request.items.map((line: OrderLineInput) => ({ ...line }))
    });
    this.publishDashboardOrders();
  }

  private loadLiveOrders(): void {
    let rawOrders: string | null;
    try {
      if (typeof localStorage === 'undefined') {
        return;
      }
      rawOrders = localStorage.getItem(this.liveOrdersStorageKey);
    } catch (error: unknown) {
      console.warn('No se pudieron leer los pedidos guardados en este dispositivo.', error);
      return;
    }
    if (!rawOrders) {
      return;
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(rawOrders) as unknown;
    } catch (error: unknown) {
      console.warn('El historial local de pedidos no tiene un formato JSON válido.', error);
      return;
    }
    if (!Array.isArray(parsed)) {
      console.warn('El historial local de pedidos no contiene una lista.');
      return;
    }

    const restored: PersistedLiveOrder[] = parsed
      .filter((record: unknown): record is PersistedLiveOrder => this.isPersistedLiveOrder(record))
      .map((record: PersistedLiveOrder) => ({
        ...record,
        ...(record.customer
          ? {
            customer: {
              ...record.customer,
              registeredVenueId: this.stores.some(
                (store: Store) => store.id === record.customer?.registeredVenueId
              )
                ? record.customer.registeredVenueId
                : record.order.venueId
            }
          }
          : {})
      }));
    if (restored.length !== parsed.length) {
      console.warn('Se omitieron pedidos locales con datos incompletos o no válidos.');
    }
    const loadedOrders: CustomerOrder[] = restored.map((record) => record.order);
    const loadedLines: OrderLine[] = restored.flatMap((record) => record.lines);
    const loadedMovements: PointsMovement[] = restored.flatMap((record: PersistedLiveOrder) =>
      record.pointsMovements ?? this.pointsMovementsForOrder(record.order, record.order.venueId)
    );
    for (const record of restored) {
      if (record.customer && !this.customers.some((customer: Customer) => customer.id === record.customer?.id)) {
        this.customers.push(record.customer);
        this.customerVenues.set(record.customer.id, [record.customer.registeredVenueId]);
      }
    }
    this.salesOrders.update((orders: CustomerOrder[]) => [...orders, ...loadedOrders]);
    this.salesOrderLines.update((lines: OrderLine[]) => [...lines, ...loadedLines]);
    this.pointsMovements.update((movements: PointsMovement[]) => [...movements, ...loadedMovements]);
    this.customerDirectory.set(this.customers.map((customer: Customer) => this.copyCustomer(customer)!));
    this.dashboardOrders.push(...restored.map((record) => this.toManagerOrder(record)));
  }

  private persistLiveOrders(order: CustomerOrder): void {
    const currentOrders: CustomerOrder[] = this.salesOrders()
      .filter((candidate: CustomerOrder) => candidate.id.startsWith('order-'));
    const currentOrderIds: Set<string> = new Set(
      currentOrders.map((candidate: CustomerOrder) => candidate.id)
    );
    const liveOrderLines: OrderLine[] = this.salesOrderLines().filter(
      (line: OrderLine) => currentOrderIds.has(line.orderId)
    );
    const records: PersistedLiveOrder[] = currentOrders.map((candidate: CustomerOrder) => {
      const customer: Customer | undefined = this.customers.find(
        (entry: Customer) => entry.id === candidate.customerId
      );
      return {
        order: candidate,
        lines: liveOrderLines.filter((line: OrderLine) => line.orderId === candidate.id),
        pointsMovements: this.pointsMovements().filter(
          (movement: PointsMovement) => movement.orderId === candidate.id
        ),
        ...(customer ? { customer: this.copyCustomer(customer)! } : {})
      };
    });
    try {
      if (typeof localStorage === 'undefined') {
        return;
      }
      localStorage.setItem(this.liveOrdersStorageKey, JSON.stringify(records));
    } catch (error: unknown) {
      console.warn(`No se pudo guardar el pedido ${order.id} en el almacenamiento local.`, error);
    }
  }

  private isPersistedLiveOrder(value: unknown): value is PersistedLiveOrder {
    if (typeof value !== 'object' || value === null || !('order' in value) || !('lines' in value)) {
      return false;
    }
    const record = value as {
      order: unknown;
      lines: unknown;
      pointsMovements?: unknown;
      customer?: unknown;
    };
    if (!this.isCustomerOrder(record.order) || !Array.isArray(record.lines)) {
      return false;
    }
    const order: CustomerOrder = record.order;
    const lines: unknown[] = record.lines;
    const pointsMovements: unknown = record.pointsMovements;
    const customer: unknown = record.customer;
    return lines.every((line: unknown) => this.isOrderLine(line))
      && (lines as OrderLine[]).length > 0
      && (lines as OrderLine[]).every((line: OrderLine) =>
        line.orderId === order.id
        && this.products.some((product: Product) => product.id === line.productId)
      )
      && this.stores.some((store: Store) => store.id === order.venueId)
      && this.waiters.some((waiter: Waiter) => waiter.id === order.waiterId)
      && (pointsMovements === undefined || (
        Array.isArray(pointsMovements)
        && pointsMovements.every((movement: unknown) => this.isPointsMovement(movement))
      ))
      && (customer === undefined || this.isCustomer(customer));
  }

  private isPointsMovement(value: unknown): value is PointsMovement {
    if (typeof value !== 'object' || value === null) {
      return false;
    }
    const movement = value as Partial<PointsMovement>;
    return typeof movement.id === 'string'
      && typeof movement.customerId === 'string'
      && (movement.orderId === null || typeof movement.orderId === 'string')
      && (movement.movementType === 'EARN' || movement.movementType === 'REDEEM')
      && typeof movement.points === 'number'
      && Number.isFinite(movement.points)
      && typeof movement.createdAt === 'string'
      && Number.isFinite(Date.parse(movement.createdAt))
      && (movement.sourceVenueId === undefined || this.stores.some(
        (store: Store) => store.id === movement.sourceVenueId
      ));
  }

  private isCustomer(value: unknown): value is Customer {
    if (typeof value !== 'object' || value === null) {
      return false;
    }
    const customer = value as Partial<Customer>;
    return typeof customer.id === 'string'
      && typeof customer.name === 'string'
      && typeof customer.fullName === 'string'
      && typeof customer.phone === 'string'
      && Array.isArray(customer.favoriteProductNames)
      && typeof customer.points === 'number'
      && Number.isFinite(customer.points)
      && (customer.registeredVenueId === undefined
        || this.stores.some((store: Store) => store.id === customer.registeredVenueId))
      && typeof customer.createdAt === 'string'
      && Number.isFinite(Date.parse(customer.createdAt));
  }

  private isCustomerOrder(value: unknown): value is CustomerOrder {
    if (typeof value !== 'object' || value === null) {
      return false;
    }
    const order = value as Partial<CustomerOrder>;
    return typeof order.id === 'string'
      && typeof order.venueId === 'string'
      && typeof order.waiterId === 'string'
      && typeof order.location === 'string'
      && typeof order.subtotal === 'number'
      && typeof order.discount === 'number'
      && typeof order.total === 'number'
      && typeof order.pointsEarned === 'number'
      && order.status === 'SENT_TO_TPV'
      && typeof order.createdAt === 'string'
      && Number.isFinite(Date.parse(order.createdAt))
      && (order.customerId === undefined || typeof order.customerId === 'string')
      && (order.promotionId === undefined || typeof order.promotionId === 'string')
      && (order.rewardId === undefined || typeof order.rewardId === 'string');
  }

  private isOrderLine(value: unknown): value is OrderLine {
    if (typeof value !== 'object' || value === null) {
      return false;
    }
    const line = value as Partial<OrderLine>;
    return typeof line.id === 'string'
      && typeof line.orderId === 'string'
      && typeof line.productId === 'string'
      && typeof line.quantity === 'number'
      && Number.isInteger(line.quantity)
      && line.quantity > 0
      && typeof line.unitPrice === 'number'
      && Number.isFinite(line.unitPrice)
      && typeof line.lineTotal === 'number'
      && Number.isFinite(line.lineTotal);
  }

  private toManagerOrder(record: PersistedLiveOrder): ManagerOrder {
    const order: CustomerOrder = record.order;
    const store: Store | undefined = this.stores.find(
      (candidate: Store) => candidate.id === order.venueId
    );
    const waiter: Waiter | undefined = this.waiters.find(
      (candidate: Waiter) => candidate.id === order.waiterId
    );
    if (!store || !waiter) {
      throw new Error(`El pedido persistido ${order.id} hace referencia a un local o camarero inexistente.`);
    }
    const customer: Customer | undefined = order.customerId
      ? this.customers.find((candidate: Customer) => candidate.id === order.customerId)
      : undefined;
    return {
      id: order.id,
      createdAt: order.createdAt,
      storeId: store.id,
      storeName: store.name,
      waiterId: waiter.id,
      waiterName: waiter.name,
      customerId: customer?.id ?? null,
      customerName: customer?.fullName ?? null,
      totalCents: order.total,
      status: 'SENT',
      promotionId: order.promotionId ?? null,
      lines: record.lines.map((line: OrderLine) => ({
        productId: line.productId,
        quantity: line.quantity
      }))
    };
  }

  private managerOrderStatus(): ManagerOrderStatus {
    return 'SENT';
  }

  private publishDashboardOrders(): void {
    this.dashboardOrders.sort(
      (first: ManagerOrder, second: ManagerOrder) =>
        new Date(second.createdAt).getTime() - new Date(first.createdAt).getTime()
    );
    this.dashboardOrdersSubject.next(this.getDashboardOrders());
  }

  private copyDashboardOrder(order: ManagerOrder): ManagerOrder {
    return {
      ...order,
      lines: order.lines.map((line: ManagerOrderLine) => ({ ...line }))
    };
  }

  private normalizePhone(phone: string): string {
    return phone.replace(/\D/g, '');
  }

  private localDateKey(date: Date): string {
    const year: number = date.getFullYear();
    const month: string = String(date.getMonth() + 1).padStart(2, '0');
    const day: string = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  private dateOffsetKey(dayOffset: number): string {
    const date: Date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - dayOffset);
    return this.localDateKey(date);
  }

  private daysBetweenDateKeys(fromKey: string, toKey: string): number {
    const [fromYear, fromMonth, fromDay] = fromKey.split('-').map(Number);
    const [toYear, toMonth, toDay] = toKey.split('-').map(Number);
    if (!fromYear || !fromMonth || !fromDay || !toYear || !toMonth || !toDay) {
      throw new Error('No se pudo interpretar una fecha del historial de vitrina.');
    }
    const fromUtc: number = Date.UTC(fromYear, fromMonth - 1, fromDay);
    const toUtc: number = Date.UTC(toYear, toMonth - 1, toDay);
    return Math.round((toUtc - fromUtc) / 86_400_000);
  }

  private copyCustomer(customer: Customer | null): Customer | null {
    return customer ? { ...customer, favoriteProductNames: [...customer.favoriteProductNames] } : null;
  }
}
