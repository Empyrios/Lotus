/**
 * Calendar and world-time helpers.
 * 1 Year = 4 Seasons = 12 Months = 360 Days (30 days per month).
 */
export const DAYS_PER_MONTH = 30;
export const MONTHS_PER_SEASON = 3;
export const MONTHS_PER_YEAR = 12;
export const DAYS_PER_YEAR = DAYS_PER_MONTH * MONTHS_PER_YEAR;

export type Season = 'Spring' | 'Summer' | 'Autumn' | 'Winter';

export interface WorldDate {
  totalDays: number;
  year: number;
  season: Season;
  month: number; // 1..12
  day: number; // 1..30
}

const SEASONS: readonly Season[] = ['Spring', 'Summer', 'Autumn', 'Winter'];

export function getWorldDate(totalDays: number): WorldDate {
  const safeDays = Math.max(0, Math.floor(totalDays));
  const year = Math.floor(safeDays / DAYS_PER_YEAR) + 1;
  const dayOfYear = safeDays % DAYS_PER_YEAR;
  const monthIdx = Math.floor(dayOfYear / DAYS_PER_MONTH);
  const seasonIdx = Math.floor(monthIdx / MONTHS_PER_SEASON);
  const day = (dayOfYear % DAYS_PER_MONTH) + 1;
  return {
    totalDays: safeDays,
    year,
    season: SEASONS[seasonIdx] ?? 'Spring',
    month: monthIdx + 1,
    day,
  };
}

export function formatWorldDate(totalDays: number): string {
  const d = getWorldDate(totalDays);
  return `Year ${d.year}, ${d.season} · M${d.month} D${d.day}`;
}

export function daysToYears(days: number): number {
  return days / DAYS_PER_YEAR;
}

export function getRemainingLifespanYears(ageDays: number, maxLifespanYears: number): number {
  return Math.max(0, maxLifespanYears - ageDays / DAYS_PER_YEAR);
}

export function isNearEndOfLifespan(ageDays: number, maxLifespanYears: number): boolean {
  return getRemainingLifespanYears(ageDays, maxLifespanYears) <= Math.max(5, maxLifespanYears * 0.1);
}

export function formatAge(ageDays: number): string {
  const years = Math.floor(ageDays / DAYS_PER_YEAR);
  const months = Math.floor((ageDays % DAYS_PER_YEAR) / DAYS_PER_MONTH);
  return months > 0 ? `${years}y ${months}m` : `${years}y`;
}
