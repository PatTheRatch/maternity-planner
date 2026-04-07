import { View, Text, StyleSheet, TouchableOpacity, Switch, Platform, Keyboard, Dimensions } from 'react-native';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import Slider from '@react-native-community/slider';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import WizardProgress from '../components/WizardProgress';
import WizardStepNav from '../components/WizardStepNav';
import DevFillTestDataButton from '../components/DevFillTestDataButton';
import PinnedPhaseInfoBar from '../components/PinnedPhaseInfoBar';
import InputField from '../components/InputField';
import { usePlanner } from '../context/PlannerContext';
import { fillPatrickFullScenario } from '../utils/fillSarahTestScenario';
import { countBankHolidaysInRange } from '../utils/bankHolidays';
import { addWorkingDaysSkippingHolidays, countSelectedWeekdaysExcludingHolidays, formatLongDate } from '../utils/dateMath';
import { computeExtendMode, computeTopUpMode } from '../utils/holidayCalc';
import DayBankIllustration from '../components/illustrations/DayBankIllustration';
import StretchIllustration from '../components/illustrations/StretchIllustration';
import PatternIllustration from '../components/illustrations/PatternIllustration';

const WEEKDAYS = [
  { key: 'Mon', label: 'Mon', jsDay: 1 },
  { key: 'Tue', label: 'Tue', jsDay: 2 },
  { key: 'Wed', label: 'Wed', jsDay: 3 },
  { key: 'Thu', label: 'Thu', jsDay: 4 },
  { key: 'Fri', label: 'Fri', jsDay: 5 },
];

function toInt(v) {
  const n = parseInt(String(v).replace(/[^0-9]/g, ''), 10);
  return Number.isFinite(n) ? n : 0;
}

function addDays(date, days) {
  const d = new Date(date.getTime());
  d.setDate(d.getDate() + days);
  return d;
}

function DateField({ label, value, onChange, minDate }) {
  const [open, setOpen] = useState(false);

  const display = value ? formatLongDate(value) : 'Select date';

  return (
    <View style={{ marginBottom: 20 }}>
      <Text style={styles.dateLabel}>{label}</Text>
      <TouchableOpacity style={styles.dateButton} onPress={() => setOpen(true)}>
        <Text style={styles.dateButtonText}>{display}</Text>
        <Text style={styles.calendarIcon}>📅</Text>
      </TouchableOpacity>

      {open && (
        <View>
          <DateTimePicker
            value={value || new Date()}
            mode="date"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            minimumDate={minDate}
            onChange={(event, selectedDate) => {
              if (Platform.OS !== 'ios') setOpen(false);
              if (event?.type === 'dismissed') return;
              if (!selectedDate) return;
              onChange(selectedDate);
            }}
          />
          {Platform.OS === 'ios' && (
            <TouchableOpacity style={styles.doneBtn} onPress={() => setOpen(false)}>
              <Text style={styles.doneBtnText}>Done</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
}

export default function HolidayScreen({ navigation }) {
  const wizard = usePlanner();
  const {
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
    leaveStartDate,
    plannedReturnDate,
    stretchDaysToUse,
    setStretchDaysToUse,
    returnToWorkDate,
    setReturnToWorkDate,
    hasReducedPattern,
    setHasReducedPattern,
    setDaysNeededForPattern,
    daysOffPerWeek,
    setDaysOffPerWeek,
    patternEndDate,
    setPatternEndDate,
  } = wizard;

  const [subStep, setSubStep] = useState(0);
  const animX = useRef(new Animated.Value(0)).current;
  const animOpacity = useRef(new Animated.Value(1)).current;
  const isSmallScreen = Dimensions.get('window').height < 750;
  const illustrationHeight = isSmallScreen ? 140 : 200;

  function animate(dir) {
    animOpacity.setValue(0);
    animX.setValue(dir === 1 ? 24 : -24);
    Animated.parallel([
      Animated.timing(animOpacity, { toValue: 1, duration: 250, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.timing(animX, { toValue: 0, duration: 250, easing: Easing.out(Easing.quad), useNativeDriver: true }),
    ]).start();
  }

  function goNext() {
    if (subStep < 2) {
      setSubStep((s) => s + 1);
      animate(1);
    } else {
      navigation.navigate('Summary');
    }
  }

  function goBack() {
    if (subStep > 0) {
      setSubStep((s) => s - 1);
      animate(-1);
    } else {
      if (navigation.canGoBack()) navigation.goBack();
      else navigation.navigate('Return');
    }
  }

  const stretchDaysCapped = useMemo(() => Math.max(0, Math.floor(Number(stretchDaysToUse) || 0)), [stretchDaysToUse]);

  const extendResult = useMemo(() => {
    if (holidayUseMode !== 'extend') return null;
    if (!plannedReturnDate) return null;
    return computeExtendMode({ plannedReturnDate, daysToExtend: stretchDaysCapped });
  }, [holidayUseMode, plannedReturnDate, stretchDaysCapped]);

  const topUpMaxUsable = useMemo(() => {
    // Compute max usable days independently of the slider value to avoid render loops.
    // (Extra income depends on daysToUse; maxUsable should not.)
    if (!leaveStartDate || !plannedReturnDate) return 0;
    const res = computeTopUpMode({
      leaveStartDate,
      phase1Weeks: wizard.phase1Weeks,
      plannedReturnDate,
      monthlySalary: wizard.takeHome,
      daysToUse: 0,
    });
    return res?.maxUsable ?? 0;
  }, [leaveStartDate, plannedReturnDate, wizard.phase1Weeks, wizard.takeHome]);

  const topUpResult = useMemo(() => {
    if (holidayUseMode !== 'topup') return null;
    return computeTopUpMode({
      leaveStartDate,
      phase1Weeks: wizard.phase1Weeks,
      plannedReturnDate,
      monthlySalary: wizard.takeHome,
      daysToUse: stretchDaysCapped,
    });
  }, [holidayUseMode, leaveStartDate, plannedReturnDate, stretchDaysCapped, wizard.phase1Weeks, wizard.takeHome]);

  const bankHolidayRangeEnd = useMemo(() => {
    // Bank holidays "during your leave" should always be computed across the leave period,
    // even in Top-up mode (where there's no new last day off). Uses planned return from Leave.
    if (holidayUseMode === 'extend') return extendResult?.newLastDayOff || plannedReturnDate || null;
    return plannedReturnDate || null;
  }, [extendResult?.newLastDayOff, holidayUseMode, plannedReturnDate]);

  const autoBankHolidayCount = useMemo(() => {
    if (!leaveStartDate || !bankHolidayRangeEnd) return 0;
    return countBankHolidaysInRange(leaveStartDate, bankHolidayRangeEnd);
  }, [bankHolidayRangeEnd, leaveStartDate]);

  const bankHolidayCountUsed = useMemo(() => {
    if (!bankHolidayOverrideEnabled) return autoBankHolidayCount;
    return Math.max(0, toInt(bankHolidayOverrideDays));
  }, [autoBankHolidayCount, bankHolidayOverrideDays, bankHolidayOverrideEnabled]);

  const totalDaysAvailable = useMemo(() => {
    const base = toInt(carriedOverDays) + toInt(shutdownDays) + toInt(annualEntitlementDays);
    const maybeBH = includeBankHolidaysInAllowance ? bankHolidayCountUsed : 0;
    return base + maybeBH;
  }, [annualEntitlementDays, bankHolidayCountUsed, carriedOverDays, includeBankHolidaysInAllowance, shutdownDays]);

  const sliderMax = useMemo(() => {
    if (holidayUseMode === 'extend') return totalDaysAvailable;
    return Math.min(totalDaysAvailable, topUpMaxUsable || totalDaysAvailable);
  }, [holidayUseMode, topUpMaxUsable, totalDaysAvailable]);

  // Clamp slider value down if the max shrinks.
  useEffect(() => {
    if (stretchDaysCapped > sliderMax) setStretchDaysToUse(sliderMax);
  }, [setStretchDaysToUse, sliderMax, stretchDaysCapped]);

  function handleModeChange(newMode) {
    setHolidayUseMode(newMode);
    // Always reset slider on mode switch to prevent value > max causing freezes.
    setStretchDaysToUse(0);
  }

  const daysRemainingForPattern = useMemo(() => Math.max(0, totalDaysAvailable - stretchDaysCapped), [stretchDaysCapped, totalDaysAvailable]);

  const selectedDaysJsSet = useMemo(() => {
    const set = new Set();
    for (const w of WEEKDAYS) {
      if (daysOffPerWeek.includes(w.key)) set.add(w.jsDay);
    }
    return set;
  }, [daysOffPerWeek]);

  // Suggest a default return-to-work date only if empty.
  // Never overwrite it as the slider moves.
  useEffect(() => {
    if (returnToWorkDate) return;
    if (holidayUseMode === 'extend') {
      if (!extendResult?.newReturnDate) return;
      setReturnToWorkDate(new Date(extendResult.newReturnDate.getTime()));
    } else {
      if (!plannedReturnDate) return;
      setReturnToWorkDate(new Date(plannedReturnDate.getTime()));
    }
  }, [extendResult?.newReturnDate, holidayUseMode, plannedReturnDate, returnToWorkDate, setReturnToWorkDate]);

  const daysNeededForPattern = useMemo(() => {
    if (!hasReducedPattern) return 0;
    if (!returnToWorkDate || !patternEndDate) return 0;
    if (selectedDaysJsSet.size === 0) return 0;
    return countSelectedWeekdaysExcludingHolidays(returnToWorkDate, patternEndDate, selectedDaysJsSet);
  }, [hasReducedPattern, patternEndDate, returnToWorkDate, selectedDaysJsSet]);

  // Persist the computed value in context (and force to 0 when feature is off).
  useEffect(() => {
    setDaysNeededForPattern(daysNeededForPattern);
  }, [daysNeededForPattern, setDaysNeededForPattern]);

  const daysLeftAfterPattern = useMemo(() => daysRemainingForPattern - daysNeededForPattern, [daysNeededForPattern, daysRemainingForPattern]);
  const hasEnoughDays = useMemo(() => daysNeededForPattern <= daysRemainingForPattern, [daysNeededForPattern, daysRemainingForPattern]);

  return (
    <View style={styles.container}>
      <WizardProgress currentStep={2} />
      <WizardStepNav navigation={navigation} currentRoute="Holiday" />
      <PinnedPhaseInfoBar />

      <View style={styles.subProgressRow}>
        {[0, 1, 2].map((i) => (
          <View key={i} style={[styles.dot, i === subStep ? styles.dotActive : styles.dotInactive]} />
        ))}
      </View>

      {subStep === 0 ? <DevFillTestDataButton onPress={() => fillPatrickFullScenario(wizard)} /> : null}

      <View style={{ flex: 1 }}>
        <Animated.View style={[styles.stage, { opacity: animOpacity, transform: [{ translateX: animX }] }]}>
          <KeyboardAwareScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            onScrollBeginDrag={Keyboard.dismiss}
            enableOnAndroid={true}
            extraScrollHeight={80}
            showsVerticalScrollIndicator={false}
          >
              <TouchableOpacity style={styles.backBtn} onPress={goBack}>
                <Text style={styles.backBtnText}>← Back</Text>
              </TouchableOpacity>

              {subStep === 0 ? (
                <View>
                  <View style={[styles.illustrationWrap, { height: illustrationHeight }]}>
                    <DayBankIllustration height={illustrationHeight} />
                  </View>
                  <Text style={styles.title}>How many holiday days do you have?</Text>
                  <Text style={styles.subtitle}>Check your payslip or HR system — this is your total available pot.</Text>

                  <Text style={styles.sectionLabel}>Your day bank</Text>
                  <InputField label="Carried over / unused days" prefix="" value={carriedOverDays} onChangeText={setCarriedOverDays} />
                  <InputField label="Company shutdown days" prefix="" value={shutdownDays} onChangeText={setShutdownDays} />
                  <InputField label="Annual entitlement" prefix="" value={annualEntitlementDays} onChangeText={setAnnualEntitlementDays} />

                  <View style={styles.bankHolidayHeaderRow}>
                    <Text style={styles.bankHolidayLabel}>
                      Bank holidays during your leave: {bankHolidayCountUsed} (calculated automatically)
                    </Text>
                    <TouchableOpacity onPress={() => setBankHolidayOverrideEnabled((v) => !v)}>
                      <Text style={styles.editLink}>{bankHolidayOverrideEnabled ? 'Cancel' : 'Edit'}</Text>
                    </TouchableOpacity>
                  </View>

                  {bankHolidayOverrideEnabled && (
                    <InputField
                      label="Override bank holiday days"
                      hint="If your employer treats bank holidays differently, you can override the automatic count"
                      prefix=""
                      value={bankHolidayOverrideDays}
                      onChangeText={setBankHolidayOverrideDays}
                    />
                  )}

                  <View style={styles.switchInlineRow}>
                    <Text style={styles.switchInlineLabel}>My employer adds bank holidays back to my allowance</Text>
                    <Switch
                      value={includeBankHolidaysInAllowance}
                      onValueChange={setIncludeBankHolidaysInAllowance}
                      trackColor={{ false: '#E0E0E0', true: '#185FA5' }}
                      thumbColor="#fff"
                    />
                  </View>

                  <View style={styles.metricCard}>
                    <Text style={styles.metricLabel}>Total days available</Text>
                    <Text style={styles.metricValue}>{totalDaysAvailable}</Text>
                    <Text style={styles.metricBreakdown}>
                      {toInt(carriedOverDays)} carried over + {toInt(shutdownDays)} shutdown + {toInt(annualEntitlementDays)} entitlement
                      {includeBankHolidaysInAllowance ? ` + ${bankHolidayCountUsed} bank holidays` : ''}
                    </Text>
                  </View>
                </View>
              ) : null}

              {subStep === 1 ? (
                <View>
                  <View style={[styles.illustrationWrap, { height: illustrationHeight }]}>
                    <StretchIllustration height={illustrationHeight} />
                  </View>
                  <Text style={styles.title}>How do you want to use your days?</Text>
                  <Text style={styles.subtitle}>You can extend your leave or boost your income during SMP — your choice.</Text>

                  <Text style={styles.sectionLabel}>Stretch your leave</Text>
                  <Text style={styles.stretchHint}>
                    Leave start and planned return come from the Leave step — the same dates are used here for bank holidays, SMP top-up, and extending your leave.
                  </Text>

                  <Text style={styles.optionLabel}>How do you want to use your holiday?</Text>
                  <View style={styles.radioGroup}>
                    <TouchableOpacity
                      activeOpacity={0.7}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      style={[styles.radioRow, holidayUseMode === 'extend' ? styles.radioRowSelected : null]}
                      onPressIn={() => handleModeChange('extend')}
                      onPress={() => handleModeChange('extend')}
                    >
                      <View style={[styles.radioOuter, holidayUseMode === 'extend' ? styles.radioOuterSelected : null]}>
                        {holidayUseMode === 'extend' ? <View style={styles.radioInner} /> : null}
                      </View>
                      <View style={styles.radioTextCol}>
                        <Text style={styles.radioTitle}>Extend my return date</Text>
                        <Text style={styles.radioHint}>Tag days onto the end of your leave to come back later</Text>
                      </View>
                    </TouchableOpacity>

                    <TouchableOpacity
                      activeOpacity={0.7}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      style={[styles.radioRow, holidayUseMode === 'topup' ? styles.radioRowSelected : null]}
                      onPressIn={() => handleModeChange('topup')}
                      onPress={() => handleModeChange('topup')}
                    >
                      <View style={[styles.radioOuter, holidayUseMode === 'topup' ? styles.radioOuterSelected : null]}>
                        {holidayUseMode === 'topup' ? <View style={styles.radioInner} /> : null}
                      </View>
                      <View style={styles.radioTextCol}>
                        <Text style={styles.radioTitle}>Top up my pay</Text>
                        <Text style={styles.radioHint}>Use days to replace SMP with full pay — same return date, better income</Text>
                      </View>
                    </TouchableOpacity>
                  </View>

                  <Text style={styles.sliderLabel}>
                    {holidayUseMode === 'extend' ? 'Days to add onto the end of your leave' : 'Days to use during your SMP period'}
                  </Text>
                  <Text style={styles.sliderHint}>
                    {holidayUseMode === 'extend'
                      ? 'Drag to choose how many of your saved days you want to use before returning to work'
                      : 'Drag to choose how many saved days you want to use to replace SMP with full pay'}
                  </Text>
                  <View style={styles.sliderValueRow}>
                    <Text style={styles.sliderValue}>{stretchDaysCapped} days</Text>
                    <Text style={styles.sliderValueMuted}>
                      Max {sliderMax}
                    </Text>
                  </View>
                  <Slider
                    key={holidayUseMode}
                    minimumValue={0}
                    maximumValue={Math.max(0, sliderMax)}
                    step={1}
                    value={Math.min(stretchDaysCapped, Math.max(0, sliderMax))}
                    onSlidingStart={() => Keyboard.dismiss()}
                    onValueChange={setStretchDaysToUse}
                    minimumTrackTintColor="#185FA5"
                    maximumTrackTintColor="#E0E0E0"
                    thumbTintColor="#185FA5"
                  />

                  {holidayUseMode === 'extend' && plannedReturnDate && (
                    <View style={styles.resultCard}>
                      <Text style={styles.resultLabel}>New last day off</Text>
                      <Text style={styles.resultValue}>{extendResult?.newLastDayOff ? formatLongDate(extendResult.newLastDayOff) : '—'}</Text>
                      <Text style={styles.resultLabel}>Return to work date</Text>
                      <Text style={styles.resultValue}>{extendResult?.newReturnDate ? formatLongDate(extendResult.newReturnDate) : '—'}</Text>
                      <Text style={styles.resultLabel}>Days remaining for your return pattern</Text>
                      <Text style={styles.resultValue}>{daysRemainingForPattern}</Text>
                    </View>
                  )}

                  {holidayUseMode === 'topup' && topUpResult ? (
                    <View style={styles.sliderResultWrap}>
                      {stretchDaysCapped > 0 ? (
                        <View style={styles.sliderMetrics}>
                          <View style={styles.sliderMetricRow}>
                            <Text style={styles.sliderMetricLabel}>Full pay days used</Text>
                            <Text style={styles.sliderMetricValue}>{topUpResult.daysUsed} days</Text>
                          </View>
                          <View style={styles.sliderMetricRow}>
                            <Text style={styles.sliderMetricLabel}>Extra income vs SMP</Text>
                            <Text style={styles.sliderMetricValuePos}>
                              +£{Math.round(topUpResult.extraIncome).toLocaleString('en-GB')}
                            </Text>
                          </View>
                        </View>
                      ) : (
                        <Text style={styles.sliderEmptyHint}>Drag the slider to see how much extra income you could get</Text>
                      )}

                      <View style={styles.usageBar}>
                        <View style={[styles.usageUsed, { flex: Math.max(0, stretchDaysCapped) }]} />
                        <View style={[styles.usageRemain, { flex: Math.max(0, totalDaysAvailable - stretchDaysCapped) }]} />
                      </View>
                      <View style={styles.usageLabels}>
                        <Text style={styles.usageText}>{stretchDaysCapped} used</Text>
                        <Text style={styles.usageText}>{Math.max(0, totalDaysAvailable - stretchDaysCapped)} remaining</Text>
                      </View>

                      <Text style={styles.returnUnchanged}>Return date unchanged: {plannedReturnDate ? formatLongDate(plannedReturnDate) : '—'}</Text>

                      <View style={styles.metricCard}>
                        <Text style={styles.metricLabel}>Days left in bank</Text>
                        <Text
                          style={[
                            styles.metricValue,
                            daysRemainingForPattern > 10 ? styles.metricGood : daysRemainingForPattern >= 5 ? styles.metricWarn : styles.metricBad,
                          ]}
                        >
                          {daysRemainingForPattern}
                        </Text>
                      </View>
                    </View>
                  ) : null}
                </View>
              ) : null}

              {subStep === 2 ? (
                <View>
                  <View style={[styles.illustrationWrap, { height: isSmallScreen ? 140 : 180 }]}>
                    <PatternIllustration height={isSmallScreen ? 140 : 180} />
                  </View>
                  <Text style={styles.title}>Planning a reduced pattern?</Text>
                  <Text style={styles.subtitle}>Use holiday days to take a regular day off each week when you return.</Text>

                  <View style={styles.sectionDivider} />
                  <Text style={styles.sectionLabel}>Reduced pattern on return</Text>
                  <View style={styles.switchInlineRow}>
                    <Text style={styles.switchInlineLabel}>I plan to work a reduced pattern when I return</Text>
                    <Switch
                      value={hasReducedPattern}
                      onValueChange={(v) => {
                        setHasReducedPattern(v);
                        if (!v) setDaysNeededForPattern(0);
                      }}
                      trackColor={{ false: '#E0E0E0', true: '#185FA5' }}
                      thumbColor="#fff"
                    />
                  </View>

                  {!hasReducedPattern ? (
                    <Text style={styles.reducedHint}>
                      Turn this on if you plan to use holiday days to work fewer days per week when you return.
                    </Text>
                  ) : null}

                  {hasReducedPattern ? (
                    <View>
                      <DateField
                        label="Return to work date"
                        value={returnToWorkDate}
                        onChange={setReturnToWorkDate}
                        minDate={extendResult?.newLastDayOff ? addDays(extendResult.newLastDayOff, 1) : undefined}
                      />

                      <Text style={styles.optionLabel}>Which days off per week</Text>
                      <View style={styles.optionRow}>
                        {WEEKDAYS.map((w) => {
                          const active = daysOffPerWeek.includes(w.key);
                          return (
                            <TouchableOpacity
                              key={w.key}
                              style={[styles.optionBtn, active ? styles.optionBtnActive : styles.optionBtnInactive]}
                              onPress={() => {
                                setDaysOffPerWeek((prev) => (prev.includes(w.key) ? prev.filter((d) => d !== w.key) : [...prev, w.key]));
                              }}
                            >
                              <Text style={[styles.optionBtnText, active ? styles.optionBtnTextActive : styles.optionBtnTextInactive]}>{w.label}</Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>

                      <DateField
                        label="Last day of this pattern"
                        value={patternEndDate}
                        onChange={setPatternEndDate}
                        minDate={returnToWorkDate || undefined}
                      />

                      {returnToWorkDate && patternEndDate && selectedDaysJsSet.size > 0 && (
                        <View style={styles.resultCard}>
                          <Text style={styles.resultLabel}>Days needed for pattern</Text>
                          <Text style={styles.resultValue}>{daysNeededForPattern}</Text>
                          <Text style={styles.resultLabel}>Days available</Text>
                          <Text style={styles.resultValue}>{daysRemainingForPattern}</Text>
                          <Text style={styles.resultLabel}>Days left in bank after</Text>
                          <Text style={styles.resultValue}>{daysLeftAfterPattern}</Text>
                          <Text style={styles.resultLabel}>Verdict</Text>
                          <Text style={[styles.resultValue, { color: hasEnoughDays ? '#1D9E75' : '#c0392b' }]}>
                            {hasEnoughDays
                              ? `Yes, you have enough — ${Math.max(0, daysLeftAfterPattern)} days to spare`
                              : `Not enough days — you are ${Math.abs(daysLeftAfterPattern)} days short`}
                          </Text>
                        </View>
                      )}
                    </View>
                  ) : null}
                </View>
              ) : null}
          </KeyboardAwareScrollView>
        </Animated.View>

        <View style={styles.bottomBar}>
          <TouchableOpacity style={styles.nextBtn} onPress={goNext}>
            <Text style={styles.nextBtnText}>Next: Summary →</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  scrollContent: { paddingHorizontal: 24, paddingBottom: 48, flexGrow: 1 },
  stage: { flex: 1 },
  subProgressRow: { flexDirection: 'row', justifyContent: 'center', gap: 8, paddingBottom: 6 },
  dot: { width: 16, height: 16, borderRadius: 8 },
  dotActive: { backgroundColor: '#185FA5' },
  dotInactive: { borderWidth: 1.5, borderColor: '#ccc', backgroundColor: 'transparent' },
  illustrationWrap: { alignItems: 'center', justifyContent: 'center', marginTop: 6, marginBottom: 6 },
  backBtn: { alignSelf: 'flex-start', marginTop: 8, marginBottom: 12 },
  backBtnText: { color: '#185FA5', fontSize: 16, fontWeight: '500' },
  title: { fontSize: 22, fontWeight: '500', marginTop: 12, marginBottom: 8 },
  subtitle: { fontSize: 15, color: '#888', marginBottom: 24 },
  stretchHint: { fontSize: 13, color: '#888', marginBottom: 20, lineHeight: 18 },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: '#888',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: 16,
    marginTop: 8,
  },
  optionLabel: { fontSize: 13, color: '#888', marginBottom: 10 },
  optionRow: { flexDirection: 'row', gap: 10, marginBottom: 20, flexWrap: 'wrap' },
  optionBtn: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 0.5,
    borderColor: '#ccc',
  },
  optionBtnActive: { backgroundColor: '#185FA5', borderColor: '#185FA5' },
  optionBtnInactive: { backgroundColor: '#fff' },
  optionBtnText: { fontSize: 14, fontWeight: '500' },
  optionBtnTextActive: { color: '#fff' },
  optionBtnTextInactive: { color: '#1a1a1a' },
  modeHint: { fontSize: 12, color: '#888', marginTop: 6, maxWidth: 220 },
  resultCard: { backgroundColor: '#f7f7f7', borderRadius: 12, padding: 16, marginTop: 8, marginBottom: 24 },
  resultLabel: { fontSize: 13, color: '#888', marginBottom: 2 },
  resultValue: { fontSize: 22, fontWeight: '500', marginBottom: 12 },
  bottomBar: { paddingHorizontal: 24, paddingBottom: 36, paddingTop: 12, backgroundColor: '#fff', borderTopWidth: 0.5, borderTopColor: '#e0e0e0' },
  nextBtn: { backgroundColor: '#185FA5', borderRadius: 12, padding: 16, alignItems: 'center' },
  nextBtnText: { color: '#fff', fontSize: 16, fontWeight: '500' },
  bankHolidayHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  bankHolidayLabel: { fontSize: 13, color: '#888', flex: 1, paddingRight: 12 },
  editLink: { color: '#185FA5', fontSize: 14, fontWeight: '500' },
  switchInlineRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24, marginTop: 4 },
  switchInlineLabel: { fontSize: 13, color: '#888', paddingRight: 12, flex: 1 },

  dateLabel: { fontSize: 15, fontWeight: '500', marginBottom: 6, color: '#1a1a1a' },
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 0.5,
    borderColor: '#ccc',
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 48,
  },
  dateButtonText: { fontSize: 16, color: '#1a1a1a' },
  calendarIcon: { fontSize: 18, color: '#888' },
  doneBtn: { alignSelf: 'flex-end', marginTop: 8, marginBottom: 12 },
  doneBtnText: { color: '#185FA5', fontSize: 16, fontWeight: '500' },

  sliderLabel: { fontSize: 15, fontWeight: '500', marginBottom: 4, color: '#1a1a1a' },
  sliderHint: { fontSize: 13, color: '#888', marginBottom: 10 },
  sliderValueRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  sliderValue: { fontSize: 14, fontWeight: '500', color: '#1a1a1a' },
  sliderValueMuted: { fontSize: 13, color: '#888' },

  metricCard: { backgroundColor: '#f7f7f7', borderRadius: 12, padding: 16, marginTop: 8, marginBottom: 24 },
  metricLabel: { fontSize: 12, color: '#888', letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 6, fontWeight: '500' },
  metricValue: { fontSize: 28, fontWeight: '500', color: '#1a1a1a', marginBottom: 6 },
  metricBreakdown: { fontSize: 12, color: '#888' },
  metricGood: { color: '#1D9E75' },
  metricWarn: { color: '#BA7517' },
  metricBad: { color: '#c0392b' },

  radioGroup: { marginBottom: 16 },
  radioRow: { flexDirection: 'row', gap: 12, padding: 12, borderRadius: 10, borderWidth: 0.5, borderColor: '#E0E0E0', marginBottom: 10 },
  radioRowSelected: { backgroundColor: '#f0f5ff', borderColor: '#D6E4FF' },
  radioOuter: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: '#ccc', alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  radioOuterSelected: { borderColor: '#185FA5' },
  radioInner: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#185FA5' },
  radioTextCol: { flex: 1 },
  radioTitle: { fontSize: 15, fontWeight: '500', color: '#1a1a1a', marginBottom: 2 },
  radioHint: { fontSize: 13, color: '#888', lineHeight: 18 },

  sliderResultWrap: { marginTop: 12, marginBottom: 24 },
  sliderMetrics: { marginBottom: 10 },
  sliderMetricRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  sliderMetricLabel: { fontSize: 13, color: '#888' },
  sliderMetricValue: { fontSize: 14, fontWeight: '500', color: '#1a1a1a' },
  sliderMetricValuePos: { fontSize: 16, fontWeight: '700', color: '#1D9E75' },
  sliderEmptyHint: { fontSize: 13, color: '#888', marginBottom: 10 },
  usageBar: { height: 6, borderRadius: 3, overflow: 'hidden', flexDirection: 'row', backgroundColor: '#E0E0E0', marginBottom: 6 },
  usageUsed: { backgroundColor: '#185FA5' },
  usageRemain: { backgroundColor: '#E0E0E0' },
  usageLabels: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  usageText: { fontSize: 11, color: '#888' },
  returnUnchanged: { fontSize: 13, color: '#888', marginBottom: 12 },

  sectionDivider: { height: 1, backgroundColor: '#E0E0E0', marginTop: 6, marginBottom: 10 },
  reducedHint: { fontSize: 13, color: '#888', marginTop: -10, marginBottom: 12 },
});