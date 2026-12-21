import type { Event } from '@/types/event';

const DAY_MS = 24 * 60 * 60 * 1000;
const TIME_ZONE = 'Africa/Cairo';
const priceFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });

export const eventKey = (event: Event): string => event._id || event.id || '';

export const isSoldOut = (event: Event): boolean => (event.remainingTickets ?? 0) === 0;

/** Organizers sometimes paste a map link as the location. A raw link is unreadable on a card, so callers show a label instead. */
export const isLink = (text: string): boolean => /^\s*(https?:\/\/|www\.)/i.test(text);

const timestamp = (event: Event): number => {
  const value = event.date ? Date.parse(event.date) : NaN;
  return Number.isFinite(value) ? value : Infinity;
};

/** An event is over one day after its date (the same rule EventCard uses). */
const isOver = (event: Event, now: number): boolean => {
  const value = timestamp(event);
  return value !== Infinity && now >= value + DAY_MS;
};

/** Events that have not finished yet, soonest first. Undated events go last. */
export function pickUpcoming(events: Event[], now: number): Event[] {
  return events
    .filter((event) => !isOver(event, now))
    .sort((a, b) => {
      const left = timestamp(a);
      const right = timestamp(b);
      return left === right ? 0 : left < right ? -1 : 1;
    });
}

/** Cheapest price a visitor could pay, or null when the event has no usable price. */
export function lowestPrice(event: Event): number | null {
  const seatPrices = event.hasTheaterSeating ? event.seatPricing : undefined;
  if (seatPrices && seatPrices.length > 0) {
    let lowest = Infinity;
    for (const entry of seatPrices) {
      if (Number.isFinite(entry.price) && entry.price < lowest) lowest = entry.price;
    }
    return lowest === Infinity ? null : lowest;
  }
  return Number.isFinite(event.ticketPrice) ? event.ticketPrice : null;
}

export const formatPrice = (value: number): string => priceFormat.format(value);

export interface DateParts {
  weekday: string;
  day: string;
  month: string;
  year: string;
}

export type DateFormatter = (iso?: string) => DateParts | null;

/** Builds a formatter for the site language. Numerals stay Latin in both languages, like the rest of the site. */
export function makeDateFormatter(language: 'en' | 'ar'): DateFormatter {
  const locale = language === 'ar' ? 'ar-EG-u-nu-latn' : 'en-US';
  const weekday = new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: TIME_ZONE });
  const day = new Intl.DateTimeFormat(locale, { day: 'numeric', timeZone: TIME_ZONE });
  const month = new Intl.DateTimeFormat(locale, { month: 'short', timeZone: TIME_ZONE });
  const year = new Intl.DateTimeFormat(locale, { year: 'numeric', timeZone: TIME_ZONE });

  return (iso) => {
    if (!iso) return null;
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return null;
    return {
      weekday: weekday.format(date),
      day: day.format(date),
      month: month.format(date),
      year: year.format(date),
    };
  };
}

const yearInCairo = new Intl.DateTimeFormat('en-US', { year: 'numeric', timeZone: TIME_ZONE });

/** The calendar year of an event in Cairo, or null when it has no valid date. */
export function yearOf(event: Event): number | null {
  const value = event.date ? Date.parse(event.date) : NaN;
  return Number.isFinite(value) ? Number(yearInCairo.format(value)) : null;
}

export interface YearGroup {
  year: number;
  /** In the order they were staged. */
  plays: Event[];
}

/** Groups plays by year, newest year first. Plays without a valid date are left out. */
export function groupByYear(plays: Event[]): YearGroup[] {
  const byYear = new Map<number, Event[]>();
  for (const play of plays) {
    const year = yearOf(play);
    if (year === null) continue;
    const list = byYear.get(year);
    if (list) list.push(play);
    else byYear.set(year, [play]);
  }
  return [...byYear.entries()]
    .sort(([a], [b]) => b - a)
    .map(([year, list]) => ({ year, plays: list.sort((a, b) => timestamp(a) - timestamp(b)) }));
}
