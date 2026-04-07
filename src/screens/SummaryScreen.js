import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  LayoutAnimation,
  Platform,
  UIManager,
  Modal,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useMemo, useState, useCallback } from 'react';
import DateTimePicker from '@react-native-community/datetimepicker';
import WizardProgress from '../components/WizardProgress';
import WizardStepNav from '../components/WizardStepNav';
import DevFillTestDataButton from '../components/DevFillTestDataButton';
import PinnedPhaseInfoBar from '../components/PinnedPhaseInfoBar';
import LeaveTimeline from '../components/LeaveTimeline';
import { usePlanner } from '../context/PlannerContext';
import { fillPatrickFullScenario } from '../utils/fillSarahTestScenario';
import { countSelectedWeekdaysExcludingHolidays, formatLongDate } from '../utils/dateMath';
import {
  computeActualLeavePhases,
  computeMaxPhaseBoundaries,
  formatGBP,
  formatLeaveDuration,
  monthYear,
  simulateSavingsToReturn,
  SMP_MONTHLY_EQUIV,
} from '../utils/leaveCalc';
import { applyHolidayExtensionToSavings, calculateMonthlyNet, computeHolidayExtension, computeSmpTopUpExtra } from '../utils/summaryCalc';
import { buildMaternityAdvicePrompt } from '../utils/maternityAdvicePrompt';
import { fetchClaudeAdvice } from '../utils/anthropicAdvice';

export default function SummaryScreen({ navigation }) {
  const wizard = usePlanner();
  const { setPlannedReturnDate } = wizard;
  const [budgetOpen, setBudgetOpen] = useState(false);
  const [returnPickerOpen, setReturnPickerOpen] = useState(false);

  if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
  }

  const monthlySalary = Number(wizard.takeHome) || 0;
  const partnerMonthly = Number(wizard.partnerPay) || 0;

  const monthlyExpenses = useMemo(() => {
    const parts = [wizard.rent, wizard.bills, wizard.groceries, wizard.transport, wizard.babyCosts, wizard.misc];
    return parts.reduce((sum, v) => sum + (parseFloat(v) || 0), 0);
  }, [wizard.babyCosts, wizard.bills, wizard.groceries, wizard.misc, wizard.rent, wizard.transport]);

  const leavePhases = useMemo(() => {
    return computeActualLeavePhases({
      leaveStartDate: wizard.leaveStartDate,
      plannedReturnDate: wizard.plannedReturnDate,
      monthlySalary,
      partnerIncome: Number(wizard.partnerPay) || 0,
      kitDayValue: wizard.kitDayValue || 0,
      phase1Weeks: wizard.phase1Weeks,
      phase1Percent: wizard.phase1Percent,
    });
  }, [
    monthlySalary,
    wizard.kitDayValue,
    wizard.leaveStartDate,
    wizard.partnerPay,
    wizard.phase1Percent,
    wizard.phase1Weeks,
    wizard.plannedReturnDate,
  ]);

  const maxBounds = useMemo(() => computeMaxPhaseBoundaries({ leaveStartDate: wizard.leaveStartDate, phase1Weeks: wizard.phase1Weeks }), [wizard.leaveStartDate, wizard.phase1Weeks]);

  const savingsSim = useMemo(() => {
    return simulateSavingsToReturn({
      leaveStartDate: wizard.leaveStartDate,
      plannedReturnDate: wizard.plannedReturnDate,
      actualPhases: leavePhases,
      monthlyExpenses,
      startingSavings: Number(wizard.savings) || 0,
    });
  }, [leavePhases, monthlyExpenses, wizard.leaveStartDate, wizard.plannedReturnDate, wizard.savings]);

  const holidayExtension = useMemo(() => {
    if (wizard.holidayUseMode !== 'extend') return null;
    return computeHolidayExtension({
      plannedReturnDate: wizard.plannedReturnDate,
      extensionWorkingDays: wizard.stretchDaysToUse,
    });
  }, [wizard.holidayUseMode, wizard.plannedReturnDate, wizard.stretchDaysToUse]);

  const smpTopUp = useMemo(() => {
    if (wizard.holidayUseMode !== 'topup') return { daysUsed: 0, extraIncome: 0, smpWindow: null };
    return computeSmpTopUpExtra({
      leaveStartDate: wizard.leaveStartDate,
      phase1Weeks: wizard.phase1Weeks,
      plannedReturnDate: wizard.plannedReturnDate,
      monthlySalary,
      daysToUse: wizard.stretchDaysToUse,
    });
  }, [monthlySalary, wizard.holidayUseMode, wizard.leaveStartDate, wizard.phase1Weeks, wizard.plannedReturnDate, wizard.stretchDaysToUse]);

  const savingsWithHoliday = useMemo(() => {
    // Mode A: add extension full-pay effect
    if (holidayExtension) {
      const ext = applyHolidayExtensionToSavings({
        startingSavings: savingsSim.endingSavings,
        monthlySalary,
        monthlyExpenses,
        extensionWorkingDays: holidayExtension.workingDays,
      });
      return {
        ...savingsSim,
        endingSavings: ext.endingSavings,
        totalUsed: savingsSim.totalUsed + ext.totalUsedDelta,
      };
    }

    // Mode B: top-up improves income during SMP, so savings used reduces by that extra income (unless they were surplus already).
    if (smpTopUp.extraIncome > 0) {
      const endingSavings = (savingsSim.endingSavings || 0) + smpTopUp.extraIncome;
      const totalUsed = Math.max(0, (Number(wizard.savings) || 0) - endingSavings);
      return { ...savingsSim, endingSavings, totalUsed };
    }

    return savingsSim;
  }, [holidayExtension, monthlyExpenses, monthlySalary, savingsSim, smpTopUp.extraIncome, wizard.savings]);

  const totalLeaveDays = useMemo(() => {
    if (!wizard.leaveStartDate || !wizard.plannedReturnDate) return 0;
    const start = new Date(wizard.leaveStartDate.getTime());
    start.setHours(12, 0, 0, 0);
    const ret = new Date(wizard.plannedReturnDate.getTime());
    ret.setHours(12, 0, 0, 0);
    const end = new Date(ret.getTime());
    end.setDate(end.getDate() - 1);
    if (end < start) return 0;
    return Math.floor((end.getTime() - start.getTime()) / (24 * 60 * 60 * 1000)) + 1;
  }, [wizard.leaveStartDate, wizard.plannedReturnDate]);

  const leaveDuration = useMemo(() => formatLeaveDuration(totalLeaveDays), [totalLeaveDays]);

  const returnMarkerPct = useMemo(() => {
    const maternityDays = leavePhases.reduce((sum, p) => sum + (p.daysTaken || 0), 0);
    const extDays = holidayExtension?.workingDays || 0;
    const denom = maternityDays + extDays;
    if (!denom) return 1;
    return maternityDays / denom;
  }, [holidayExtension?.workingDays, leavePhases]);

  const holidayDaysRemaining = useMemo(() => {
    const dayBankBase =
      (parseInt(wizard.carriedOverDays || 0, 10) || 0) +
      (parseInt(wizard.shutdownDays || 0, 10) || 0) +
      (parseInt(wizard.annualEntitlementDays || 0, 10) || 0);
    // Bank holidays are optional in day bank; HolidayScreen calculates the final total, but we mirror its formula.
    // Here we treat bank holiday count as 0 if unknown; the Holiday screen shows the computed value live.
    const total = dayBankBase; // conservative for summary
    return Math.max(0, total - (Number(wizard.stretchDaysToUse) || 0));
  }, [wizard.annualEntitlementDays, wizard.carriedOverDays, wizard.shutdownDays, wizard.stretchDaysToUse]);

  const selectedOffDaysSet = useMemo(() => {
    const map = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5 };
    const set = new Set();
    for (const k of wizard.daysOffPerWeek || []) {
      if (map[k]) set.add(map[k]);
    }
    return set;
  }, [wizard.daysOffPerWeek]);

  const patternDaysNeeded = useMemo(() => {
    if (!wizard.hasReducedPattern) return 0;
    if (!wizard.returnToWorkDate || !wizard.patternEndDate) return 0;
    return countSelectedWeekdaysExcludingHolidays(wizard.returnToWorkDate, wizard.patternEndDate, selectedOffDaysSet);
  }, [selectedOffDaysSet, wizard.hasReducedPattern, wizard.patternEndDate, wizard.returnToWorkDate]);

  const patternDaysLeft = holidayDaysRemaining - patternDaysNeeded;

  const returnRatio = wizard.daysPerWeek === 4 ? 0.8 : wizard.daysPerWeek === 3 ? 0.6 : 1;
  const returnAdjustedSalary = (Number(wizard.returnFullTimeSalary) || 0) * returnRatio;
  const expensesObj = useMemo(
    () => ({
      rent: parseFloat(wizard.rent) || 0,
      bills: parseFloat(wizard.bills) || 0,
      groceries: parseFloat(wizard.groceries) || 0,
      transport: parseFloat(wizard.transport) || 0,
      babyCosts: parseFloat(wizard.babyCosts) || 0,
      misc: parseFloat(wizard.misc) || 0,
    }),
    [wizard.babyCosts, wizard.bills, wizard.groceries, wizard.misc, wizard.rent, wizard.transport]
  );

  const returnMonthlyNet = useMemo(() => {
    return calculateMonthlyNet(
      returnAdjustedSalary,
      Number(wizard.returnPartnerIncome) || 0,
      Number(wizard.childcareCost) || 0,
      expensesObj
    );
  }, [expensesObj, returnAdjustedSalary, wizard.childcareCost, wizard.returnPartnerIncome]);

  const enhancedPhase = useMemo(() => leavePhases.find((p) => p.key === 'phase1') || null, [leavePhases]);
  const enhancedNet = useMemo(() => (enhancedPhase ? (enhancedPhase.monthlyIncome || 0) - monthlyExpenses : 0), [enhancedPhase, monthlyExpenses]);
  const deltaVsEnhancedNet = useMemo(() => returnMonthlyNet.net - enhancedNet, [enhancedNet, returnMonthlyNet.net]);

  const startingSavingsNum = useMemo(() => Number(wizard.savings) || 0, [wizard.savings]);

  const verdictTone = useMemo(() => {
    if (savingsWithHoliday.runOutDate) return 'bad';
    if (leavePhases.some((p) => (p.monthlyIncome || 0) - monthlyExpenses < 0)) return 'warn';
    return 'good';
  }, [leavePhases, monthlyExpenses, savingsWithHoliday.runOutDate]);

  const verdictText = useMemo(() => {
    const startSv = startingSavingsNum;
    const endSv = savingsWithHoliday.endingSavings;
    const delta = endSv - startSv;

    if (verdictTone === 'good') {
      if (endSv < 0) {
        return 'Review your plan — the model suggests savings may go negative before return.';
      }
      if (delta > 0) {
        return "You're in great shape — your savings grow during leave and you return financially comfortable.";
      }
      if (delta < 0) {
        return `You still return with savings (${formatGBP(endSv)}), but you used about ${formatGBP(
          Math.abs(delta)
        )} of your ${formatGBP(startSv)} starting balance during leave — income did not fully cover outgoings over the whole period.`;
      }
      return "You're in solid shape — your savings end at about the same level when you return.";
    }
    if (verdictTone === 'warn') {
      const dropMonth = wizard.phase2StartDate ? wizard.phase2StartDate.toLocaleDateString('en-GB', { month: 'long' }) : 'the point your pay drops';
      if (delta < 0 && endSv >= 0) {
        return `Monthly income dips below expenses in at least one stretch — you're drawing on savings by about ${formatGBP(
          Math.abs(delta)
        )} overall. Keep an eye on ${dropMonth} when pay drops.`;
      }
      return `Your savings take a hit during SMP but you stay afloat. Keep an eye on ${dropMonth} when pay drops.`;
    }
    if (savingsWithHoliday.runOutDate) {
      return `Your savings run out around ${monthYear(savingsWithHoliday.runOutDate)}. Consider returning earlier or reducing expenses.`;
    }
    return 'Review your plan — your budget may need adjusting.';
  }, [savingsWithHoliday.endingSavings, savingsWithHoliday.runOutDate, startingSavingsNum, verdictTone, wizard.phase2StartDate]);

  const adviceContext = useMemo(
    () => ({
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
    }),
    [
      holidayDaysRemaining,
      holidayExtension,
      leaveDuration,
      leavePhases,
      monthlyExpenses,
      returnMonthlyNet,
      savingsWithHoliday,
      smpTopUp,
      startingSavingsNum,
      totalLeaveDays,
      verdictTone,
    ]
  );

  const [adviceVisible, setAdviceVisible] = useState(false);
  const [adviceLoading, setAdviceLoading] = useState(false);
  const [adviceBody, setAdviceBody] = useState('');
  const [adviceErr, setAdviceErr] = useState(null);

  const handleOpenAdvice = useCallback(async () => {
    setAdviceVisible(true);
    setAdviceLoading(true);
    setAdviceBody('');
    setAdviceErr(null);
    try {
      const prompt = buildMaternityAdvicePrompt({ wizard, derived: adviceContext });
      const text = await fetchClaudeAdvice(prompt);
      setAdviceBody(text);
    } catch (e) {
      const msg = e?.message || 'Could not load advice.';
      setAdviceErr(msg);
      Alert.alert('Could not get advice', msg);
    } finally {
      setAdviceLoading(false);
    }
  }, [wizard, adviceContext]);

  const verdictBgStyle = useMemo(() => {
    if (verdictTone === 'good') return styles.verdictGood;
    if (verdictTone === 'warn') return styles.verdictWarn;
    return styles.verdictBad;
  }, [verdictTone]);

  const timelinePhases = useMemo(() => {
    return leavePhases.map((p) => ({
      key: p.key,
      kind: p.key === 'phase1' ? 'full' : p.key === 'phase2' ? 'smp' : 'unpaid',
      name: p.key === 'phase1' ? 'Full pay' : p.key === 'phase2' ? 'SMP' : 'Unpaid',
      start: p.start,
      end: p.end,
      weeks: Math.max(1, Math.round((p.daysTaken || 0) / 7)),
      monthlyIncomeLabel: `${formatGBP(p.monthlyIncome)}/mo`,
      durationLabel: `${Math.round((p.daysTaken || 0) / 7)} weeks`,
    }));
  }, [leavePhases]);

  const holidayExtensionBlock = useMemo(() => {
    if (!holidayExtension?.start || !holidayExtension?.end) return null;
    return {
      key: 'holiday',
      kind: 'holiday',
      name: 'Holiday extension',
      start: holidayExtension.start,
      end: holidayExtension.end,
      weeks: Math.max(1, Math.round((holidayExtension.workingDays || 0) / 5)),
      monthlyIncomeLabel: `${formatGBP(monthlySalary)}/mo`,
      durationLabel: `${holidayExtension.workingDays} days`,
    };
  }, [holidayExtension?.end, holidayExtension?.start, holidayExtension?.workingDays, monthlySalary]);

  const smpBadge = useMemo(() => {
    if (wizard.holidayUseMode !== 'topup') return null;
    if (!smpTopUp.daysUsed) return null;
    return `+${smpTopUp.daysUsed} full-pay days`;
  }, [smpTopUp.daysUsed, wizard.holidayUseMode]);

  return (
    <View style={styles.container}>
      <WizardProgress currentStep={3} />
      <WizardStepNav navigation={navigation} currentRoute="Summary" />
      <DevFillTestDataButton onPress={() => fillPatrickFullScenario(wizard)} />
      <PinnedPhaseInfoBar />
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('Holiday'))}
        >
          <Text style={styles.backBtnText}>← Back</Text>
        </TouchableOpacity>

        <Text style={styles.title}>Summary</Text>

        <View style={styles.adjustCard}>
          <Text style={styles.adjustLabel}>Planned return date</Text>
          <Text style={styles.adjustHint}>Change this to see the timeline and budget update — same as on Leave.</Text>
          <TouchableOpacity style={styles.adjustDateBtn} onPress={() => setReturnPickerOpen(true)}>
            <Text style={styles.adjustDateText}>{wizard.plannedReturnDate ? formatLongDate(wizard.plannedReturnDate) : 'Select date'}</Text>
            <Text style={styles.adjustDateIcon}>📅</Text>
          </TouchableOpacity>
          {returnPickerOpen ? (
            <View style={styles.pickerWrap}>
              <DateTimePicker
                value={wizard.plannedReturnDate || maxBounds?.phase1?.end || new Date()}
                mode="date"
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                minimumDate={wizard.leaveStartDate || undefined}
                onChange={(event, selectedDate) => {
                  if (Platform.OS !== 'ios') setReturnPickerOpen(false);
                  if (event?.type === 'dismissed') return;
                  if (!selectedDate) return;
                  const d = new Date(selectedDate.getTime());
                  d.setHours(12, 0, 0, 0);
                  setPlannedReturnDate(d);
                }}
              />
              {Platform.OS === 'ios' ? (
                <TouchableOpacity style={styles.returnPickerDone} onPress={() => setReturnPickerOpen(false)}>
                  <Text style={styles.returnPickerDoneText}>Done</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          ) : null}
        </View>

        <View style={[styles.verdictCard, verdictBgStyle]}>
          <Text style={styles.verdictLabel}>Savings remaining when you return</Text>
          <Text style={styles.verdictValue}>{formatGBP(savingsWithHoliday.endingSavings)}</Text>
          <Text style={styles.verdictSentence}>{verdictText}</Text>
        </View>

        <TouchableOpacity style={styles.adviceBtn} onPress={handleOpenAdvice} activeOpacity={0.85}>
          <Text style={styles.adviceBtnText}>Get AI advice</Text>
          <Text style={styles.adviceBtnHint}>Uses Claude — add EXPO_PUBLIC_ANTHROPIC_API_KEY in .env</Text>
        </TouchableOpacity>

        <Text style={styles.sectionHead}>Visual timeline</Text>
        <LeaveTimeline phases={timelinePhases} holidayExtension={holidayExtensionBlock} returnMarkerPct={returnMarkerPct} smpTopUpBadgeText={smpBadge} />

        <Text style={styles.sectionHead}>Decision points</Text>
        <View style={[styles.dpCard, styles.dpAmber]}>
          <View style={styles.dpIconAmber}>
            <Text style={styles.dpIconText}>↓</Text>
          </View>
          <View style={styles.dpBody}>
            <Text style={styles.dpTitle}>Pay drops on {wizard.phase2StartDate ? formatLongDate(wizard.phase2StartDate) : '—'}</Text>
            <Text style={styles.dpText}>
              Your monthly income falls from {enhancedPhase ? formatGBP(enhancedPhase.monthlyIncome) : '—'} to{' '}
              {leavePhases.find((p) => p.key === 'phase2') ? formatGBP(leavePhases.find((p) => p.key === 'phase2').monthlyIncome) : '—'}.
            </Text>
            <Text style={styles.dpText}>
              Surplus changes from {formatGBP(enhancedNet)} to {formatGBP((leavePhases.find((p) => p.key === 'phase2')?.monthlyIncome || 0) - monthlyExpenses)}/month.
            </Text>
            <Text
              style={[
                styles.dpNote,
                {
                  color:
                    (leavePhases.find((p) => p.key === 'phase2')?.monthlyIncome || 0) - monthlyExpenses >= 0 ? '#BA7517' : '#c0392b',
                },
              ]}
            >
              {(leavePhases.find((p) => p.key === 'phase2')?.monthlyIncome || 0) - monthlyExpenses >= 0
                ? 'You stay in surplus — partner income covers the gap'
                : `You'll need ${formatGBP(
                    Math.abs((leavePhases.find((p) => p.key === 'phase2')?.monthlyIncome || 0) - monthlyExpenses)
                  )}/month from savings from this point`}
            </Text>
          </View>
        </View>

        <View style={[styles.dpCard, styles.dpBlue]}>
          <View style={styles.dpIconBlue}>
            <Text style={styles.dpIconText}>▦</Text>
          </View>
          <View style={styles.dpBody}>
            <Text style={styles.dpTitle}>You return on {wizard.plannedReturnDate ? formatLongDate(wizard.plannedReturnDate) : '—'}</Text>
            <Text style={styles.dpText}>
              After {leaveDuration.months} months {leaveDuration.weeks} weeks off.
            </Text>
            <Text style={styles.dpNote}>
              {maxBounds?.phase2?.start && wizard.plannedReturnDate && wizard.plannedReturnDate >= maxBounds.phase2.start
                ? "You're returning during SMP — before unpaid period starts. Good call."
                : "You're returning within your full pay period — no income drop before you go back."}
              {wizard.holidayUseMode === 'topup' && smpTopUp.daysUsed
                ? ` You've used ${smpTopUp.daysUsed} holiday days to boost income during SMP — worth +${formatGBP(smpTopUp.extraIncome)}.`
                : ''}
            </Text>
          </View>
        </View>

        <View style={[styles.dpCard, styles.dpGreen]}>
          <View style={styles.dpIconGreen}>
            <Text style={styles.dpIconText}>▣</Text>
          </View>
          <View style={styles.dpBody}>
            <Text style={styles.dpTitle}>Household left over: {formatGBP(returnMonthlyNet.net)}/month</Text>
            <Text style={styles.dpText}>
              Returning {wizard.daysPerWeek === 5 ? 'full time' : `${wizard.daysPerWeek} days/week`} with {wizard.childcareType} at{' '}
              {formatGBP(Number(wizard.childcareCost) || 0)}/mo childcare.
            </Text>
            <Text style={styles.dpNote}>
              vs during enhanced pay: {deltaVsEnhancedNet >= 0 ? '+' : '−'}
              {formatGBP(Math.abs(deltaVsEnhancedNet))}/month
              {wizard.hasReducedPattern && wizard.patternEndDate
                ? ` · ${patternDaysNeeded} holiday days cover your pattern until ${formatLongDate(wizard.patternEndDate)}.`
                : ''}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.collapseHead}
          onPress={() => {
            LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
            setBudgetOpen((v) => !v);
          }}
        >
          <Text style={styles.collapseText}>Budget breakdown</Text>
          <Text style={styles.collapseText}>{budgetOpen ? '▲' : '▼'}</Text>
        </TouchableOpacity>
        {budgetOpen ? (
          <View style={styles.resultCard}>
            {leavePhases.map((p) => {
              const surplus = (p.monthlyIncome || 0) - monthlyExpenses;
              return (
                <View key={`budget-${p.key}`} style={styles.budgetRow}>
                  <Text style={styles.resultLabel}>{p.label}</Text>
                  <Text style={styles.smallRow}>Monthly income: {formatGBP(p.monthlyIncome)}</Text>
                  <Text style={styles.smallRow}>Monthly expenses: {formatGBP(monthlyExpenses)}</Text>
                  <Text style={[styles.smallRow, { color: surplus >= 0 ? '#1D9E75' : '#c0392b', fontWeight: '500' }]}>
                    Monthly {surplus >= 0 ? 'surplus' : 'shortfall'}: {formatGBP(Math.abs(surplus))}
                  </Text>
                </View>
              );
            })}
            <Text style={styles.resultLabel}>Total savings used across leave</Text>
            <Text style={styles.resultValue}>{formatGBP(savingsWithHoliday.totalUsed)}</Text>
            <Text style={styles.resultLabel}>Savings remaining when you return</Text>
            <Text style={[styles.resultValue, { color: savingsWithHoliday.endingSavings >= 0 ? '#1D9E75' : '#c0392b' }]}>
              {formatGBP(savingsWithHoliday.endingSavings)}
            </Text>
          </View>
        ) : null}

        <Text style={styles.sectionHead}>Return snapshot</Text>
        <View style={styles.resultCard}>
          <View style={styles.snapRow}>
            <Text style={styles.snapLeft}>Holiday days remaining</Text>
            <Text style={styles.snapRight}>{holidayDaysRemaining} days</Text>
          </View>
          {wizard.hasReducedPattern && wizard.patternEndDate ? (
            <Text style={styles.snapSub}>
              {patternDaysNeeded} used for pattern until {formatLongDate(wizard.patternEndDate)} — {Math.max(0, holidayDaysRemaining - patternDaysNeeded)} left over
            </Text>
          ) : null}
          <View style={styles.snapDivider} />
          <View style={styles.snapRow}>
            <Text style={styles.snapLeft}>Monthly left over at return</Text>
            <Text style={styles.snapRight}>{formatGBP(returnMonthlyNet.net)}/month</Text>
          </View>
          <Text style={styles.snapSub}>
            {wizard.daysPerWeek === 5 ? 'Full time' : `${wizard.daysPerWeek} days/week`} · {wizard.childcareType} · {formatGBP(Number(wizard.childcareCost) || 0)}/mo childcare
          </Text>
        </View>

        <Text style={styles.sectionHead}>Plan at a glance</Text>
        <View style={styles.resultCard}>
          <Text style={styles.planLine}>
            Leave: {wizard.leaveStartDate ? formatLongDate(wizard.leaveStartDate) : '—'} → {wizard.plannedReturnDate ? formatLongDate(wizard.plannedReturnDate) : '—'} ({leaveDuration.months}m {leaveDuration.weeks}w).
          </Text>
          <Text style={styles.planLine}>
            Key moment: pay drops on {wizard.phase2StartDate ? formatLongDate(wizard.phase2StartDate) : '—'} and savings end at {formatGBP(savingsWithHoliday.endingSavings)}.
          </Text>
          <Text style={styles.planLine}>
            Back at work: {wizard.daysPerWeek === 5 ? 'full time' : `${wizard.daysPerWeek} days/week`} with {wizard.childcareType} — about {formatGBP(returnMonthlyNet.net)}/mo left over.
          </Text>
        </View>

        <TouchableOpacity style={styles.startOverBtn} onPress={() => navigation.navigate('Leave')}>
          <Text style={styles.startOverText}>Start over</Text>
        </TouchableOpacity>
      </ScrollView>

      <Modal visible={adviceVisible} animationType="slide" transparent onRequestClose={() => setAdviceVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>AI advice</Text>
              <TouchableOpacity onPress={() => setAdviceVisible(false)} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
                <Text style={styles.modalClose}>Close</Text>
              </TouchableOpacity>
            </View>
            {adviceLoading ? (
              <View style={styles.modalLoading}>
                <ActivityIndicator size="large" color="#185FA5" />
                <Text style={styles.modalLoadingText}>Asking Claude…</Text>
              </View>
            ) : null}
            {adviceErr && !adviceLoading ? <Text style={styles.modalErr}>{adviceErr}</Text> : null}
            {!adviceLoading ? (
              <ScrollView style={styles.modalScroll} keyboardShouldPersistTaps="handled">
                <Text style={styles.modalBody}>{adviceBody || (adviceErr ? '' : '—')}</Text>
              </ScrollView>
            ) : null}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  scroll: { paddingHorizontal: 24, paddingBottom: 48 },
  backBtn: { alignSelf: 'flex-start', marginTop: 8, marginBottom: 12 },
  backBtnText: { color: '#185FA5', fontSize: 16, fontWeight: '500' },
  title: { fontSize: 22, fontWeight: '500', marginTop: 12, marginBottom: 8 },
  adjustCard: {
    backgroundColor: '#f7f7f7',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 0.5,
    borderColor: '#e8e8e8',
  },
  adjustLabel: { fontSize: 13, fontWeight: '600', color: '#333', marginBottom: 4 },
  adjustHint: { fontSize: 12, color: '#888', marginBottom: 12, lineHeight: 17 },
  adjustDateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#fff',
    borderRadius: 10,
    borderWidth: 0.5,
    borderColor: '#ccc',
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  adjustDateText: { fontSize: 16, color: '#1a1a1a' },
  adjustDateIcon: { fontSize: 18 },
  pickerWrap: { marginTop: 8 },
  returnPickerDone: { alignSelf: 'flex-end', marginTop: 8, marginBottom: 4 },
  returnPickerDoneText: { color: '#185FA5', fontSize: 16, fontWeight: '500' },
  subtitle: { fontSize: 15, color: '#888', marginBottom: 24 },
  sectionHead: { fontSize: 12, fontWeight: '500', color: '#888', letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 12, marginTop: 18 },
  resultCard: { backgroundColor: '#f7f7f7', borderRadius: 12, padding: 16, marginTop: 8, marginBottom: 24 },
  resultLabel: { fontSize: 13, color: '#888', marginBottom: 2 },
  resultValue: { fontSize: 22, fontWeight: '500', marginBottom: 12 },
  smallRow: { fontSize: 14, color: '#1a1a1a', marginBottom: 4 },
  warningText: { marginTop: 8, fontSize: 13, color: '#c0392b' },
  planLine: { fontSize: 14, color: '#1a1a1a', marginBottom: 10, lineHeight: 20 },

  verdictCard: { borderRadius: 16, padding: 18, marginTop: 8, marginBottom: 18 },
  verdictGood: { backgroundColor: '#EAF7F1' },
  verdictWarn: { backgroundColor: '#FFF4E6' },
  verdictBad: { backgroundColor: '#FDECEC' },
  verdictLabel: { fontSize: 13, color: '#333', marginBottom: 8 },
  verdictValue: { fontSize: 32, fontWeight: '800', marginBottom: 8, color: '#111' },
  verdictSentence: { fontSize: 15, color: '#333', lineHeight: 22 },

  adviceBtn: {
    backgroundColor: '#185FA5',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    alignItems: 'center',
    marginBottom: 8,
  },
  adviceBtnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  adviceBtnHint: { color: 'rgba(255,255,255,0.85)', fontSize: 11, marginTop: 6, textAlign: 'center' },

  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    maxHeight: '88%',
    paddingBottom: Platform.OS === 'ios' ? 34 : 24,
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  modalTitle: { fontSize: 18, fontWeight: '700', color: '#111' },
  modalClose: { fontSize: 16, fontWeight: '600', color: '#185FA5' },
  modalLoading: { paddingVertical: 24, alignItems: 'center' },
  modalLoadingText: { marginTop: 12, fontSize: 14, color: '#888' },
  modalErr: { fontSize: 14, color: '#c0392b', marginBottom: 12 },
  modalScroll: { maxHeight: 480 },
  modalBody: { fontSize: 15, color: '#333', lineHeight: 22, paddingBottom: 16 },

  dpCard: { backgroundColor: '#fff', borderRadius: 16, borderWidth: 0.5, borderColor: '#E0E0E0', padding: 16, flexDirection: 'row', gap: 12, marginBottom: 12 },
  dpAmber: { borderLeftWidth: 3, borderLeftColor: '#BA7517', borderTopLeftRadius: 0, borderBottomLeftRadius: 0 },
  dpBlue: { borderLeftWidth: 3, borderLeftColor: '#185FA5', borderTopLeftRadius: 0, borderBottomLeftRadius: 0 },
  dpGreen: { borderLeftWidth: 3, borderLeftColor: '#1D9E75', borderTopLeftRadius: 0, borderBottomLeftRadius: 0 },
  dpIconAmber: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#FFF4E6', alignItems: 'center', justifyContent: 'center' },
  dpIconBlue: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#E8F0FB', alignItems: 'center', justifyContent: 'center' },
  dpIconGreen: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#EAF7F1', alignItems: 'center', justifyContent: 'center' },
  dpIconText: { fontSize: 16, fontWeight: '700', color: '#1a1a1a' },
  dpBody: { flex: 1 },
  dpTitle: { fontSize: 15, fontWeight: '700', marginBottom: 4, color: '#1a1a1a' },
  dpText: { fontSize: 13, color: '#1a1a1a', marginBottom: 4, lineHeight: 18 },
  dpNote: { fontSize: 13, color: '#888', marginTop: 2, lineHeight: 18 },

  collapseHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12 },
  collapseText: { fontSize: 14, fontWeight: '600', color: '#185FA5' },
  budgetRow: { marginBottom: 12 },

  snapRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  snapLeft: { fontSize: 13, color: '#888' },
  snapRight: { fontSize: 14, fontWeight: '700', color: '#1a1a1a' },
  snapSub: { fontSize: 12, color: '#888', marginTop: 6 },
  snapDivider: { height: 1, backgroundColor: '#E0E0E0', marginVertical: 12 },

  startOverBtn: { backgroundColor: '#f7f7f7', borderRadius: 12, padding: 16, alignItems: 'center', marginTop: 8 },
  startOverText: { color: '#185FA5', fontSize: 16, fontWeight: '600' },
});