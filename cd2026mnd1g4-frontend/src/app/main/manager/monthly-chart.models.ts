export type MonthlyChartUnit = 'currency' | 'count' | 'percent';

export interface MonthlyChartBar {
  label: string;
  value: number;
  color: string;
}

export interface MonthlyChartPoint {
  monthKey: string;
  label: string;
  isCurrentMonth: boolean;
  bars: MonthlyChartBar[];
  lineValue: number;
}

export interface MonthlyChartData {
  title: string;
  barLabel: string;
  barUnit: MonthlyChartUnit;
  lineLabel: string;
  lineUnit: MonthlyChartUnit;
  points: MonthlyChartPoint[];
}
