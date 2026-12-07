/** Define los datos de lectura compartidos por el panel del gerente. */
export interface ManagerOrderLine {
  productId: string;
  quantity: number;
}

export type ManagerOrderStatus = 'SENT' | 'TPV_ERROR';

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

export interface DashboardAlert {
  id: string;
  type: 'TPV_ERROR' | 'LOW_SALES';
  title: string;
  description: string;
  storeId: string | null;
  createdAt: string | null;
}

export interface DashboardSnapshot {
  metrics: DashboardMetric[];
  orders: ManagerOrder[];
  alerts: DashboardAlert[];
}
