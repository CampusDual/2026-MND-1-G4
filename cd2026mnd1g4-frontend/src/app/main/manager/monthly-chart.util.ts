import {
  MonthlyChartData,
  MonthlyChartPoint,
  MonthlyChartUnit
} from './monthly-chart.models';

export interface MonthBucket {
  key: string;
  startAt: Date;
  label: string;
  isCurrentMonth: boolean;
}

export function lastSixMonthBuckets(now: Date): MonthBucket[] {
  const currentKey: string = monthKey(now);
  return Array.from({ length: 6 }, (_: unknown, index: number) => {
    const startAt: Date = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1);
    const key: string = monthKey(startAt);
    const labelFormat: Intl.DateTimeFormatOptions = key.slice(0, 4) === currentKey.slice(0, 4)
      ? { month: 'short' }
      : { month: 'short', year: '2-digit' };
    const label: string = new Intl.DateTimeFormat('es-ES', labelFormat)
      .format(startAt)
      .replace('.', '');
    return {
      key,
      startAt,
      label,
      isCurrentMonth: key === currentKey
    };
  });
}

export function monthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function buildMonthlyChart(
  title: string,
  barLabel: string,
  barUnit: 'currency' | 'count',
  lineLabel: string,
  lineUnit: 'currency' | 'percent',
  buckets: MonthBucket[],
  values: Map<string, { bars: number[]; lineValue: number }>,
  barNames: string[],
  barColors: string[]
): MonthlyChartData {
  if (barNames.length !== barColors.length) {
    throw new Error('Cada serie de barras debe tener un color asignado.');
  }
  return {
    title,
    barLabel,
    barUnit,
    lineLabel,
    lineUnit,
    points: buckets.map((bucket: MonthBucket) => {
      const current = values.get(bucket.key) ?? {
        bars: barNames.map(() => 0),
        lineValue: 0
      };
      return {
        monthKey: bucket.key,
        label: bucket.label,
        isCurrentMonth: bucket.isCurrentMonth,
        bars: barNames.map((name: string, index: number) => ({
          label: name,
          value: current.bars[index] ?? 0,
          color: barColors[index]
        })),
        lineValue: current.lineValue
      };
    })
  };
}
