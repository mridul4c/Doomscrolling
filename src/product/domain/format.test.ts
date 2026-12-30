import {
  formatHoursShort,
  formatMinutes,
  formatMinutesCompact,
  formatSpan,
  goalDateLabel,
} from './format';

describe('formatMinutes', () => {
  it.each([
    [0, '0 min'],
    [45, '45 min'],
    [60, '1 h'],
    [80, '1 h 20 min'],
    [120, '2 h'],
    [-5, '0 min'],
    [59.6, '1 h'],
  ])('%s → %s', (input, expected) => expect(formatMinutes(input)).toBe(expected));
});

describe('formatMinutesCompact', () => {
  it.each([
    [0, '0m'],
    [45, '45m'],
    [60, '1h'],
    [168, '2h 48m'],
    [120, '2h'],
  ])('%s → %s', (input, expected) => expect(formatMinutesCompact(input)).toBe(expected));
});

describe('formatHoursShort', () => {
  it('uses one decimal at most, and never goes negative', () => {
    expect(formatHoursShort(3.6)).toBe('3.6 h');
    expect(formatHoursShort(4)).toBe('4 h');
    expect(formatHoursShort(-1)).toBe('0 h');
  });
});

describe('formatSpan', () => {
  it('uses years, and days when it is under one', () => {
    expect(formatSpan(12.625)).toMatchObject({ value: '12.6', unit: 'years' });
    expect(formatSpan(1)).toMatchObject({ value: '1', unit: 'year' });
    expect(formatSpan(0.42)).toMatchObject({ value: '153', unit: 'days' });
    expect(formatSpan(1 / 365)).toMatchObject({ value: '1', unit: 'day' });
    expect(formatSpan(0)).toMatchObject({ value: '0', unit: 'days' });
  });
});

describe('goalDateLabel', () => {
  it('is day 30 of a plan that starts today', () => {
    expect(goalDateLabel(new Date(2026, 11, 29, 23, 50))).toMatch(/27/); // 27 January
  });
});
