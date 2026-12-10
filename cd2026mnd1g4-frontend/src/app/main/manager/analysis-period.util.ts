export type AnalysisPeriod = 'today' | 'week' | 'month';

export interface ComparablePeriodRange {
  from: Date;
  to: Date;
}

interface MadridDate {
  year: number;
  month: number;
  day: number;
}

export function previousComparableRange(
  from: Date,
  currentEnd: Date,
  period: AnalysisPeriod
): ComparablePeriodRange {
  if (from >= currentEnd) {
    throw new Error('El periodo actual debe tener una fecha de inicio anterior a la fecha final.');
  }

  const currentStart: MadridDate = madridDate(from);
  const currentEndDate: MadridDate = madridDate(currentEnd);
  const currentDayStart: Date = madridMidnight(currentEndDate);
  const timeIntoDay: number = currentEnd.getTime() - currentDayStart.getTime();

  if (period === 'month') {
    const previousMonth: Date = new Date(Date.UTC(
      currentStart.year, currentStart.month - 2, 1
    ));
    const previousYear: number = previousMonth.getUTCFullYear();
    const previousMonthNumber: number = previousMonth.getUTCMonth() + 1;
    const previousStart: MadridDate = {
      year: previousYear,
      month: previousMonthNumber,
      day: 1
    };
    const previousEnd: MadridDate = {
      year: previousYear,
      month: previousMonthNumber,
      day: Math.min(currentEndDate.day, daysInMonth(previousYear, previousMonthNumber))
    };
    return {
      from: madridMidnight(previousStart),
      to: new Date(madridMidnight(previousEnd).getTime() + timeIntoDay)
    };
  }

  const daysBack: number = period === 'week' ? 7 : 1;
  const previousStart: MadridDate = shiftDate(currentStart, -daysBack);
  const previousEnd: MadridDate = shiftDate(currentEndDate, -daysBack);
  return {
    from: madridMidnight(previousStart),
    to: new Date(madridMidnight(previousEnd).getTime() + timeIntoDay)
  };
}

function madridDate(date: Date): MadridDate {
  const parts: Intl.DateTimeFormatPart[] = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Madrid',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(date);
  return {
    year: Number(parts.find((part) => part.type === 'year')?.value),
    month: Number(parts.find((part) => part.type === 'month')?.value),
    day: Number(parts.find((part) => part.type === 'day')?.value)
  };
}

function madridMidnight(date: MadridDate): Date {
  const targetUtc: number = Date.UTC(date.year, date.month - 1, date.day);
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
    const representedUtc: number = Date.UTC(
      Number(parts.find((part) => part.type === 'year')?.value),
      Number(parts.find((part) => part.type === 'month')?.value) - 1,
      Number(parts.find((part) => part.type === 'day')?.value),
      Number(parts.find((part) => part.type === 'hour')?.value),
      Number(parts.find((part) => part.type === 'minute')?.value)
    );
    const difference: number = representedUtc - targetUtc;
    if (difference === 0) {
      break;
    }
    timestamp -= difference;
  }
  return new Date(timestamp);
}

function shiftDate(date: MadridDate, days: number): MadridDate {
  const shifted: Date = new Date(Date.UTC(date.year, date.month - 1, date.day + days));
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate()
  };
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}
