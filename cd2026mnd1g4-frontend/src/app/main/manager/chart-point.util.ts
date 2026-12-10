export interface TimedChartPoint {
  startAt: Date;
}

/** Filtra puntos futuros y periodos sin valor representado en el gráfico. */
export function visibleChartPoints<T extends TimedChartPoint>(
  points: readonly T[],
  now: Date,
  hasData: (point: T) => boolean
): T[] {
  return points.filter((point: T) =>
    point.startAt instanceof Date
    && !Number.isNaN(point.startAt.getTime())
    && point.startAt <= now
    && hasData(point)
  );
}

export function madridDayStart(dateKey: string): Date {
  const match: RegExpMatchArray | null = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) {
    throw new Error(`La fecha del punto del gráfico no es válida: ${dateKey}`);
  }
  const targetUtc: number = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  let timestamp: number = targetUtc;
  for (let attempt: number = 0; attempt < 3; attempt += 1) {
    const parts: Intl.DateTimeFormatPart[] = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Madrid',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23'
    }).formatToParts(new Date(timestamp));
    const partValue = (type: Intl.DateTimeFormatPartTypes): number =>
      Number(parts.find((part: Intl.DateTimeFormatPart) => part.type === type)?.value);
    const representedUtc: number = Date.UTC(
      partValue('year'),
      partValue('month') - 1,
      partValue('day'),
      partValue('hour'),
      partValue('minute')
    );
    const difference: number = representedUtc - targetUtc;
    if (difference === 0) {
      break;
    }
    timestamp -= difference;
  }
  return new Date(timestamp);
}
