/**
 * UK bank holidays (England & Wales) utilities.
 *
 * Requirements:
 * - Hardcoded holidays for 2025–2028
 * - Includes calculateEaster(year) (Anonymous Gregorian algorithm)
 * - Exposes helpers to get/count bank holidays in a date range (inclusive)
 */

function atLocalNoon(date) {
  const d = new Date(date.getTime());
  d.setHours(12, 0, 0, 0);
  return d;
}

function isoDateKey(date) {
  const d = atLocalNoon(date);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

/**
 * Calculate Easter Sunday using the Anonymous Gregorian algorithm.
 * Returns a Date in local time.
 */
export function calculateEaster(year) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31); // 3=March, 4=April
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day, 12, 0, 0, 0);
}

// Hardcoded England & Wales bank holidays for the requested years.
// (Dates are the observed bank holiday dates, including substitutes.)
// All dates constructed as new Date(year, monthIndex, day) to avoid UTC timezone offset issues.
// monthIndex is 0-based (January = 0, December = 11).
const BANK_HOLIDAYS_EW = [
  // 2025
  new Date(2025, 0, 1, 12, 0, 0, 0), // New Year's Day
  new Date(2025, 3, 18, 12, 0, 0, 0), // Good Friday
  new Date(2025, 3, 21, 12, 0, 0, 0), // Easter Monday
  new Date(2025, 4, 5, 12, 0, 0, 0), // Early May bank holiday
  new Date(2025, 4, 26, 12, 0, 0, 0), // Spring bank holiday
  new Date(2025, 7, 25, 12, 0, 0, 0), // Summer bank holiday
  new Date(2025, 11, 25, 12, 0, 0, 0), // Christmas Day
  new Date(2025, 11, 26, 12, 0, 0, 0), // Boxing Day

  // 2026
  new Date(2026, 0, 1, 12, 0, 0, 0), // New Year's Day
  new Date(2026, 3, 3, 12, 0, 0, 0), // Good Friday
  new Date(2026, 3, 6, 12, 0, 0, 0), // Easter Monday
  new Date(2026, 4, 4, 12, 0, 0, 0), // Early May bank holiday
  new Date(2026, 4, 25, 12, 0, 0, 0), // Spring bank holiday
  new Date(2026, 7, 31, 12, 0, 0, 0), // Summer bank holiday
  new Date(2026, 11, 25, 12, 0, 0, 0), // Christmas Day
  new Date(2026, 11, 28, 12, 0, 0, 0), // Boxing Day (substitute day)

  // 2027
  new Date(2027, 0, 1, 12, 0, 0, 0), // New Year's Day
  new Date(2027, 2, 26, 12, 0, 0, 0), // Good Friday
  new Date(2027, 2, 29, 12, 0, 0, 0), // Easter Monday
  new Date(2027, 4, 3, 12, 0, 0, 0), // Early May bank holiday
  new Date(2027, 4, 31, 12, 0, 0, 0), // Spring bank holiday
  new Date(2027, 7, 30, 12, 0, 0, 0), // Summer bank holiday
  new Date(2027, 11, 27, 12, 0, 0, 0), // Christmas Day (substitute day)
  new Date(2027, 11, 28, 12, 0, 0, 0), // Boxing Day (substitute day)

  // 2028
  new Date(2028, 0, 3, 12, 0, 0, 0), // New Year's Day (substitute day)
  new Date(2028, 3, 14, 12, 0, 0, 0), // Good Friday
  new Date(2028, 3, 17, 12, 0, 0, 0), // Easter Monday
  new Date(2028, 4, 1, 12, 0, 0, 0), // Early May bank holiday
  new Date(2028, 4, 29, 12, 0, 0, 0), // Spring bank holiday
  new Date(2028, 7, 28, 12, 0, 0, 0), // Summer bank holiday
  new Date(2028, 11, 25, 12, 0, 0, 0), // Christmas Day
  new Date(2028, 11, 26, 12, 0, 0, 0), // Boxing Day
];

const BANK_HOLIDAY_SET = new Set(BANK_HOLIDAYS_EW.map((d) => isoDateKey(d)));

/**
 * Returns an array of Date objects for bank holidays between startDate and endDate (inclusive).
 * If startDate/endDate are invalid or the range doesn't overlap the supported years, returns [].
 */
export function getBankHolidaysInRange(startDate, endDate) {
  // Normalise inputs in case callers pass strings.
  startDate = new Date(startDate);
  endDate = new Date(endDate);
  if (!(startDate instanceof Date) || Number.isNaN(startDate.getTime())) return [];
  if (!(endDate instanceof Date) || Number.isNaN(endDate.getTime())) return [];

  const start = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate(), 12, 0, 0, 0);
  const end = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate(), 12, 0, 0, 0);
  if (start > end) return [];

  // Filter the hardcoded set by range.
  const results = [];
  for (const d0 of BANK_HOLIDAYS_EW) {
    const d = atLocalNoon(d0);
    if (d.getTime() >= start.getTime() && d.getTime() <= end.getTime()) results.push(d);
  }
  return results;
}

/**
 * Count bank holidays between startDate and endDate (inclusive).
 */
export function countBankHolidaysInRange(startDate, endDate) {
  return getBankHolidaysInRange(startDate, endDate).length;
}

/**
 * Convenience helper for other date utilities: check if a date is a bank holiday.
 * Uses the hardcoded 2025–2028 set.
 */
export function isBankHoliday(date) {
  date = new Date(date);
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return false;
  return BANK_HOLIDAY_SET.has(isoDateKey(date));
}

