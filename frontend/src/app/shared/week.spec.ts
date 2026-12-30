import { buildWeek, parseDateKey, startOfWeek, toDateKey, weekLabel, weekMove } from './week';

describe('week', () => {
  it('starts on Monday, also for a Sunday and across a year', () => {
    expect(toDateKey(startOfWeek(new Date(2027, 0, 3, 23, 59)))).toBe('2026-12-28');
    expect(toDateKey(startOfWeek(new Date(2026, 11, 28)))).toBe('2026-12-28');
  });

  it('marks today and the days before it', () => {
    const days = buildWeek(new Date(2026, 11, 28), new Date(2026, 11, 30, 12));
    expect(days.map(day => day.shortName)).toEqual(['จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส', 'อา']);
    expect(days.filter(day => day.isPast).map(day => day.key)).toEqual(['2026-12-28', '2026-12-29']);
    expect(days.find(day => day.isToday)?.key).toBe('2026-12-30');
  });

  it('labels the week in the Buddhist year', () => {
    expect(weekLabel(new Date(2026, 11, 28))).toBe('28 ธ.ค. – 3 ม.ค. 2570');
  });

  it('knows which way the calendar goes, also across a year', () => {
    const shown = buildWeek(new Date(2026, 11, 28));
    expect(weekMove(shown, new Date(2027, 0, 4))).toBe('later');
    expect(weekMove(shown, new Date(2026, 11, 21))).toBe('earlier');
    expect(weekMove(shown, new Date(2026, 11, 28))).toBe('');
    expect(weekMove([], new Date(2026, 11, 28))).toBe('');
  });

  it('refuses keys that are not real dates', () => {
    expect(parseDateKey('2027-02-30')).toBeNull();
    expect(parseDateKey('tomorrow')).toBeNull();
    expect(parseDateKey(null)).toBeNull();
    expect(parseDateKey('2027-02-28')).toEqual(new Date(2027, 1, 28));
  });
});
