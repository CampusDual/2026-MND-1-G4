/** Contratos de semillas con nombres de campo alineados con las tablas SQL. */
export interface DemoVenue {
  id: string;
  distributor_id: string;
  name: string;
  active: boolean;
  pos_available: boolean;
}

export interface DemoWaiter {
  id: string;
  distributor_id: string;
  store_id: string;
  name: string;
  active: boolean;
  identification_rate: number;
}

export type CustomerSegment = 'VIP' | 'FREQUENT' | 'OCCASIONAL' | 'AT_RISK' | 'NEW';

export interface DemoCustomer {
  id: string;
  distributor_id: string;
  first_name: string;
  last_name: string;
  phone: string;
  email: string | null;
  consent_rgpd: boolean;
  nfc_tag: string | null;
  points_balance: number;
  segment: CustomerSegment;
  created_day_offset: number;
  favorite_product_ids: string[];
  store_ids: string[];
}

export type DemoProductCategory = 'coffee' | 'drink' | 'pastry' | 'food' | 'dessert';

export interface DemoProduct {
  id: string;
  distributor_id: string;
  name: string;
  category: DemoProductCategory;
  sale_price_cents: number;
  cost_cents: number;
  is_perishable: boolean;
  supplier_id: string;
}

export interface DemoPromotion {
  id: string;
  distributor_id: string;
  name: string;
  description: string;
  kind: 'twoForOne' | 'percentage' | 'orderPercentage';
  product_id: string | null;
  discount_percent: number | null;
  active: boolean;
}

export interface DemoReward {
  id: string;
  distributor_id: string;
  name: string;
  product_id: string;
  points_cost: number;
  active: boolean;
}

export interface DemoCustomerOrder {
  id: string;
  day_offset: number;
  time: string;
  store_id: string;
  waiter_id: string;
  customer_id: string | null;
  channel: 'table' | 'bar' | 'takeaway';
  total_cents: number;
  status: 'SENT' | 'TPV_ERROR';
  promotion_id: string | null;
}

export interface DemoOrderLine {
  order_id: string;
  product_id: string;
  quantity: number;
  unit_price_cents: number;
  line_total_cents: number;
}

export interface DemoPointsMovement {
  id: string;
  customer_id: string;
  order_id: string | null;
  movement_type: 'EARN' | 'REDEEM';
  points: number;
  day_offset: number;
  time: string;
}

export interface DemoShowcaseStock {
  day_offset: number;
  store_id: string;
  product_id: string;
  stock_initial: number;
  sold: number;
  leftover: number;
  confirmed_by_waiter_id: string;
}

export interface DemoSupplier {
  id: string;
  distributor_id: string;
  name: string;
  supply_type: 'bakery' | 'dairy' | 'equipment';
  delivery_schedule: string;
  product_ids: string[];
  active: boolean;
}

export type SupplierOrderStatus = 'Recibido' | 'Enviado' | 'Incidencia';

export interface DemoSupplierOrderLine {
  product_id: string;
  quantity: number;
  unit_cost_cents: number;
}

export interface DemoSupplierOrder {
  id: string;
  supplier_id: string;
  store_id: string;
  ordered_day_offset: number;
  expected_day_offset: number;
  status: SupplierOrderStatus;
  lines: DemoSupplierOrderLine[];
}
