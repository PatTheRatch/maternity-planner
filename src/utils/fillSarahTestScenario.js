/**
 * Dev-only mock data: Patrick scenario — full wizard data for "Fill test data".
 * All dates use local noon to match Holiday screen conventions.
 */

export function fillPatrickLeaveLocalFields({
  setTakeHome,
  setMatPay,
  setPartnerPay,
  setSavings,
  setRent,
  setBills,
  setGroceries,
  setTransport,
  setBabyCosts,
  setMisc,
}) {
  setTakeHome('4000');
  setMatPay('0');
  setPartnerPay('4500');
  setSavings('8000');
  setRent('2600');
  setBills('300');
  setGroceries('250');
  setTransport('200');
  setBabyCosts('250');
  setMisc('200');
}

/** Populates every WizardContext field for the Patrick scenario. */
export function fillPatrickFullScenario(wizard) {
  const {
    setTakeHome,
    setPartnerPay,
    setLeaveStartDate,
    setPlannedReturnDate,
    setPhase1Weeks,
    setPhase1Percent,
    setKitDays,
    setSavings,
    setRent,
    setBills,
    setGroceries,
    setTransport,
    setBabyCosts,
    setMisc,
    setReturnFullTimeSalary,
    setReturnPartnerIncome,
    setChildcareType,
    setChildcareCost,
    setDaysPerWeek,
    setCarriedOverDays,
    setHolidayUseMode,
    setShutdownDays,
    setAnnualEntitlementDays,
    setIncludeBankHolidaysInAllowance,
    setBankHolidayOverrideEnabled,
    setBankHolidayOverrideDays,
    setStretchDaysToUse,
    setReturnToWorkDate,
    setDaysOffPerWeek,
    setPatternEndDate,
    setHasReducedPattern,
  } = wizard;

  setTakeHome('4000');
  setPartnerPay('4500');
  setLeaveStartDate(new Date(2026, 7, 1, 12, 0, 0, 0));
  // Sony enhanced policy
  setPhase1Weeks('18');
  setPhase1Percent('100');
  // Return right at end of SMP for a clearer test scenario
  setPlannedReturnDate(new Date(2027, 4, 1, 12, 0, 0, 0));
  setKitDays('5');

  setSavings('8000');
  setRent('2600');
  setBills('300');
  setGroceries('250');
  setTransport('200');
  setBabyCosts('250');
  setMisc('200');

  setReturnFullTimeSalary('4000');
  setReturnPartnerIncome('4500');
  setChildcareType('Nursery');
  setChildcareCost('1450');
  setDaysPerWeek(4);

  setCarriedOverDays('17');
  setHolidayUseMode('topup');
  setShutdownDays('7');
  setAnnualEntitlementDays('25');
  setIncludeBankHolidaysInAllowance(true);
  setBankHolidayOverrideEnabled(false);
  setBankHolidayOverrideDays('');

  setStretchDaysToUse(15);

  setReturnToWorkDate(new Date(2027, 4, 1, 12, 0, 0, 0));
  setHasReducedPattern(true);
  setDaysOffPerWeek(['Fri']);
  setPatternEndDate(new Date(2027, 11, 17, 12, 0, 0, 0));
}
