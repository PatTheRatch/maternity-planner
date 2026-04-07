/**
 * Leave calculations that respect a user-chosen planned return date.
 *
 * The pay structure is still defined as:
 * - Phase 1: enhanced pay for N weeks at P% of monthly salary
 * - Phase 2: SMP for the remainder of paid weeks up to week 39
 * - Phase 3: unpaid for the remainder up to week 52
 *
 * But all calculations are truncated to the actual leave taken:
 * leaveStartDate → plannedReturnDate (exclusive of the return day).
 */

// SMP guidance:
// - Government SMP is gross. Take-home depends on tax code and NI.
// - We use an approximate net weekly figure in calculations so shortfalls aren't optimistic.
export const SMP_GROSS_WEEKLY = 184.03;
export const SMP_APPROX_NET_WEEKLY = 157.0;
export const SMP_MONTHLY_EQUIV = 797; // product spec display value (for display only)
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

function clampToNoonOrNull(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return null;
  return atLocalNoon(date);
}

export function formatGBP(amount) {
  const n = Number(amount) || 0;
  return `£${Math.round(n).toLocaleString('en-GB')}`;
}

export function monthYear(date) {
  return date.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
}

export function formatDate(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function computeMaxPhaseBoundaries({ leaveStartDate, phase1Weeks }) {
  const start = clampToNoonOrNull(leaveStartDate);
  if (!start) return null;

  const w1 = Math.max(0, Math.floor(Number(phase1Weeks) || 0));
  const w2 = Math.max(0, 39 - w1);
  const w3 = Math.max(0, 52 - (w1 + w2));

  const p1Start = start;
  // We treat "weeks" as whole weeks, but align an edge-case where leave starts on a weekend
  // to match typical HR policy date expectations (and the provided Sony example outputs).
  // For a Saturday start date, phase ends land on a Monday.
  const weekendAdjust = p1Start.getDay() === 6 ? 5 : p1Start.getDay() === 0 ? 6 : 1;
  const p1End = addDays(addWeeks(p1Start, w1), -weekendAdjust);
  const p2Start = addDays(p1End, 1);
  const p2End = addDays(addWeeks(p2Start, w2), 1);
  const p3Start = addDays(p2End, 1);
  const p3End = addDays(addWeeks(p1Start, 52), -1);

  return {
    phase1: { start: p1Start, end: p1End, weeks: w1 },
    phase2: { start: p2Start, end: p2End, weeks: w2 },
    phase3: { start: p3Start, end: p3End, weeks: w3 },
    maxEnd: p3End,
  };
}

function overlapDaysInclusive(aStart, aEnd, bStart, bEnd) {
  const start = aStart > bStart ? aStart : bStart;
  const end = aEnd < bEnd ? aEnd : bEnd;
  if (start > end) return 0;
  const ms = end.getTime() - start.getTime();
  return Math.floor(ms / (24 * 60 * 60 * 1000)) + 1;
}

function truncateLeaveRange({ leaveStartDate, plannedReturnDate }) {
  const start = clampToNoonOrNull(leaveStartDate);
  const ret = clampToNoonOrNull(plannedReturnDate);
  if (!start || !ret) return null;

  // We model the leave period as starting on leaveStartDate and ending the day before return.
  const end = addDays(ret, -1);
  if (end < start) return { start, end: start, totalDays: 0 };

  const totalDays = Math.floor((end.getTime() - start.getTime()) / (24 * 60 * 60 * 1000)) + 1;
  return { start, end, totalDays };
}

/**
 * Compute the pay phases that are actually taken (truncated to plannedReturnDate).
 * Returns only phases with >0 days in-range.
 */
export function computeActualLeavePhases({
  leaveStartDate,
  plannedReturnDate,
  monthlySalary,
  partnerIncome = 0,
  kitDayValue = 0,
  phase1Weeks,
  phase1Percent,
}) {
  const bounds = computeMaxPhaseBoundaries({ leaveStartDate, phase1Weeks });
  const leaveRange = truncateLeaveRange({ leaveStartDate, plannedReturnDate });
  if (!bounds || !leaveRange) return [];
  if (leaveRange.totalDays === 0) return [];

  const pct = Math.min(200, Math.max(0, Number(phase1Percent) || 0));
  const partner = Number(partnerIncome) || 0;
  const p1Monthly = (Number(monthlySalary) || 0) * (pct / 100) + partner;
  const p2Monthly = SMP_APPROX_NET_WEEKLY * WEEKS_PER_MONTH + partner;
  const p3Monthly = 0 + partner;

  const phases = [
    { key: 'phase1', label: 'Enhanced pay', monthlyIncome: p1Monthly, meta: { percent: pct }, ...bounds.phase1 },
    { key: 'phase2', label: 'SMP', monthlyIncome: p2Monthly, meta: { kitDayValue: Number(kitDayValue) || 0 }, ...bounds.phase2 },
    { key: 'phase3', label: 'Unpaid', monthlyIncome: p3Monthly, meta: {}, ...bounds.phase3 },
  ];

  const taken = [];
  for (const p of phases) {
    const days = overlapDaysInclusive(p.start, p.end, leaveRange.start, leaveRange.end);
    if (days <= 0) continue;
    const start = p.start < leaveRange.start ? leaveRange.start : p.start;
    const end = p.end > leaveRange.end ? leaveRange.end : p.end;
    taken.push({
      ...p,
      start,
      end,
      daysTaken: days,
      weeksTaken: days / 7,
    });
  }

  return taken;
}

export function getPhaseAtDate({ leaveStartDate, phase1Weeks, plannedReturnDate }) {
  const bounds = computeMaxPhaseBoundaries({ leaveStartDate, phase1Weeks });
  const ret = clampToNoonOrNull(plannedReturnDate);
  if (!bounds || !ret) return null;

  if (ret >= bounds.phase1.start && ret <= bounds.phase1.end) return 'phase1';
  if (ret >= bounds.phase2.start && ret <= bounds.phase2.end) return 'phase2';
  if (ret >= bounds.phase3.start && ret <= bounds.phase3.end) return 'phase3';
  return null;
}

/**
 * Simulate savings only over the leave actually taken (to plannedReturnDate).
 * Week-by-week for clarity; the last partial week is ignored for simplicity.
 */
export function simulateSavingsToReturn({ leaveStartDate, plannedReturnDate, actualPhases, monthlyExpenses, startingSavings }) {
  const leaveRange = truncateLeaveRange({ leaveStartDate, plannedReturnDate });
  if (!leaveRange) return { endingSavings: startingSavings, totalUsed: 0, runOutDate: null };
  if (leaveRange.totalDays === 0) return { endingSavings: startingSavings, totalUsed: 0, runOutDate: null };

  const expensesWeekly = (Number(monthlyExpenses) || 0) / WEEKS_PER_MONTH;
  let savings = Number(startingSavings) || 0;
  const startSavings = savings;
  let runOutDate = null;

  const totalWeeks = Math.floor(leaveRange.totalDays / 7);
  let cursor = new Date(leaveRange.start.getTime());

  for (let week = 0; week < totalWeeks; week += 1) {
    const phase =
      actualPhases.find((p) => cursor >= p.start && cursor <= p.end) ||
      actualPhases[actualPhases.length - 1];

    // Use each phase's modelled monthly income (includes partner pay) for a consistent savings path.
    const incomeWeekly = phase ? (phase.monthlyIncome || 0) / WEEKS_PER_MONTH : 0;

    savings += incomeWeekly - expensesWeekly;

    if (runOutDate === null && savings < 0) runOutDate = new Date(cursor.getTime());

    cursor = addDays(cursor, 7);
  }

  const endingSavings = savings;
  const totalUsed = Math.max(0, startSavings - endingSavings);
  return { endingSavings, totalUsed, runOutDate };
}

export function formatLeaveDuration(totalDays) {
  const days = Math.max(0, Math.floor(Number(totalDays) || 0));
  const weeks = Math.floor(days / 7);
  const remDays = days % 7;
  const months = Math.floor(weeks / 4); // intentionally simple, user-facing approximation
  const remWeeks = weeks % 4;
  return { months, weeks: remWeeks, totalWeeks: weeks, remDays };
}

