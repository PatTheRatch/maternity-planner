import { calculateEaster } from './bankHolidays';

// Constants
export const SMP_WEEKLY = 184.03;
export const SMP_MONTHLY_EQUIV = 797; // per product spec (displayed as £797/mo)
const WEEKS_PER_MONTH = 52 / 12; // 4.333...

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

function addWeeks(date, weeks) {
  return addDays(date, Math.round(weeks * 7));
}

export function formatGBP(amount) {
  const n = Number(amount) || 0;
  return `£${Math.round(n).toLocaleString('en-GB')}`;
}

export function monthYear(date) {
  return date.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
}

/**
 * Build the three-phase leave pay structure.
 * - phase1Weeks / phase1Percent are user inputs
 * - Phase 2 weeks are auto: paid weeks up to week 39
 * - Phase 3 weeks are auto: remainder to week 52
 */
export function computeLeavePhases({ leaveStartDate, monthlySalary, phase1Weeks, phase1Percent }) {
  if (!(leaveStartDate instanceof Date) || Number.isNaN(leaveStartDate.getTime())) return [];

  const start = atLocalNoon(leaveStartDate);
  const w1 = Math.max(0, Math.floor(Number(phase1Weeks) || 0));
  const pct = Math.min(200, Math.max(0, Number(phase1Percent) || 0));
  const w2 = Math.max(0, 39 - w1);
  const w3 = Math.max(0, 52 - (w1 + w2));

  const phase1Start = start;
  const phase1End = addDays(addWeeks(phase1Start, w1), -1);
  const phase2Start = addDays(phase1End, 1);
  const phase2End = addDays(addWeeks(phase2Start, w2), -1);
  const phase3Start = addDays(phase2End, 1);
  const phase3End = addDays(addWeeks(phase3Start, w3), -1);

  const p1Monthly = (Number(monthlySalary) || 0) * (pct / 100);
  const p2Monthly = SMP_MONTHLY_EQUIV;
  const p3Monthly = 0;

  return [
    { key: 'phase1', label: 'Enhanced pay', weeks: w1, start: phase1Start, end: phase1End, monthlyIncome: p1Monthly, meta: { percent: pct } },
    { key: 'phase2', label: 'SMP', weeks: w2, start: phase2Start, end: phase2End, monthlyIncome: p2Monthly, meta: {} },
    { key: 'phase3', label: 'Unpaid', weeks: w3, start: phase3Start, end: phase3End, monthlyIncome: p3Monthly, meta: {} },
  ];
}

/**
 * Simulate savings across leave week-by-week for a clearer "when do savings run out?" message.
 * - Income in phase1 is converted to a weekly amount from the monthly figure.
 * - SMP uses the statutory weekly figure.
 * - Expenses use a monthly total converted to weekly via WEEKS_PER_MONTH.
 */
export function simulateSavingsRunway({ leaveStartDate, phases, monthlyExpenses, startingSavings }) {
  if (!(leaveStartDate instanceof Date) || Number.isNaN(leaveStartDate.getTime())) {
    return { endingSavings: startingSavings, totalUsed: 0, runOutDate: null };
  }

  const start = atLocalNoon(leaveStartDate);
  const expensesWeekly = (Number(monthlyExpenses) || 0) / WEEKS_PER_MONTH;

  let savings = Number(startingSavings) || 0;
  const startSavings = savings;
  let runOutDate = null;

  const weeks = phases.reduce((sum, p) => sum + (p.weeks || 0), 0);

  let cursor = new Date(start.getTime());
  for (let week = 0; week < weeks; week += 1) {
    // determine which phase we're in
    const phase = phases.find((p) => cursor >= p.start && cursor <= p.end) || phases[phases.length - 1];

    let incomeWeekly = 0;
    if (phase.key === 'phase1') incomeWeekly = (phase.monthlyIncome || 0) / WEEKS_PER_MONTH;
    else if (phase.key === 'phase2') incomeWeekly = SMP_WEEKLY;
    else incomeWeekly = 0;

    savings += incomeWeekly - expensesWeekly;

    if (runOutDate === null && savings < 0) {
      runOutDate = new Date(cursor.getTime());
    }

    cursor = addDays(cursor, 7);
  }

  const endingSavings = savings;
  const totalUsed = Math.max(0, startSavings - endingSavings);
  return { endingSavings, totalUsed, runOutDate };
}

/**
 * Used to satisfy the spec requirement that calculateEaster exists.
 * (We already export it from bankHolidays.js; this is just a usage guard to keep it from becoming dead.)
 */
export function _easterSmokeTest(year) {
  return calculateEaster(year);
}

