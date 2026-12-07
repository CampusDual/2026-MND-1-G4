import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, of, throwError } from 'rxjs';
import { ManagerOrder, ManagerOrderLine, ManagerOrderStatus } from '../manager/manager.models';
import {
  BakeryStockConfirmation,
  BakeryStockItem,
  Customer,
  CustomerRegistration,
  DistributorBrand,
  FloorLocation,
  LocationAccount,
  LocationAccountRound,
  LocationAccountSummary,
  LocationAccountStatus,
  OrderDiscountLine,
  OrderLineInput,
  OrderQuote,
  OrderQuoteLine,
  OrderReceipt,
  OrderSubmission,
  Product,
  Promotion,
  Reward,
  Store,
  Waiter,
  WaiterLocation
} from './models/waiter.models';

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

  private readonly waiters: Waiter[] = [
    { id: 'waiter-lucia', name: 'Lucía', storeId: 'store-main' },
    { id: 'waiter-andres', name: 'Andrés', storeId: 'store-main' },
    { id: 'waiter-marta', name: 'Marta', storeId: 'store-outage' }
  ];

  private readonly stores: Store[] = [
    { id: 'store-main', name: 'Rúa Nova', active: true, posAvailable: true },
    { id: 'store-outage', name: 'Calle Ferrol', active: true, posAvailable: false }
  ];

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

  private readonly customers: Customer[] = [
    {
      id: 'customer-carmen',
      fullName: 'Carmen López',
      phone: '600111222',
      email: null,
      keyTagCode: 'NFC-0001',
      points: 120,
      favoriteProductNames: ['Croissant', 'Café con leche']
    },
    {
      id: 'customer-pablo',
      fullName: 'Pablo Rivas',
      phone: '600333444',
      email: null,
      keyTagCode: 'NFC-0002',
      points: 35,
      favoriteProductNames: ['Tostada con tomate', 'Café solo']
    }
  ];

  private readonly products: Product[] = [
    { id: 'coffee-solo', name: 'Café solo', category: 'coffee', unitPriceCents: 140 },
    { id: 'coffee-milk', name: 'Café con leche', category: 'coffee', unitPriceCents: 170 },
    { id: 'coffee-cappuccino', name: 'Capuchino', category: 'coffee', unitPriceCents: 230 },
    { id: 'drink-orange-juice', name: 'Zumo de naranja', category: 'drink', unitPriceCents: 280 },
    { id: 'pastry-croissant', name: 'Croissant', category: 'pastry', unitPriceCents: 160 },
    {
      id: 'pastry-chocolate-napolitana',
      name: 'Napolitana de chocolate',
      category: 'pastry',
      unitPriceCents: 180
    },
    { id: 'pastry-madeleine', name: 'Magdalena', category: 'pastry', unitPriceCents: 120 },
    { id: 'pastry-chocolate-muffin', name: 'Muffin de chocolate', category: 'pastry', unitPriceCents: 220 },
    { id: 'pastry-homemade-sponge', name: 'Bizcocho casero', category: 'pastry', unitPriceCents: 200 },
    { id: 'pastry-grandmother-cake', name: 'Tarta de la abuela', category: 'pastry', unitPriceCents: 320 },
    { id: 'food-tomato-toast', name: 'Tostada con tomate', category: 'food', unitPriceCents: 250 }
  ];

  private readonly pastryStockQuantities: Record<string, number> = {
    'pastry-croissant': 6,
    'pastry-chocolate-napolitana': 4,
    'pastry-madeleine': 5,
    'pastry-chocolate-muffin': 3,
    'pastry-homemade-sponge': 2,
    'pastry-grandmother-cake': 2
  };
  private readonly bakeryStockConfirmations: BakeryStockConfirmation[] = [];

  private readonly promotions: Promotion[] = [
    {
      id: 'promo-pastry-two-for-one',
      name: 'Bollería 2x1',
      description: 'Cada dos unidades de bollería, una gratis.',
      kind: 'twoForOne',
      productId: 'pastry-croissant'
    },
    {
      id: 'promo-napolitana-20',
      name: '−20 % napolitanas',
      description: 'Descuento en cada napolitana de chocolate.',
      kind: 'percentage',
      productId: 'pastry-chocolate-napolitana',
      discountPercent: 20
    },
    {
      id: 'promo-order-15',
      name: '−15 % en todo el pedido',
      description: 'Descuento del 15 % sobre el importe del pedido.',
      kind: 'orderPercentage',
      discountPercent: 15
    }
  ];

  private readonly rewards: Reward[] = [
    { id: 'reward-milk-coffee', name: 'Café con leche gratis', productId: 'coffee-milk', pointsCost: 50 },
    { id: 'reward-croissant', name: 'Croissant gratis', productId: 'pastry-croissant', pointsCost: 40 }
  ];

  private readonly receipts = new Map<string, OrderReceipt>();
  private readonly dashboardOrdersSubject: BehaviorSubject<ManagerOrder[]> =
    new BehaviorSubject<ManagerOrder[]>([]);
  readonly dashboardOrders$: Observable<ManagerOrder[]> = this.dashboardOrdersSubject.asObservable();
  private dashboardOrders: ManagerOrder[] = [];
  private readonly locationAccounts = new Map<string, LocationAccount>();
  private readonly locationAccountStatuses = new Map<string, LocationAccountStatus>();
  private nextCustomerNumber: number = 3;
  private nextOrderNumber: number = 1;

  constructor() {
    for (const location of this.floorLocations) {
      this.locationAccountStatuses.set(location.id, 'LIBRE');
    }
    const yesterday: Date = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    yesterday.setHours(9, 0, 0, 0);
    this.bakeryStockConfirmations.push({
      id: 'bakery-stock-example',
      confirmedAt: yesterday.toISOString(),
      waiterId: 'waiter-andres',
      waiterName: 'Andrés',
      quantities: { ...this.pastryStockQuantities }
    });
    this.dashboardOrders = this.generateHistoricalOrders();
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

  getDashboardOrders(): ManagerOrder[] {
    return this.dashboardOrders.map((order: ManagerOrder) => this.copyDashboardOrder(order));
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

  getBakeryStock(): BakeryStockItem[] {
    return this.products
      .filter((product: Product) => product.category === 'pastry')
      .map((product: Product) => ({
        productId: product.id,
        productName: product.name,
        quantity: this.pastryStockQuantities[product.id]
      }));
  }

  getBakeryStockConfirmations(): BakeryStockConfirmation[] {
    return this.bakeryStockConfirmations.map((confirmation: BakeryStockConfirmation) => ({
      ...confirmation,
      quantities: { ...confirmation.quantities }
    }));
  }

  getTodayBakeryStockConfirmation(): BakeryStockConfirmation | null {
    const today: string = this.localDateKey(new Date());
    return this.bakeryStockConfirmations.find(
      (confirmation: BakeryStockConfirmation) =>
        this.localDateKey(new Date(confirmation.confirmedAt)) === today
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

    for (const product of pastryProducts) {
      this.pastryStockQuantities[product.id] = updatedQuantities[product.id];
    }

    const confirmation: BakeryStockConfirmation = {
      id: `bakery-stock-${Date.now()}-${this.bakeryStockConfirmations.length}`,
      confirmedAt: new Date().toISOString(),
      waiterId: waiter.id,
      waiterName: waiter.name,
      quantities: updatedQuantities
    };
    this.bakeryStockConfirmations.unshift(confirmation);
    return {
      ...confirmation,
      quantities: { ...confirmation.quantities }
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

    if (!fullName || phone.length < 6) {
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
      fullName,
      phone,
      email: request.email?.trim() || null,
      keyTagCode,
      points: 0,
      favoriteProductNames: []
    };
    this.customers.push(customer);
    return of({ ...customer, favoriteProductNames: [...customer.favoriteProductNames] });
  }

  getProducts(): Observable<Product[]> {
    return of(this.products.map((product: Product) => ({ ...product })));
  }

  getProductsSnapshot(): Product[] {
    return this.products.map((product: Product) => ({ ...product }));
  }

  getPromotions(): Observable<Promotion[]> {
    return of(this.promotions.map((promotion: Promotion) => ({ ...promotion })));
  }

  getRewards(): Observable<Reward[]> {
    return of(this.rewards.map((reward: Reward) => ({ ...reward })));
  }

  quoteOrder(
    items: OrderLineInput[],
    promotionId: string | null,
    rewardId: string | null,
    customer: Customer | null
  ): OrderQuote {
    this.validateQuoteItems(items);
    const promotion: Promotion | undefined = promotionId
      ? this.promotions.find((candidate: Promotion) => candidate.id === promotionId)
      : undefined;
    if (promotionId && !promotion) {
      throw new Error('La promoción seleccionada no está disponible.');
    }

    const reward: Reward | undefined = rewardId
      ? this.rewards.find((candidate: Reward) => candidate.id === rewardId)
      : undefined;
    if (rewardId && !reward) {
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
    const orderDiscountCents: number = promotion?.kind === 'orderPercentage'
      ? Math.min(postRewardCents, Math.round(postRewardCents * promotion.discountPercent / 100))
      : 0;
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
    for (const item of request.items) {
      const product: Product | undefined = this.products.find(
        (candidate: Product) => candidate.id === item.productId
      );
      if (product?.category === 'pastry' && item.quantity > this.pastryStockQuantities[product.id]) {
        return throwError(() => new Error(`No quedan suficientes unidades de ${product.name}.`));
      }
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
        customer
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
        this.pastryStockQuantities[product.id] -= item.quantity;
      }
    }
    if (customer) {
      customer.points = quote.customerPointsAfterOrder ?? customer.points;
    }

    const receipt: OrderReceipt = {
      id: `order-${this.nextOrderNumber++}`,
      waiterId: waiter.id,
      location: { ...location },
      quote,
      totalCents: quote.totalCents,
      pointsEarned: quote.pointsEarned,
      customerPointsAfterOrder: quote.customerPointsAfterOrder,
      status: store.posAvailable ? 'sent' : 'posUnavailable'
    };
    this.receipts.set(receipt.id, receipt);
    this.addDashboardOrder(receipt, store, waiter, customer, request.items);
    if (location.kind !== 'takeaway') {
      this.addLocationAccountRound(location, waiter, customer, receipt);
    }
    return of(receipt);
  }

  retryOrder(receiptId: string): Observable<OrderReceipt> {
    const receipt: OrderReceipt | undefined = this.receipts.get(receiptId);
    if (!receipt) {
      return throwError(() => new Error('No se encuentra el pedido guardado para reintentar el envío.'));
    }
    const waiter: Waiter | undefined = this.waiters.find(
      (candidate: Waiter) => candidate.id === receipt.waiterId
    );
    const store: Store | undefined = waiter
      ? this.stores.find((candidate: Store) => candidate.id === waiter.storeId)
      : undefined;
    if (!store) {
      return throwError(() => new Error('No se encuentra el local para reintentar el envío.'));
    }
    receipt.status = store.posAvailable ? 'sent' : 'posUnavailable';
    const dashboardOrder: ManagerOrder | undefined = this.dashboardOrders.find(
      (order: ManagerOrder) => order.id === receipt.id
    );
    if (dashboardOrder) {
      dashboardOrder.status = this.managerOrderStatus(receipt.status);
      this.publishDashboardOrders();
    }
    return of({
      ...receipt,
      location: { ...receipt.location },
      quote: this.copyQuote(receipt.quote)
    });
  }

  printTicket(receiptId: string): Observable<void> {
    if (!this.receipts.has(receiptId)) {
      return throwError(() => new Error('No se encuentra el pedido para imprimir el ticket.'));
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
    if (!promotion || promotion.kind === 'orderPercentage' || promotion.productId !== product.id) {
      return 0;
    }
    if (promotion.kind === 'twoForOne') {
      return Math.min(
        remainingCents,
        Math.floor(remainingQuantity / 2) * product.unitPriceCents
      );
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
    const orders: ManagerOrder[] = [];

    for (const [storeIndex, store] of this.stores.entries()) {
      const storeWaiters: Waiter[] = this.waiters.filter(
        (waiter: Waiter) => waiter.storeId === store.id
      );
      if (storeWaiters.length === 0) {
        continue;
      }

      for (let dayOffset: number = 29; dayOffset >= 0; dayOffset--) {
        const orderDate: Date = new Date(today);
        orderDate.setDate(today.getDate() - dayOffset);
        const seed: number = Number(this.localDateKey(orderDate).replace(/-/g, '')) + storeIndex * 7919;
        const random: () => number = this.createSeededRandom(seed);
        const isWeekend: boolean = orderDate.getDay() === 0 || orderDate.getDay() === 6;
        const orderCount: number = isWeekend ? 9 : 5;

        for (let orderIndex: number = 0; orderIndex < orderCount; orderIndex++) {
          const isPeakHour: boolean = random() < 0.7;
          const peakHours: number[] = [8, 9, 10, 11, 16, 17, 18];
          const hour: number = isPeakHour
            ? peakHours[Math.floor(random() * peakHours.length)]
            : 7 + Math.floor(random() * 14);
          const minute: number = Math.floor(random() * 60);
          const createdAt: Date = new Date(orderDate);
          createdAt.setHours(hour, minute, 0, 0);
          if (dayOffset === 0 && createdAt > now) {
            continue;
          }

          const waiter: Waiter = storeWaiters[Math.floor(random() * storeWaiters.length)];
          const customer: Customer | null = random() < 0.72
            ? this.customers[Math.floor(random() * this.customers.length)]
            : null;
          const products: Product[] = [...this.products];
          const lineCount: number = 1 + Math.floor(random() * 3);
          const lines: ManagerOrderLine[] = [];
          for (let lineIndex: number = 0; lineIndex < lineCount; lineIndex++) {
            const productIndex: number = Math.floor(random() * products.length);
            const product: Product = products.splice(productIndex, 1)[0];
            lines.push({
              productId: product.id,
              quantity: 1 + Math.floor(random() * 3)
            });
          }
          const totalCents: number = lines.reduce(
            (total: number, line: ManagerOrderLine) => {
              const product: Product | undefined = this.products.find(
                (candidate: Product) => candidate.id === line.productId
              );
              return total + (product?.unitPriceCents ?? 0) * line.quantity;
            },
            0
          );
          const hasTpvError: boolean = !store.posAvailable || random() < 0.04;
          orders.push({
            id: `history-${store.id}-${this.localDateKey(orderDate)}-${orderIndex}`,
            createdAt: createdAt.toISOString(),
            storeId: store.id,
            storeName: store.name,
            waiterId: waiter.id,
            waiterName: waiter.name,
            customerId: customer?.id ?? null,
            customerName: customer?.fullName ?? null,
            totalCents,
            status: hasTpvError ? 'TPV_ERROR' : 'SENT',
            lines
          });
        }
      }
    }

    return orders.sort(
      (first: ManagerOrder, second: ManagerOrder) =>
        new Date(second.createdAt).getTime() - new Date(first.createdAt).getTime()
    );
  }

  private createSeededRandom(seed: number): () => number {
    let state: number = seed;
    return (): number => {
      state = (state * 1664525 + 1013904223) % 4294967296;
      return state / 4294967296;
    };
  }

  private addDashboardOrder(
    receipt: OrderReceipt,
    store: Store,
    waiter: Waiter,
    customer: Customer | null,
    lines: OrderLineInput[]
  ): void {
    this.dashboardOrders.push({
      id: receipt.id,
      createdAt: new Date().toISOString(),
      storeId: store.id,
      storeName: store.name,
      waiterId: waiter.id,
      waiterName: waiter.name,
      customerId: customer?.id ?? null,
      customerName: customer?.fullName ?? null,
      totalCents: receipt.totalCents,
      status: this.managerOrderStatus(receipt.status),
      lines: lines.map((line: OrderLineInput) => ({ ...line }))
    });
    this.publishDashboardOrders();
  }

  private managerOrderStatus(status: OrderReceipt['status']): ManagerOrderStatus {
    return status === 'posUnavailable' ? 'TPV_ERROR' : 'SENT';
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

  private copyCustomer(customer: Customer | null): Customer | null {
    return customer ? { ...customer, favoriteProductNames: [...customer.favoriteProductNames] } : null;
  }
}
