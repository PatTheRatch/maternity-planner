/**
 * Date math helpers for the Holiday wizard step.
 *
 * No third-party date libraries. We standardise on local noon to avoid DST glitches
 * when iterating/add days.
 */

import { isBankHoliday } from './bankHolidays';

function atLocalNoon(date) {
  const d = new Date(date.getTime());
  d.setHours(12, 0, 0, 0);
  return d;
}

export function formatLongDate(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return 'Select date';
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
}

export function isWeekend(date) {
  const day = date.getDay(); // 0 Sun ... 6 Sat
  return day === 0 || day === 6;
}

/**
 * Add N working days to a start date, skipping:
 * - weekends (Sat/Sun)
 * - bank holidays (England & Wales, as per src/utils/bankHolidays.js)
 *
 * Assumption: "paid leave end date" is the last day of paid leave.
 * So adding 1 working day means taking the next working day after that date.
 */
export function addWorkingDaysSkippingHolidays(startDate, workingDaysToAdd) {
  const n = Math.max(0, Math.floor(Number(workingDaysToAdd) || 0));
  const d = atLocalNoon(startDate);
  let added = 0;

  while (added < n) {
    d.setDate(d.getDate() + 1);
    if (isWeekend(d)) continue;
    if (isBankHoliday(d)) continue;
    added += 1;
  }

  return d;
}

/**
 * Count how many selected weekdays (Mon–Fri) occur between startDate and endDate (inclusive),
 * excluding bank holidays.
 *
 * selectedWeekdayJsSet: Set of numbers where Monday=1 ... Friday=5 (JS getDay() values).
 */
export function countSelectedWeekdaysExcludingHolidays(startDate, endDate, selectedWeekdayJsSet) {
  if (!selectedWeekdayJsSet || selectedWeekdayJsSet.size === 0) return 0;
  if (!(startDate instanceof Date) || Number.isNaN(startDate.getTime())) return 0;
  if (!(endDate instanceof Date) || Number.isNaN(endDate.getTime())) return 0;

  const start = atLocalNoon(startDate);
  const end = atLocalNoon(endDate);
  if (start > end) return 0;

  let count = 0;
  const d = new Date(start.getTime());
  while (d <= end) {
    const day = d.getDay();
    if (selectedWeekdayJsSet.has(day) && !isBankHoliday(d)) count += 1;
    d.setDate(d.getDate() + 1);
  }
  return count;
}

