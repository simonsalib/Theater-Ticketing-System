import { describe, expect, it } from 'vitest';
import type { Event } from '@/types/event';
import { groupByYear, isLink, yearOf } from './home-utils';

describe('isLink', () => {
  it('spots a pasted map link', () => {
    expect(isLink('https://share.google/nfqVl8NauEh6R9nyU')).toBe(true);
    expect(isLink('  http://maps.example/abc')).toBe(true);
    expect(isLink('www.example.com/venue')).toBe(true);
  });

  it('leaves a normal venue name alone', () => {
    expect(isLink('مسرح كنيسة الملاك بطوسون')).toBe(false);
    expect(isLink('Main stage')).toBe(false);
    expect(isLink('Hall near https://example.com')).toBe(false);
  });
});

describe('groupByYear', () => {
  const play = (title: string, date?: string) => ({ _id: title, title, date }) as unknown as Event;

  it('puts the newest year first and the plays of a year in the order they were staged', () => {
    const groups = groupByYear([
      play('late-2024', '2024-10-31T12:00:00.000Z'),
      play('2026-b', '2026-10-23T12:00:00.000Z'),
      play('early-2024', '2024-04-18T12:00:00.000Z'),
      play('2026-a', '2026-10-22T12:00:00.000Z'),
      play('2022', '2022-11-04T12:00:00.000Z'),
    ]);

    expect(groups.map((group) => group.year)).toEqual([2026, 2024, 2022]);
    expect(groups[0].plays.map((p) => p.title)).toEqual(['2026-a', '2026-b']);
    expect(groups[1].plays.map((p) => p.title)).toEqual(['early-2024', 'late-2024']);
  });

  it('leaves out plays without a valid date and reads the year in Cairo', () => {
    const groups = groupByYear([
      play('no date'),
      play('bad date', 'not a date'),
      // 22:30 UTC on New Year's Eve is already January in Cairo
      play('new year', '2025-12-31T22:30:00.000Z'),
    ]);

    expect(groups).toHaveLength(1);
    expect(groups[0].year).toBe(2026);
    expect(yearOf(play('x', '2025-06-01T12:00:00.000Z'))).toBe(2025);
    expect(yearOf(play('y'))).toBeNull();
  });
});
