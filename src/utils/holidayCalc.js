import { addWorkingDaysSkippingHolidays } from './dateMath';
import { computeMaxPhaseBoundaries } from './leaveCalc';

/**
 * Holiday usage modes:
 * - extend: push return date later by adding working days at full pay
 * - topup: use holiday days during SMP (does not change return date)
 */

export const SMP_DAILY = 36.81; // simplified per spec

function atLocalNoon(date) {
  const d = new Date(date.getTime());
  d.setHours(12, 0, 0, 0);
  return d;
}

function addDays(date, days) {
  const d = new Date(date.getTime());
  d.setDate(d.getDate() + days);
  return d;
}

export function dailyFullPay(monthlySalary) {
  const m = Number(monthlySalary) || 0;
  return (m * 12) / 260;
}

/**
 * Option A: Extend return date.
 *
 * - Base return date: planned maternity return date
 * - New return date: base + X working days (skipping weekends + bank holidays)
 * - New last day off: working day immediately before new return date
 */
export function computeExtendMode({ plannedReturnDate, daysToExtend }) {
  if (!(plannedReturnDate instanceof Date) || Number.isNaN(plannedReturnDate.getTime())) return null;
  const days = Math.max(0, Math.floor(Number(daysToExtend) || 0));

  const base = atLocalNoon(plannedReturnDate);
  const newReturnDate = days === 0 ? base : atLocalNoon(addWorkingDaysSkippingHolidays(base, days));

  // addWorkingDaysSkippingHolidays doesn't support negative steps; compute previous working day manually.
  // We'll do it by stepping back 1 day until we land on a working day that isn't a bank holiday.
  let lastOff = addDays(newReturnDate, -1);
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const probe = atLocalNoon(lastOff);
    // Reuse addWorkingDaysSkippingHolidays by checking if adding 0 keeps it stable is not possible,
    // so we simply treat Mon–Fri + not bank holiday by testing "is this date unchanged by adding 1 then subtracting 1" would be messy.
    // Instead, we rely on the same logic by moving forward from probe to the next working day and seeing if it equals newReturnDate.
    const next = addWorkingDaysSkippingHolidays(probe, 1);
    if (atLocalNoon(next).getTime() === atLocalNoon(newReturnDate).getTime()) {
      break;
    }
    lastOff = addDays(lastOff, -1);
  }

  return { baseReturnDate: base, newReturnDate, newLastDayOff: atLocalNoon(lastOff), extensionWorkingDays: days };
}

/**
 * Count the number of working days (Mon–Fri) excluding bank holidays
 * in [startDate, endDate] inclusive.
 */
export function countWorkingDaysExcludingHolidays(startDate, endDate) {
  if (!(startDate instanceof Date) || Number.isNaN(startDate.getTime())) return 0;
  if (!(endDate instanceof Date) || Number.isNaN(endDate.getTime())) return 0;
  const start = atLocalNoon(startDate);
  const end = atLocalNoon(endDate);
  if (start > end) return 0;

  // Walk day-by-day and count days that are the "next working day" after the previous calendar day.
  let count = 0;
  let d = new Date(start.getTime());
  while (d <= end) {
    const prev = addDays(d, -1);
    const nextWorking = addWorkingDaysSkippingHolidays(atLocalNoon(prev), 1);
    if (atLocalNoon(nextWorking).getTime() === atLocalNoon(d).getTime()) count += 1;
    d = addDays(d, 1);
  }
  return count;
}

/**
 * Option B: Top up pay during SMP.
 *
 * We define the SMP window as: phase2.start → min(phase2.end, plannedReturnDate - 1 day).
 * The maximum usable holiday days for top-up is the number of working days in that window.
 */
export function computeTopUpMode({ leaveStartDate, phase1Weeks, plannedReturnDate, monthlySalary, daysToUse }) {
  if (!(plannedReturnDate instanceof Date) || Number.isNaN(plannedReturnDate.getTime())) return null;
  const bounds = computeMaxPhaseBoundaries({ leaveStartDate, phase1Weeks });
  if (!bounds) return null;

  const returnDate = atLocalNoon(plannedReturnDate);
  const smpStart = bounds.phase2.start;
  const smpEnd = bounds.phase2.end;
  const lastLeaveDay = addDays(returnDate, -1);
  const effectiveEnd = smpEnd < lastLeaveDay ? smpEnd : lastLeaveDay;
  if (effectiveEnd < smpStart) {
    return {
      smpWorkingDays: 0,
      daysUsed: 0,
      extraIncome: 0,
      returnDate,
      dailyFull: dailyFullPay(monthlySalary),
      dailySmp: SMP_DAILY,
    };
  }

  const smpWorkingDays = countWorkingDaysExcludingHolidays(smpStart, effectiveEnd);
  const maxUsable = Math.max(0, smpWorkingDays);
  const requested = Math.max(0, Math.floor(Number(daysToUse) || 0));
  const daysUsed = Math.min(requested, maxUsable);

  const dailyFull = dailyFullPay(monthlySalary);
  const extraIncome = daysUsed * (dailyFull - SMP_DAILY);

  return {
    smpWorkingDays,
    maxUsable,
    daysUsed,
    extraIncome,
    returnDate,
    dailyFull,
    dailySmp: SMP_DAILY,
    smpWindow: { start: smpStart, end: effectiveEnd },
  };
}

