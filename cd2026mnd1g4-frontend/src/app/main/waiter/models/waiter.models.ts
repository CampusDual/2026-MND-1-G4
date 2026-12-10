/** Define los contratos tipados del flujo de atención del camarero. */
export interface Waiter {
  id: string;
  name: string;
  storeId: string;
  venueId: string;
  active: boolean;
}

export interface DistributorBrand {
  name: string;
  slogan: string;
  storeNames: Record<string, string>;
  colors: {
    brand: string;
    brandDark: string;
    accent: string;
    secondary: string;
    background: string;
    surface: string;
    text: string;
    muted: string;
    warning: string;
    error: string;
  };
}

export interface FloorLocation {
  id: string;
  label: string;
  kind: 'table' | 'bar';
  x: number;
  y: number;
  shape: 'round' | 'square' | 'stool';
  seats: number;
}

export interface TakeawayLocation {
  id: string;
  label: string;
  kind: 'takeaway';
}

export type WaiterLocation = FloorLocation | TakeawayLocation;

export interface Store {
  id: string;
  name: string;
  active: boolean;
  distributorId: string;
}

export interface Venue {
  id: string;
  distributorId: string;
  name: string;
  active: boolean;
}

export interface Customer {
  id: string;
  name: string;
  fullName: string;
  phone: string;
  email: string | null;
  nfcTag: string | null;
  keyTagCode: string | null;
  points: number;
  favoriteProductNames: string[];
  createdAt: string;
  registeredVenueId: string;
}

export type PointsMovementType = 'EARN' | 'REDEEM';

export interface PointsMovement {
  id: string;
  customerId: string;
  orderId: string | null;
  movementType: PointsMovementType;
  points: number;
  createdAt: string;
  sourceVenueId?: string;
}

export interface CustomerRegistration {
  fullName: string;
  phone: string;
  email: string | null;
  keyTagCode: string | null;
  registeredVenueId: string;
}

export type ProductCategory = 'coffee' | 'drink' | 'pastry' | 'food' | 'dessert';

export interface Product {
  id: string;
  name: string;
  category: ProductCategory;
  price: number;
  active: boolean;
  unitPriceCents: number;
  costCents: number;
  costPrice: number;
  unitWeightGrams: number;
  supplierId: string;
  perishable: boolean;
}

export interface Supplier {
  id: string;
  name: string;
}

export type CustomerOrderStatus = 'SENT_TO_TPV';

export interface CustomerOrder {
  id: string;
  venueId: string;
  waiterId: string;
  customerId?: string;
  location: string;
  promotionId?: string;
  rewardId?: string;
  subtotal: number;
  discount: number;
  total: number;
  pointsEarned: number;
  status: CustomerOrderStatus;
  createdAt: string;
}

export interface OrderLine {
  id: string;
  orderId: string;
  productId: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface BakeryStockItem {
  productId: string;
  productName: string;
  quantity: number;
}

export interface BakeryStockSnapshotItem extends BakeryStockItem {
  openingQuantity: number;
  soldQuantity: number;
}

export interface BakeryStockConfirmation {
  id: string;
  confirmedAt: string;
  venueId: string;
  waiterId: string;
  waiterName: string;
  quantities: Record<string, number>;
  receivedQuantities: Record<string, number>;
  unitCostsCents: Record<string, number>;
  isHistorical?: boolean;
  isReplenishment?: boolean;
}

export type PromotionKind = 'twoForOne' | 'percentage' | 'orderPercentage' | 'freeProduct';
export type PromotionTarget = 'product' | 'category' | 'order';
export type PromotionOrigin = 'manual' | 'template' | 'automatic';

export interface Promotion {
  id: string;
  name: string;
  description: string;
  kind: PromotionKind;
  target: PromotionTarget;
  productId: string | null;
  category: ProductCategory | null;
  discountPercent: number | null;
  storeIds: string[];
  startDate: string | null;
  endDate: string | null;
  startTime: string | null;
  endTime: string | null;
  origin: PromotionOrigin;
  active: boolean;
}

export interface Reward {
  id: string;
  name: string;
  productId: string;
  pointsCost: number;
  active: boolean;
}

export interface OrderLineInput {
  productId: string;
  quantity: number;
}

export interface OrderDiscountLine {
  name: string;
  amountCents: number;
  kind: 'promotion' | 'reward';
  pointsCost: number | null;
}

export interface OrderQuoteLine {
  productId: string;
  productName: string;
  quantity: number;
  unitPriceCents: number;
  subtotalCents: number;
  discounts: OrderDiscountLine[];
  totalCents: number;
}

export interface OrderQuote {
  lines: OrderQuoteLine[];
  subtotalCents: number;
  orderDiscountCents: number;
  orderDiscountName: string | null;
  promotionDiscountCents: number;
  rewardDiscountCents: number;
  totalDiscountCents: number;
  totalCents: number;
  pointsEarned: number;
  customerPointsAfterOrder: number | null;
}

export interface OrderSubmission {
  waiterId: string;
  location: WaiterLocation;
  customerId: string | null;
  items: OrderLineInput[];
  promotionId: string | null;
  rewardId: string | null;
}

export interface OrderReceipt {
  id: string;
  waiterId: string;
  location: WaiterLocation;
  quote: OrderQuote;
  totalCents: number;
  pointsEarned: number;
  customerPointsAfterOrder: number | null;
  status: 'SENT_TO_TPV';
}

export type LocationAccountStatus = 'LIBRE' | 'OCUPADA' | 'PENDIENTE_PAGO';

export interface LocationAccountRound {
  receipt: OrderReceipt;
  createdAt: string;
}

export interface LocationAccount {
  location: FloorLocation;
  status: Exclude<LocationAccountStatus, 'LIBRE'>;
  customer: Customer | null;
  waiter: Waiter;
  openedAt: string;
  rounds: LocationAccountRound[];
  totalCents: number;
}

export interface LocationAccountSummary {
  status: LocationAccountStatus;
  totalCents: number;
}
