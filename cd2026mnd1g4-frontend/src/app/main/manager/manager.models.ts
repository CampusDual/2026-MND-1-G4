/** Define los datos de lectura compartidos por el panel del gerente. */
export interface ManagerOrderLine {
  productId: string;
  quantity: number;
}

export type ManagerOrderStatus = 'SENT';

export interface ManagerOrder {
  id: string;
  createdAt: string;
  storeId: string;
  storeName: string;
  waiterId: string;
  waiterName: string;
  customerId: string | null;
  customerName: string | null;
  totalCents: number;
  status: ManagerOrderStatus;
  lines: ManagerOrderLine[];
  promotionId: string | null;
}

export type DashboardMetricKey = 'sales' | 'orders' | 'averageTicket' | 'loyalty';

export interface VenueMetricValue {
  storeId: string;
  storeName: string;
  value: number;
}

export interface DashboardMetric {
  key: DashboardMetricKey;
  label: string;
  value: number;
  previousValue: number;
  changePercent: number;
  byVenue: VenueMetricValue[];
}

export interface ForecastVenue {
  storeId: string;
  storeName: string;
  currentSalesCents: number;
  typicalSalesAtThisTimeCents: number;
  projectedSalesCents: number;
  targetSalesCents: number;
  changePercent: number;
  hourlySales: ForecastSalesPoint[];
}

export interface ForecastSalesPoint {
  hour: number;
  startAt: Date;
  currentSalesCents: number;
  typicalSalesCents: number;
}

export interface DashboardForecast {
  currentSalesCents: number;
  projectedSalesCents: number;
  targetSalesCents: number;
  changePercent: number;
  progressPercent: number;
  projectedProgressPercent: number;
  hourlySales: ForecastSalesPoint[];
  byVenue: ForecastVenue[];
}

export interface BakeryForecastItem {
  productId: string;
  productName: string;
  openingQuantity: number;
  soldQuantity: number;
  remainingQuantity: number;
  projectedLeftover: number;
}

export interface BakeryVenueForecast {
  storeId: string;
  storeName: string;
  items: BakeryForecastItem[];
}

export interface CustomerSummary {
  identifiedToday: number;
  newToday: number;
  vipAtRisk: number;
  byVenue: {
    storeId: string;
    storeName: string;
    identifiedToday: number;
    newToday: number;
    vipAtRisk: number;
  }[];
}

export interface DashboardSnapshot {
  metrics: DashboardMetric[];
  todayOrders: ManagerOrder[];
  forecast: DashboardForecast;
  bakery: BakeryVenueForecast[];
  customers: CustomerSummary;
}

export type InsightSeverity = 'problem' | 'opportunity' | 'good';

export interface DashboardInsight {
  id: string;
  severity: InsightSeverity;
  message: string;
  detail: string;
  actionLabel: string;
  route: string;
  storeId: string | null;
  queryParams?: Record<string, string>;
}
