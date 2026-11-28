import { createContext, useContext, useMemo, useState } from 'react';
import { computeMaxPhaseBoundaries } from '../utils/leaveCalc';

const PlannerContext = createContext(null);

export function PlannerProvider({ children }) {
  // Step 1 (Leave)
  const [takeHome, setTakeHome] = useState('');
  const [partnerPay, setPartnerPay] = useState('');
  // Default: 16 July 2026 at local noon (matches the date-picker convention).
  const [leaveStartDate, setLeaveStartDate] = useState(() => new Date(2026, 6, 16, 12, 0, 0, 0)); // Date | null
  const [plannedReturnDate, setPlannedReturnDate] = useState(null); // Date | null

  const [phase1Weeks, setPhase1Weeks] = useState('26');
  const [phase1Percent, setPhase1Percent] = useState('100');

  const [kitDays, setKitDays] = useState('0'); // 0..10

  // Leave budget inputs (monthly)
  const [savings, setSavings] = useState('');
  const [rent, setRent] = useState('');
  const [bills, setBills] = useState('');
  const [groceries, setGroceries] = useState('');
  const [transport, setTransport] = useState('');
  const [babyCosts, setBabyCosts] = useState('');
  const [misc, setMisc] = useState('');

  // Step 2 (Return)
  const [returnFullTimeSalary, setReturnFullTimeSalary] = useState('');
  const [returnPartnerIncome, setReturnPartnerIncome] = useState('');
  const [childcareType, setChildcareType] = useState('Nursery');
  const [childcareCost, setChildcareCost] = useState('');
  const [daysPerWeek, setDaysPerWeek] = useState(5);

  // Step 3 (Holiday)
  const [holidayUseMode, setHolidayUseMode] = useState('extend'); // 'extend' | 'topup'
  const [carriedOverDays, setCarriedOverDays] = useState('');
  const [shutdownDays, setShutdownDays] = useState('');
  const [annualEntitlementDays, setAnnualEntitlementDays] = useState('');
  const [includeBankHolidaysInAllowance, setIncludeBankHolidaysInAllowance] = useState(false);
  const [bankHolidayOverrideEnabled, setBankHolidayOverrideEnabled] = useState(false);
  const [bankHolidayOverrideDays, setBankHolidayOverrideDays] = useState('');

  const [stretchDaysToUse, setStretchDaysToUse] = useState(0); // number (slider)

  const [returnToWorkDate, setReturnToWorkDate] = useState(null); // Date | null
  const [hasReducedPattern, setHasReducedPattern] = useState(false);
  const [daysNeededForPattern, setDaysNeededForPattern] = useState(0);
  const [daysOffPerWeek, setDaysOffPerWeek] = useState([]); // e.g. ['Mon', 'Wed']
  const [patternEndDate, setPatternEndDate] = useState(null); // Date | null

  // Derived pay-phase boundaries (pinned throughout the app)
  const phase2Weeks = useMemo(() => Math.max(0, 39 - (parseInt(phase1Weeks, 10) || 0)), [phase1Weeks]);
  const phaseBounds = useMemo(() => computeMaxPhaseBoundaries({ leaveStartDate, phase1Weeks }), [leaveStartDate, phase1Weeks]);

  const kitDayValue = useMemo(() => {
    const k = Math.min(10, Math.max(0, parseInt(String(kitDays).replace(/[^0-9]/g, ''), 10) || 0));
    const salary = Number(takeHome) || 0;
    const daily = (salary * 12) / 260;
    return Math.round(k * daily);
  }, [kitDays, takeHome]);

  const value = useMemo(
    () => ({
      takeHome,
      setTakeHome,
      partnerPay,
      setPartnerPay,
      leaveStartDate,
      setLeaveStartDate,
      plannedReturnDate,
      setPlannedReturnDate,
      phase1Weeks,
      setPhase1Weeks,
      phase1Percent,
      setPhase1Percent,
      phase2Weeks,
      kitDays,
      setKitDays,
      kitDayValue,
      savings,
      setSavings,
      rent,
      setRent,
      bills,
      setBills,
      groceries,
      setGroceries,
      transport,
      setTransport,
      babyCosts,
      setBabyCosts,
      misc,
      setMisc,

      returnFullTimeSalary,
      setReturnFullTimeSalary,
      returnPartnerIncome,
      setReturnPartnerIncome,
      childcareType,
      setChildcareType,
      childcareCost,
      setChildcareCost,
      daysPerWeek,
      setDaysPerWeek,

      holidayUseMode,
      setHolidayUseMode,
      carriedOverDays,
      setCarriedOverDays,
      shutdownDays,
      setShutdownDays,
      annualEntitlementDays,
      setAnnualEntitlementDays,
      includeBankHolidaysInAllowance,
      setIncludeBankHolidaysInAllowance,
      bankHolidayOverrideEnabled,
      setBankHolidayOverrideEnabled,
      bankHolidayOverrideDays,
      setBankHolidayOverrideDays,
      stretchDaysToUse,
      setStretchDaysToUse,
      returnToWorkDate,
      setReturnToWorkDate,
      hasReducedPattern,
      setHasReducedPattern,
      daysNeededForPattern,
      setDaysNeededForPattern,
      daysOffPerWeek,
      setDaysOffPerWeek,
      patternEndDate,
      setPatternEndDate,

      // pinned phase dates
      phase1StartDate: phaseBounds?.phase1?.start || null,
      phase1EndDate: phaseBounds?.phase1?.end || null,
      phase2StartDate: phaseBounds?.phase2?.start || null,
      phase2EndDate: phaseBounds?.phase2?.end || null,
      phase3StartDate: phaseBounds?.phase3?.start || null,
      phase3EndDate: phaseBounds?.phase3?.end || null,
    }),
    [
      takeHome,
      partnerPay,
      leaveStartDate,
      plannedReturnDate,
      phase1Weeks,
      phase1Percent,
      phase2Weeks,
      kitDays,
      kitDayValue,
      savings,
      rent,
      bills,
      groceries,
      transport,
      babyCosts,
      misc,
      returnFullTimeSalary,
      returnPartnerIncome,
      childcareType,
      childcareCost,
      daysPerWeek,
      holidayUseMode,
      carriedOverDays,
      shutdownDays,
      annualEntitlementDays,
      includeBankHolidaysInAllowance,
      bankHolidayOverrideEnabled,
      bankHolidayOverrideDays,
      stretchDaysToUse,
      returnToWorkDate,
      hasReducedPattern,
      daysNeededForPattern,
      daysOffPerWeek,
      patternEndDate,
      phaseBounds?.phase1?.start,
      phaseBounds?.phase1?.end,
      phaseBounds?.phase2?.start,
      phaseBounds?.phase2?.end,
      phaseBounds?.phase3?.start,
      phaseBounds?.phase3?.end,
    ]
  );

  return <PlannerContext.Provider value={value}>{children}</PlannerContext.Provider>;
}

export function usePlanner() {
  const ctx = useContext(PlannerContext);
  if (!ctx) throw new Error('usePlanner must be used within a PlannerProvider');
  return ctx;
}

