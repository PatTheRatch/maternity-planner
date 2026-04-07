import { View, Text, StyleSheet, TouchableOpacity, Platform, LayoutAnimation, Keyboard, Dimensions } from 'react-native';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import Slider from '@react-native-community/slider';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import WizardProgress from '../components/WizardProgress';
import WizardStepNav from '../components/WizardStepNav';
import DevFillTestDataButton from '../components/DevFillTestDataButton';
import InputField from '../components/InputField';
import { usePlanner } from '../context/PlannerContext';
import { fillPatrickFullScenario } from '../utils/fillSarahTestScenario';
import { formatLongDate } from '../utils/dateMath';
import { computeMaxPhaseBoundaries, formatDate, getPhaseAtDate, SMP_MONTHLY_EQUIV } from '../utils/leaveCalc';
import { computeActualLeavePhases } from '../utils/leaveCalc';
import CalendarIllustration from '../components/illustrations/CalendarIllustration';
import PayIllustration from '../components/illustrations/PayIllustration';
import BudgetIllustration from '../components/illustrations/BudgetIllustration';

export default function LeaveScreen({ navigation }) {
  const wizard = usePlanner();
  const {
    takeHome,
    setTakeHome,
    partnerPay,
    setPartnerPay,
    kitDays,
    setKitDays,
    kitDayValue,
    leaveStartDate,
    setLeaveStartDate,
    plannedReturnDate,
    setPlannedReturnDate,
    phase1Weeks,
    setPhase1Weeks,
    phase1Percent,
    setPhase1Percent,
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
  } = wizard;

  const [subStep, setSubStep] = useState(0);
  const [startPickerOpen, setStartPickerOpen] = useState(false);
  const [returnPickerOpen, setReturnPickerOpen] = useState(false);
  const [showPartner, setShowPartner] = useState(Boolean(Number(partnerPay)));
  const [showKit, setShowKit] = useState(Boolean(Number(kitDays)));

  const animX = useRef(new Animated.Value(0)).current;
  const animOpacity = useRef(new Animated.Value(1)).current;

  const isSmallScreen = Dimensions.get('window').height < 750;
  const illustrationHeight = isSmallScreen ? 140 : 220;

  function animate(dir) {
    animOpacity.setValue(0);
    animX.setValue(dir === 1 ? 24 : -24);
    Animated.parallel([
      Animated.timing(animOpacity, { toValue: 1, duration: 250, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.timing(animX, { toValue: 0, duration: 250, easing: Easing.out(Easing.quad), useNativeDriver: true }),
    ]).start();
  }

  const p1WeeksNum = useMemo(() => Math.max(0, parseInt(String(phase1Weeks).replace(/[^0-9]/g, ''), 10) || 0), [phase1Weeks]);
  const p1PctNum = useMemo(() => Math.min(100, Math.max(0, parseInt(String(phase1Percent).replace(/[^0-9]/g, ''), 10) || 0)), [phase1Percent]);
  const phase2Weeks = Math.max(0, 39 - p1WeeksNum);
  const phase3Weeks = Math.max(0, 52 - (p1WeeksNum + phase2Weeks));

  const phaseBounds = useMemo(() => computeMaxPhaseBoundaries({ leaveStartDate, phase1Weeks: p1WeeksNum }), [leaveStartDate, p1WeeksNum]);

  // Default planned return date: end of Phase 1 (last day of full/enhanced pay).
  useEffect(() => {
    if (plannedReturnDate) return;
    if (!phaseBounds?.phase1?.end) return;
    setPlannedReturnDate(new Date(phaseBounds.phase1.end.getTime()));
  }, [phaseBounds, plannedReturnDate, setPlannedReturnDate]);

  const returnPhaseKey = useMemo(() => {
    return getPhaseAtDate({ leaveStartDate, phase1Weeks: p1WeeksNum, plannedReturnDate });
  }, [leaveStartDate, p1WeeksNum, plannedReturnDate]);

  const returnMessage = useMemo(() => {
    if (!plannedReturnDate || !phaseBounds) return null;
    if (returnPhaseKey === 'phase1') {
      return { tone: 'good', text: "You are returning during full pay — no shortfall from pay reduction." };
    }
    if (returnPhaseKey === 'phase2') {
      const weeksBeforeReturn = Math.max(
        0,
        Math.ceil((plannedReturnDate.getTime() - phaseBounds.phase2.start.getTime()) / (7 * 24 * 60 * 60 * 1000))
      );
      return {
        tone: 'warn',
        text: `You are returning during SMP. Your pay drops to approx £${SMP_MONTHLY_EQUIV}/month from ${formatLongDate(
          phaseBounds.phase2.start
        )} — ${weeksBeforeReturn} weeks before your return.`,
      };
    }
    if (returnPhaseKey === 'phase3') {
      const weeksNoIncome = Math.max(
        0,
        Math.ceil((plannedReturnDate.getTime() - phaseBounds.phase3.start.getTime()) / (7 * 24 * 60 * 60 * 1000))
      );
      return {
        tone: 'bad',
        text: `You are returning during unpaid leave. You'll have ${weeksNoIncome} weeks with no income before your return date.`,
      };
    }
    return null;
  }, [phaseBounds, plannedReturnDate, returnPhaseKey]);

  const totalExpenses = [rent, bills, groceries, transport, babyCosts, misc].reduce((sum, v) => sum + (parseFloat(v) || 0), 0);

  const phaseDisplay = useMemo(() => {
    const phases = computeActualLeavePhases({
      leaveStartDate,
      plannedReturnDate,
      monthlySalary: Number(takeHome) || 0,
      partnerIncome: Number(partnerPay) || 0,
      kitDayValue: kitDayValue || 0,
      phase1Weeks,
      phase1Percent: p1PctNum,
    });
    return phases.map((p) => ({
      key: p.key,
      label: p.key === 'phase1' ? 'During full pay' : p.key === 'phase2' ? 'During SMP' : 'During unpaid',
      surplus: (p.monthlyIncome || 0) - totalExpenses,
    }));
  }, [kitDayValue, leaveStartDate, p1PctNum, partnerPay, phase1Weeks, plannedReturnDate, takeHome, totalExpenses]);

  function goNext() {
    if (subStep < 2) {
      setSubStep((s) => s + 1);
      animate(1);
    } else {
      navigation.navigate('Return');
    }
  }

  function goBack() {
    if (subStep > 0) {
      setSubStep((s) => s - 1);
      animate(-1);
    }
  }

  const showBack = subStep > 0;

  return (
    <View style={styles.container}>
      <WizardProgress currentStep={0} />
      <WizardStepNav navigation={navigation} currentRoute="Leave" />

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
              {showBack ? (
                <TouchableOpacity style={styles.backBtn} onPress={goBack}>
                  <Text style={styles.backBtnText}>← Back</Text>
                </TouchableOpacity>
              ) : null}

              {subStep === 0 ? (
                <View style={styles.stepWrap}>
                  <View style={[styles.illustrationWrap, { height: illustrationHeight }]}>
                    <CalendarIllustration height={illustrationHeight} />
                  </View>
                  <Text style={styles.title}>When does your leave begin?</Text>
                  <Text style={styles.subtitle}>We'll use this to map out your whole pay timeline.</Text>

                  <Text style={styles.fieldLabel}>Leave start date</Text>
                  <TouchableOpacity style={styles.dateButton} onPress={() => setStartPickerOpen(true)}>
                    <Text style={styles.dateButtonText}>{leaveStartDate ? formatLongDate(leaveStartDate) : 'Select date'}</Text>
                    <Text style={styles.calendarIcon}>📅</Text>
                  </TouchableOpacity>
                  {startPickerOpen ? (
                    <View style={styles.pickerWrap}>
                      <DateTimePicker
                        value={leaveStartDate || new Date()}
                        mode="date"
                        display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                        onChange={(event, selectedDate) => {
                          if (Platform.OS !== 'ios') setStartPickerOpen(false);
                          if (event?.type === 'dismissed') return;
                          if (!selectedDate) return;
                          const d = new Date(selectedDate.getTime());
                          d.setHours(12, 0, 0, 0);
                          setLeaveStartDate(d);
                        }}
                      />
                      {Platform.OS === 'ios' ? (
                        <TouchableOpacity style={styles.doneBtn} onPress={() => setStartPickerOpen(false)}>
                          <Text style={styles.doneBtnText}>Done</Text>
                        </TouchableOpacity>
                      ) : null}
                    </View>
                  ) : null}

                  <Text style={styles.fieldLabel}>When are you planning to return?</Text>
                  <Text style={styles.hintText}>You can always change this later</Text>
                  <TouchableOpacity style={styles.dateButton} onPress={() => setReturnPickerOpen(true)}>
                    <Text style={styles.dateButtonText}>{plannedReturnDate ? formatLongDate(plannedReturnDate) : 'Select date'}</Text>
                    <Text style={styles.calendarIcon}>📅</Text>
                  </TouchableOpacity>
                  {returnPickerOpen ? (
                    <View style={styles.pickerWrap}>
                      <DateTimePicker
                        value={plannedReturnDate || phaseBounds?.phase1?.end || new Date()}
                        mode="date"
                        display={Platform.OS === 'ios' ? 'spinner' : 'default'}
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
                        <TouchableOpacity style={styles.doneBtn} onPress={() => setReturnPickerOpen(false)}>
                          <Text style={styles.doneBtnText}>Done</Text>
                        </TouchableOpacity>
                      ) : null}
                    </View>
                  ) : null}

                  {phaseBounds?.phase1?.end && phaseBounds?.phase2?.start && phaseBounds?.phase2?.end ? (
                    <View style={styles.phaseTimeline}>
                      <View style={styles.phaseRow}>
                        <View style={[styles.phaseDot, { backgroundColor: '#185FA5' }]} />
                        <Text style={styles.phaseText}>Full pay until {formatDate(phaseBounds.phase1.end)}</Text>
                      </View>
                      <View style={styles.phaseRow}>
                        <View style={[styles.phaseDot, { backgroundColor: '#BA7517' }]} />
                        <Text style={styles.phaseText}>
                          SMP from {formatDate(phaseBounds.phase2.start)} to {formatDate(phaseBounds.phase2.end)}
                        </Text>
                      </View>
                      <View style={styles.phaseRow}>
                        <View style={[styles.phaseDot, { backgroundColor: '#888780' }]} />
                        <Text
                          style={[
                            styles.phaseText,
                            plannedReturnDate && phaseBounds?.phase3?.start && plannedReturnDate < phaseBounds.phase3.start ? styles.muted : null,
                          ]}
                        >
                          Unpaid from {formatDate(phaseBounds.phase3.start)}
                        </Text>
                      </View>
                    </View>
                  ) : null}
                </View>
              ) : null}

              {subStep === 1 ? (
                <View style={styles.stepWrap}>
                  <View style={[styles.illustrationWrap, { height: illustrationHeight }]}>
                    <PayIllustration height={illustrationHeight} />
                  </View>
                  <Text style={styles.title}>How does your maternity pay work?</Text>
                  <Text style={styles.subtitle}>Check your contract or HR letter — your employer will have told you this.</Text>

                  <InputField
                    label="Weeks at enhanced pay"
                    hint="e.g. 18"
                    prefix=""
                    value={phase1Weeks}
                    onChangeText={setPhase1Weeks}
                  />
                  {phaseBounds?.phase1?.start && phaseBounds?.phase1?.end ? (
                    <Text style={styles.inlineHintBlue}>
                      Full pay: {formatDate(phaseBounds.phase1.start)} → {formatDate(phaseBounds.phase1.end)}
                    </Text>
                  ) : null}

                  <Text style={styles.sliderLabel}>At what percentage of your salary?</Text>
                  <Text style={styles.sliderValueText}>{p1PctNum}% of your salary</Text>
                  <Slider
                    minimumValue={0}
                    maximumValue={100}
                    step={5}
                    value={p1PctNum}
                    onValueChange={(v) => setPhase1Percent(String(v))}
                    minimumTrackTintColor="#185FA5"
                    maximumTrackTintColor="#E0E0E0"
                    thumbTintColor="#185FA5"
                  />

                  <View style={styles.infoCard}>
                    <Text style={styles.infoLine}>
                      SMP period: {phase2Weeks} weeks ({phaseBounds?.phase2?.start ? formatDate(phaseBounds.phase2.start) : '—'} →{' '}
                      {phaseBounds?.phase2?.end ? formatDate(phaseBounds.phase2.end) : '—'})
                    </Text>
                    <Text
                      style={[
                        styles.infoLine,
                        plannedReturnDate && phaseBounds?.phase3?.start && plannedReturnDate < phaseBounds.phase3.start ? styles.mutedStrike : null,
                      ]}
                    >
                      Unpaid period: {phase3Weeks} weeks ({phaseBounds?.phase3?.start ? formatDate(phaseBounds.phase3.start) : '—'} →{' '}
                      {phaseBounds?.phase3?.end ? formatDate(phaseBounds.phase3.end) : '—'})
                    </Text>
                    {plannedReturnDate && phaseBounds?.phase3?.start && plannedReturnDate < phaseBounds.phase3.start ? (
                      <Text style={styles.muted}>Unpaid — not reached based on your return date</Text>
                    ) : null}
                    <Text style={styles.warn}>SMP is taxable — approx £155–160/wk take-home after tax</Text>
                  </View>

                  {returnMessage ? (
                    <View style={styles.returnNote}>
                      <Text
                        style={[
                          styles.returnNoteText,
                          returnMessage.tone === 'good' ? { color: '#1D9E75' } : returnMessage.tone === 'warn' ? { color: '#BA7517' } : { color: '#c0392b' },
                        ]}
                      >
                        {returnMessage.text}
                      </Text>
                    </View>
                  ) : null}
                </View>
              ) : null}

              {subStep === 2 ? (
                <View style={styles.stepWrap}>
                  <View style={[styles.illustrationWrap, { height: illustrationHeight }]}>
                    <BudgetIllustration height={illustrationHeight} />
                  </View>
                  <Text style={styles.title}>What's coming in and going out?</Text>
                  <Text style={styles.subtitle}>Be as accurate as you can — we'll show you exactly where you stand.</Text>

                  <Text style={styles.groupTitle}>Coming in each month</Text>
                  <InputField label="Your monthly take-home pay (after tax)" value={takeHome} onChangeText={setTakeHome} />

                  {!showPartner ? (
                    <TouchableOpacity
                      style={styles.inlineToggle}
                      onPress={() => {
                        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                        setShowPartner(true);
                      }}
                    >
                      <Text style={styles.inlineToggleText}>Add a partner's income +</Text>
                    </TouchableOpacity>
                  ) : (
                    <InputField label="Partner's monthly take-home (if contributing)" value={partnerPay} onChangeText={setPartnerPay} />
                  )}

                  {!showKit ? (
                    <TouchableOpacity
                      style={styles.inlineToggle}
                      onPress={() => {
                        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                        setShowKit(true);
                      }}
                    >
                      <Text style={styles.inlineToggleText}>Planning KIT days? +</Text>
                    </TouchableOpacity>
                  ) : (
                    <View>
                      <InputField
                        label="Keeping in touch (KIT) days"
                        hint="Up to 10 days working during leave, paid at your full daily rate. Optional — enter 0 if not planning any."
                        prefix=""
                        value={kitDays}
                        onChangeText={(v) => setKitDays(String(v).replace(/[^0-9]/g, ''))}
                      />
                      <Text style={styles.hintText}>Worth £{Math.round(kitDayValue).toLocaleString('en-GB')} total</Text>
                    </View>
                  )}

                  <InputField label="Savings you can use" value={savings} onChangeText={setSavings} />

                  <View style={styles.divider} />

                  <Text style={styles.groupTitle}>Going out each month</Text>
                  <InputField label="Rent or mortgage" value={rent} onChangeText={setRent} />
                  <InputField label="Bills and utilities" hint="Gas, electric, internet, phone" value={bills} onChangeText={setBills} />
                  <InputField label="Groceries" value={groceries} onChangeText={setGroceries} />
                  <InputField label="Transport" hint="Car, fuel, or public transport" value={transport} onChangeText={setTransport} />
                  <InputField label="Baby costs" hint="Nappies, formula, clothes, etc." value={babyCosts} onChangeText={setBabyCosts} />
                  <InputField label="Everything else" hint="Subscriptions, eating out, misc" value={misc} onChangeText={setMisc} />

                  <View style={styles.resultCard}>
                    <View style={styles.resultRow}>
                      <Text style={styles.resultLeft}>Monthly expenses</Text>
                      <Text style={styles.resultRight}>£{Math.round(totalExpenses).toLocaleString('en-GB')}</Text>
                    </View>
                    {phaseDisplay.map((p) => (
                      <View key={p.key} style={styles.resultRow}>
                        <Text style={styles.resultLeft}>{p.label}</Text>
                        <Text style={[styles.resultRight, { color: p.surplus >= 0 ? '#1D9E75' : '#c0392b' }]}>
                          {p.surplus >= 0 ? '✓ Surplus' : `⚠ £${Math.round(Math.abs(p.surplus)).toLocaleString('en-GB')} shortfall`}
                        </Text>
                      </View>
                    ))}
                  </View>
                </View>
              ) : null}
          </KeyboardAwareScrollView>
        </Animated.View>

        <View style={styles.bottomBar}>
          <TouchableOpacity style={styles.nextBtn} onPress={goNext}>
            <Text style={styles.nextBtnText}>{subStep === 2 ? 'Next: Return schedule →' : 'Next →'}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  scrollContent: { paddingHorizontal: 24, paddingBottom: 48, flexGrow: 1 },
  subProgressRow: { flexDirection: 'row', justifyContent: 'center', gap: 8, paddingBottom: 6 },
  dot: { width: 16, height: 16, borderRadius: 8 },
  dotActive: { backgroundColor: '#185FA5' },
  dotInactive: { borderWidth: 1.5, borderColor: '#ccc', backgroundColor: 'transparent' },

  stage: { flex: 1 },
  stepWrap: { flex: 1, paddingBottom: 12 },
  illustrationWrap: { alignItems: 'center', justifyContent: 'center', marginTop: 6, marginBottom: 6 },

  title: { fontSize: 22, fontWeight: '500', marginTop: 14, marginBottom: 8 },
  subtitle: { fontSize: 15, color: '#888', marginBottom: 24 },
  fieldLabel: { fontSize: 15, fontWeight: '500', marginBottom: 6, color: '#1a1a1a' },
  hintText: { fontSize: 13, color: '#888', marginBottom: 10 },
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 0.5,
    borderColor: '#ccc',
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 48,
    marginBottom: 20,
  },
  dateButtonText: { fontSize: 16, color: '#1a1a1a' },
  calendarIcon: { fontSize: 18, color: '#888' },
  doneBtn: { alignSelf: 'flex-end', marginTop: 8, marginBottom: 12 },
  doneBtnText: { color: '#185FA5', fontSize: 16, fontWeight: '500' },

  pickerWrap: { marginBottom: 12 },

  phaseTimeline: { marginTop: 6, marginBottom: 10 },
  phaseRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  phaseDot: { width: 8, height: 8, borderRadius: 4, marginRight: 10 },
  phaseText: { fontSize: 14, color: '#1a1a1a' },
  muted: { color: '#888' },

  sliderLabel: { fontSize: 15, fontWeight: '500', marginBottom: 8, color: '#1a1a1a' },
  sliderValueText: { fontSize: 13, color: '#888', marginBottom: 10 },

  infoCard: { backgroundColor: '#f7f7f7', borderRadius: 12, padding: 16, marginTop: 16 },
  infoLine: { fontSize: 13, color: '#1a1a1a', marginBottom: 8 },
  warn: { fontSize: 13, color: '#BA7517', marginTop: 6, lineHeight: 18 },
  mutedStrike: { color: '#888', textDecorationLine: 'line-through' },
  inlineHintBlue: { fontSize: 12, color: '#185FA5', marginTop: -10, marginBottom: 12 },

  returnNote: { backgroundColor: '#f7f7f7', borderRadius: 12, padding: 16, marginTop: 16 },
  returnNoteText: { fontSize: 14, fontWeight: '500', lineHeight: 20 },

  groupTitle: { fontSize: 12, fontWeight: '500', color: '#888', letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 12, marginTop: 8 },
  divider: { height: 1, backgroundColor: '#E0E0E0', marginVertical: 10 },
  inlineToggle: { paddingVertical: 10 },
  inlineToggleText: { color: '#185FA5', fontSize: 15, fontWeight: '500' },

  resultCard: { backgroundColor: '#f7f7f7', borderRadius: 12, padding: 16, marginTop: 12 },
  resultRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, marginBottom: 10 },
  resultLeft: { fontSize: 13, color: '#888' },
  resultRight: { fontSize: 13, fontWeight: '600', color: '#1a1a1a' },

  backBtn: { alignSelf: 'flex-start', marginTop: 8, marginBottom: 10 },
  backBtnText: { color: '#185FA5', fontSize: 16, fontWeight: '500' },

  bottomBar: { paddingHorizontal: 24, paddingBottom: 36, paddingTop: 12, backgroundColor: '#fff', borderTopWidth: 0.5, borderTopColor: '#e0e0e0' },
  nextBtn: { backgroundColor: '#185FA5', borderRadius: 12, padding: 16, alignItems: 'center' },
  nextBtnText: { color: '#fff', fontSize: 16, fontWeight: '500' },
});