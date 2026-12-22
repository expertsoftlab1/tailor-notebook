import { DailyScheduleEntry, LanguageCode } from '../types';

export interface AllocationSegment {
  date: string;
  assignedCount: number;
  existingCount: number;
  totalAfter: number;
  dailyLimit: number;
}

export interface ScheduleSummary {
  bookedUntilDate: string | null;
  nextOpenDate: string;
  nextOpenFreeSlots: number;
  pendingSuitsCount: number;
  completedSuitsCount: number;
}

const URDU_DAYS = [
  'اتوار',
  'سوموار',
  'منگل',
  'بدھ',
  'جمعرات',
  'جمعہ',
  'ہفتہ',
] as const;

const EN_DAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

export function getTodayDateStr(): string {
  const now = new Date();
  return formatDateStr(now);
}

export function formatDateStr(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseDateStr(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map((n) => parseInt(n, 10));
  if (!y || !m || !d) return new Date();
  return new Date(y, m - 1, d, 12, 0, 0, 0);
}

export function isValidDateStr(val: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(val)) return false;
  const parsed = parseDateStr(val);
  return formatDateStr(parsed) === val;
}

export function addDays(dateStr: string, days: number): string {
  const d = parseDateStr(dateStr);
  d.setDate(d.getDate() + days);
  return formatDateStr(d);
}

export function isFridayDate(dateStr: string): boolean {
  return parseDateStr(dateStr).getDay() === 5;
}

export function getDayName(dateStr: string, lang: LanguageCode): string {
  const idx = parseDateStr(dateStr).getDay();
  return lang === 'ur' ? URDU_DAYS[idx] : EN_DAYS[idx];
}

export function formatDDMMYYYY(input?: string | Date | null): string {
  if (!input) return '';
  if (input instanceof Date) {
    if (Number.isNaN(input.getTime())) return '';
    const d = String(input.getDate()).padStart(2, '0');
    const m = String(input.getMonth() + 1).padStart(2, '0');
    const y = input.getFullYear();
    return `${d}/${m}/${y}`;
  }
  const trimmed = String(input).trim();
  if (!trimmed) return '';
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
  if (isoMatch) {
    return `${isoMatch[3]}/${isoMatch[2]}/${isoMatch[1]}`;
  }
  const dmySlash = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(trimmed);
  if (dmySlash) {
    return `${dmySlash[1].padStart(2, '0')}/${dmySlash[2].padStart(2, '0')}/${dmySlash[3]}`;
  }
  const dmyDash = /^(\d{1,2})-(\d{1,2})-(\d{4})$/.exec(trimmed);
  if (dmyDash) {
    return `${dmyDash[1].padStart(2, '0')}/${dmyDash[2].padStart(2, '0')}/${dmyDash[3]}`;
  }
  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    const d = String(parsed.getDate()).padStart(2, '0');
    const m = String(parsed.getMonth() + 1).padStart(2, '0');
    const y = parsed.getFullYear();
    return `${d}/${m}/${y}`;
  }
  return trimmed;
}

export function formatDateTimeDDMMYYYY(isoStr?: string | null): string {
  if (!isoStr) return '';
  const parsed = new Date(isoStr);
  if (Number.isNaN(parsed.getTime())) return formatDDMMYYYY(isoStr);
  const datePart = formatDDMMYYYY(parsed);
  const timePart = parsed.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
  return `${datePart}, ${timePart}`;
}

export function formatDisplayDate(dateStr: string, _lang?: LanguageCode): string {
  return formatDDMMYYYY(dateStr);
}

export function formatShortDate(dateStr: string, _lang?: LanguageCode): string {
  return formatDDMMYYYY(dateStr);
}

export function getDateLoadMap(entries: DailyScheduleEntry[]): Record<string, number> {
  const map: Record<string, number> = {};
  for (const entry of entries) {
    if (!entry.date) continue;
    map[entry.date] = (map[entry.date] || 0) + Math.max(0, entry.suitCount || 0);
  }
  return map;
}

export function planSuitAllocations(params: {
  entries: DailyScheduleEntry[];
  suitCount: number;
  dailyLimit: number;
  startDate?: string;
}): AllocationSegment[] {
  const limit = Math.max(1, Math.min(50, Math.floor(params.dailyLimit || 4)));
  let remaining = Math.max(1, Math.min(100, Math.floor(params.suitCount || 1)));
  const start =
    params.startDate && isValidDateStr(params.startDate)
      ? params.startDate
      : getTodayDateStr();

  const loadMap = getDateLoadMap(params.entries);
  const segments: AllocationSegment[] = [];
  let cursor = start;

  for (let step = 0; step < 365 && remaining > 0; step++) {
    if (!isFridayDate(cursor)) {
      const existing = loadMap[cursor] || 0;
      const free = Math.max(0, limit - existing);
      if (free > 0) {
        const assigned = Math.min(remaining, free);
        segments.push({
          date: cursor,
          assignedCount: assigned,
          existingCount: existing,
          totalAfter: existing + assigned,
          dailyLimit: limit,
        });
        remaining -= assigned;
      }
    }
    cursor = addDays(cursor, 1);
  }

  return segments;
}

export function getScheduleSummary(
  entries: DailyScheduleEntry[],
  dailyLimit: number,
  todayStr: string = getTodayDateStr(),
): ScheduleSummary {
  const limit = Math.max(1, Math.min(50, Math.floor(dailyLimit || 4)));
  const loadMap = getDateLoadMap(entries);

  let bookedUntilDate: string | null = null;
  let pendingSuitsCount = 0;
  let completedSuitsCount = 0;

  for (const entry of entries) {
    if (entry.completed) {
      completedSuitsCount += entry.suitCount || 0;
    } else {
      pendingSuitsCount += entry.suitCount || 0;
      if (!bookedUntilDate || entry.date > bookedUntilDate) {
        bookedUntilDate = entry.date;
      }
    }
  }

  let nextOpenDate = todayStr;
  let nextOpenFreeSlots = limit;
  let cursor = todayStr;

  for (let i = 0; i < 365; i++) {
    if (!isFridayDate(cursor)) {
      const used = loadMap[cursor] || 0;
      const free = Math.max(0, limit - used);
      if (free > 0) {
        nextOpenDate = cursor;
        nextOpenFreeSlots = free;
        break;
      }
    }
    cursor = addDays(cursor, 1);
  }

  return {
    bookedUntilDate,
    nextOpenDate,
    nextOpenFreeSlots,
    pendingSuitsCount,
    completedSuitsCount,
  };
}

export function buildTimelineDates(
  entries: DailyScheduleEntry[],
  showPast: boolean,
  todayStr: string = getTodayDateStr(),
): string[] {
  let start = todayStr;
  let maxDate = addDays(todayStr, 14);

  for (const entry of entries) {
    if (!isValidDateStr(entry.date)) continue;
    if (entry.date > maxDate) {
      maxDate = entry.date;
    }
    if (showPast) {
      if (entry.date < start) start = entry.date;
    } else if (!entry.completed && entry.date < start) {
      start = entry.date;
    }
  }

  if (showPast) {
    const defaultPast = addDays(todayStr, -7);
    if (defaultPast < start) start = defaultPast;
  }

  // Always show a few open days past the last booked entry
  const endTarget = addDays(maxDate, 3);
  const dates: string[] = [];
  let cursor = start;

  for (let i = 0; i < 120; i++) {
    dates.push(cursor);
    if (cursor >= endTarget) break;
    cursor = addDays(cursor, 1);
  }

  return dates;
}
