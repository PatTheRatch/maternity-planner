import { formatLongDate } from './dateMath';
import { formatGBP } from './leaveCalc';

function fmtDate(d) {
  if (!d || !(d instanceof Date) || Number.isNaN(d.getTime())) return '—';
  return formatLongDate(d);
}

/**
 * Build a single user message for Claude with everything needed to comment on the plan.
 */
export function buildMaternityAdvicePrompt({ wizard, derived }) {
  const w = wizard;
  const {
    leavePhases,
    leaveDuration,
    totalLeaveDays,
    monthlyExpenses,
    savingsWithHoliday,
    holidayExtension,
    smpTopUp,
    holidayDaysRemaining,
    returnMonthlyNet,
    verdictTone,
    startingSavingsNum,
  } = derived;

  const lines = [];
  lines.push(
    'You are a supportive UK-focused financial wellbeing assistant. The user modelled maternity leave in a planning app. Use only the facts below. Give concise, practical advice (short bullets are fine). Mention if something looks tight or worth double-checking with HR. Do not claim to be regulated financial advice; suggest verifying with employer or HR for pay and leave policy.'
  );
  lines.push('');
  lines.push('## Leave and return');
  lines.push(`- Leave start: ${fmtDate(w.leaveStartDate)}`);
  lines.push(`- Planned return: ${fmtDate(w.plannedReturnDate)}`);
  lines.push(`- Approx. calendar length: ${leaveDuration.months} months ${leaveDuration.weeks} weeks (${totalLeaveDays} calendar days to day before return).`);
  lines.push(`- Your monthly take-home (full salary basis): ${formatGBP(Number(w.takeHome) || 0)}/month`);
  lines.push(`- Partner monthly take-home (Leave): ${formatGBP(Number(w.partnerPay) || 0)}/month`);
  lines.push(`- Enhanced pay: ${w.phase1Weeks} weeks at ${w.phase1Percent}% of full pay (employer-specific model).`);
  lines.push(`- Kit days: ${w.kitDays || '0'}`);
  lines.push('');
  lines.push('## Pay phases (as modelled in the app, truncated to planned return)');
  for (const p of leavePhases || []) {
    lines.push(
      `- ${p.label} (${p.key}): ~${Math.round((p.daysTaken || 0) / 7)} weeks in range, ${formatGBP(p.monthlyIncome)}/month modelled income`
    );
  }
  lines.push(`- Phase boundaries (SMP start ~): ${fmtDate(w.phase2StartDate)}`);
  lines.push('');
  lines.push('## Savings through leave');
  lines.push(`- Starting savings: ${formatGBP(startingSavingsNum)}`);
  lines.push(`- Estimated savings after leave (per app): ${formatGBP(savingsWithHoliday.endingSavings)}`);
  lines.push(`- Total savings drawn down over leave (model): ${formatGBP(savingsWithHoliday.totalUsed)}`);
  if (savingsWithHoliday.runOutDate) {
    lines.push(`- Modelled run-out date (if any): ${fmtDate(savingsWithHoliday.runOutDate)}`);
  } else {
    lines.push('- Model did not run savings negative before return.');
  }
  lines.push(`- Monthly household expenses (from Leave): ${formatGBP(monthlyExpenses)}`);
  lines.push('');
  lines.push('## Holiday / annual leave use');
  lines.push(`- Mode: ${w.holidayUseMode === 'topup' ? 'Top up SMP with full-pay days' : 'Extend leave at end'}`);
  lines.push(`- Holiday days used in model: ${w.stretchDaysToUse ?? 0}`);
  if (holidayExtension) {
    lines.push(`- Extend mode: ${holidayExtension.workingDays} working days extension, holiday block ends ~ ${fmtDate(holidayExtension.end)}`);
  }
  if (smpTopUp?.daysUsed) {
    lines.push(`- Top-up mode: ${smpTopUp.daysUsed} days, extra income vs SMP model: ${formatGBP(smpTopUp.extraIncome)}`);
  }
  lines.push(`- Holiday days remaining (approx.): ${holidayDaysRemaining}`);
  lines.push(`- Carried over / shutdown / annual entitlement (raw): ${w.carriedOverDays || 0} / ${w.shutdownDays || 0} / ${w.annualEntitlementDays || 0}`);
  lines.push('');
  lines.push('## Return to work');
  lines.push(`- Days per week: ${w.daysPerWeek}`);
  lines.push(`- Return salary (full-time equivalent entered): ${formatGBP(Number(w.returnFullTimeSalary) || 0)}`);
  lines.push(`- Partner income at return: ${formatGBP(Number(w.returnPartnerIncome) || 0)}/month`);
  lines.push(`- Childcare: ${w.childcareType}, ${formatGBP(Number(w.childcareCost) || 0)}/month`);
  lines.push(`- Modelled monthly left over after return (household): ${formatGBP(returnMonthlyNet.net)}`);
  lines.push(`- Reduced pattern after return: ${w.hasReducedPattern ? 'yes' : 'no'}`);
  if (w.hasReducedPattern && w.patternEndDate) {
    lines.push(`- Pattern until: ${fmtDate(w.patternEndDate)}`);
  }
  lines.push('');
  lines.push('## App verdict summary');
  lines.push(`- Tone: ${verdictTone} (good / warn / bad — from app rules)`);
  lines.push('');
  lines.push('## Question');
  lines.push('Briefly explain how this plan looks financially, what happens in each phase, and 2–3 practical next steps or questions for the user or their employer.');
  return lines.join('\n');
}
