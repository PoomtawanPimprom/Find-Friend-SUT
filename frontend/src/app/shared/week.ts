import { formatDate } from '@angular/common';

export interface WeekDay {
  /** Local date as "2027-01-15". */
  key: string;
  date: Date;
  name: string;
  shortName: string;
  color: string;
  /** Example: "15 ม.ค." */
  dateLabel: string;
  isToday: boolean;
  isPast: boolean;
}

// Monday first, in the colours Thai people associate with each day
const DAYS = [
  { name: 'จันทร์', shortName: 'จ', color: '#FFD43B' },
  { name: 'อังคาร', shortName: 'อ', color: '#F7A1C4' },
  { name: 'พุธ', shortName: 'พ', color: '#6CC788' },
  { name: 'พฤหัส', shortName: 'พฤ', color: '#FF9A4D' },
  { name: 'ศุกร์', shortName: 'ศ', color: '#6DB8F2' },
  { name: 'เสาร์', shortName: 'ส', color: '#B79AE8' },
  { name: 'อาทิตย์', shortName: 'อา', color: '#F4807C' },
];
const SHORT_MONTHS = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
const BUDDHIST_YEAR_OFFSET = 543;

export function toDateKey(date: Date): string {
  return formatDate(date, 'yyyy-MM-dd', 'en-US');
}

export function toTimeLabel(date: Date): string {
  return formatDate(date, 'HH:mm', 'en-US');
}

/** Local midnight of a "2027-01-15" key, or null when it is not a real date. */
export function parseDateKey(key: string | null | undefined): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key ?? '');
  if (!match) return null;
  const date = new Date(+match[1], +match[2] - 1, +match[3]);
  return toDateKey(date) === key ? date : null;
}

/** Midnight, the given number of days later. */
export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

/** Midnight of the Monday of the week that contains the date. */
export function startOfWeek(date: Date): Date {
  return addDays(date, -((date.getDay() + 6) % 7));
}

export function describeDay(date: Date, now = new Date()): WeekDay {
  const key = toDateKey(date);
  const today = toDateKey(now);
  return {
    ...DAYS[(date.getDay() + 6) % 7],
    key,
    date: addDays(date, 0),
    dateLabel: toDateLabel(date),
    isToday: key === today,
    isPast: key < today
  };
}

/** Seven days, starting with the given one. */
export function buildWeek(firstDay: Date, now = new Date()): WeekDay[] {
  return DAYS.map((_, index) => describeDay(addDays(firstDay, index), now));
}

export function toBuddhistYear(date: Date): number {
  return date.getFullYear() + BUDDHIST_YEAR_OFFSET;
}

export type WeekMove = 'later' | 'earlier' | '';

/** Which way the calendar goes from the days on screen to the week of `monday`. Empty when it stays. */
export function weekMove(shown: WeekDay[], monday: Date): WeekMove {
  const from = shown[0]?.key;
  const to = toDateKey(monday);
  return !from || from === to ? '' : from < to ? 'later' : 'earlier';
}

/** Example: "11 ม.ค. – 17 ม.ค. 2570" */
export function weekLabel(monday: Date): string {
  const sunday = addDays(monday, 6);
  return `${toDateLabel(monday)} – ${toDateLabel(sunday)} ${toBuddhistYear(sunday)}`;
}

function toDateLabel(date: Date): string {
  return `${date.getDate()} ${SHORT_MONTHS[date.getMonth()]}`;
}
