import { addWorkingDaysSkippingHolidays } from './dateMath';
import { formatGBP } from './leaveCalc';
import { computeTopUpMode } from './holidayCalc';

const WEEKS_PER_MONTH = 52 / 12;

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

/**
 * Holiday extension is annual leave taken at full pay.
 * Start: first working day after planned return (from Leave step).
 * End: computed by adding N working days (skipping weekends + bank holidays) to the base date.
 */
export function computeHolidayExtension({ plannedReturnDate, extensionWorkingDays }) {
  const base = plannedReturnDate;
  if (!(base instanceof Date) || Number.isNaN(base.getTime())) return null;
  const days = Math.max(0, Math.floor(Number(extensionWorkingDays) || 0));
  if (days === 0) return null;

  const start = addWorkingDaysSkippingHolidays(base, 1);
  const end = addWorkingDaysSkippingHolidays(base, days);
  return { start: atLocalNoon(start), end: atLocalNoon(end), workingDays: days };
}

/**
 * Apply savings impact for the holiday extension period.
 *
 * We treat salary as monthly; convert to a weekly delta and pro-rate remaining working days.
 * This keeps behavior stable with the existing weekly simulation used elsewhere.
 */
export function applyHolidayExtensionToSavings({ startingSavings, monthlySalary, monthlyExpenses, extensionWorkingDays }) {
  const savings0 = Number(startingSavings) || 0;
  const salaryWeekly = (Number(monthlySalary) || 0) / WEEKS_PER_MONTH;
  const expensesWeekly = (Number(monthlyExpenses) || 0) / WEEKS_PER_MONTH;
  const weeklyDelta = salaryWeekly - expensesWeekly;

  const days = Math.max(0, Math.floor(Number(extensionWorkingDays) || 0));
  const fullWeeks = Math.floor(days / 5);
  const remDays = days % 5;

  const savingsDelta = weeklyDelta * fullWeeks + weeklyDelta * (remDays / 5);
  const endingSavings = savings0 + savingsDelta;

  const totalUsed = Math.max(0, savings0 - endingSavings);
  return { endingSavings, totalUsedDelta: totalUsed, debug: { weeklyDelta, fullWeeks, remDays } };
}

export function holidayExtensionLabel({ monthlySalary, extension }) {
  if (!extension) return null;
  return {
    title: 'Holiday extension',
    subtitle: `Full pay — ${formatGBP(monthlySalary)}/month`,
  };
}

/**
 * Option B: top up SMP with holiday days at full pay.
 * Returns the extra income vs SMP (positive number).
 */
export function computeSmpTopUpExtra({ leaveStartDate, phase1Weeks, plannedReturnDate, monthlySalary, daysToUse }) {
  const res = computeTopUpMode({ leaveStartDate, phase1Weeks, plannedReturnDate, monthlySalary, daysToUse });
  if (!res) return { daysUsed: 0, extraIncome: 0, smpWindow: null };
  return { daysUsed: res.daysUsed, extraIncome: res.extraIncome, smpWindow: res.smpWindow || null };
}

/**
 * Shared monthly net calculation (single source of truth).
 */
export function calculateMonthlyNet(adjustedSalary, partnerIncome, childcareCost, expenses) {
  const totalIncome = (Number(adjustedSalary) || 0) + (Number(partnerIncome) || 0);
  const totalOutgoings =
    (Number(childcareCost) || 0) +
    (Number(expenses?.rent) || 0) +
    (Number(expenses?.bills) || 0) +
    (Number(expenses?.groceries) || 0) +
    (Number(expenses?.transport) || 0) +
    (Number(expenses?.babyCosts) || 0) +
    (Number(expenses?.misc) || 0);
  const net = totalIncome - totalOutgoings;
  return {
    totalIncome,
    totalOutgoings,
    net,
    isShortfall: net < 0,
  };
}

