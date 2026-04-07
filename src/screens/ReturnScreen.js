import { View, Text, StyleSheet, TouchableOpacity, Keyboard, Dimensions } from 'react-native';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import WizardProgress from '../components/WizardProgress';
import WizardStepNav from '../components/WizardStepNav';
import DevFillTestDataButton from '../components/DevFillTestDataButton';
import PinnedPhaseInfoBar from '../components/PinnedPhaseInfoBar';
import InputField from '../components/InputField';
import { usePlanner } from '../context/PlannerContext';
import { fillPatrickFullScenario } from '../utils/fillSarahTestScenario';
import { calculateMonthlyNet } from '../utils/summaryCalc';
import WorkIllustration from '../components/illustrations/WorkIllustration';
import ChildcareIllustration from '../components/illustrations/ChildcareIllustration';
import CompareIllustration from '../components/illustrations/CompareIllustration';

const CHILDCARE_TYPES = ['Nursery', 'Nanny', 'Childminder'];
const DAY_OPTIONS = [5, 4, 3];

function toNumber(v) {
  return parseFloat(String(v).replace(/[^0-9.]/g, '')) || 0;
}

function formatGBP(amount) {
  return `£${Math.round(amount).toLocaleString('en-GB')}`;
}

function getRatio(daysPerWeek) {
  if (daysPerWeek === 4) return 0.8;
  if (daysPerWeek === 3) return 0.6;
  return 1;
}

export default function ReturnScreen({ navigation }) {
  const wizard = usePlanner();
  const {
    takeHome,
    partnerPay,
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
    rent,
    bills,
    groceries,
    transport,
    babyCosts,
    misc,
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
      navigation.navigate('Holiday');
    }
  }

  function goBack() {
    if (subStep > 0) {
      setSubStep((s) => s - 1);
      animate(-1);
    } else {
      if (navigation.canGoBack()) navigation.goBack();
      else navigation.navigate('Leave');
    }
  }

  // First time they visit Return, default from Leave screen.
  // After that, keep whatever they typed on Return.
  useEffect(() => {
    if (!returnFullTimeSalary && takeHome) setReturnFullTimeSalary(String(takeHome));
  }, [returnFullTimeSalary, setReturnFullTimeSalary, takeHome]);

  useEffect(() => {
    if (!returnPartnerIncome && partnerPay) setReturnPartnerIncome(String(partnerPay));
  }, [partnerPay, returnPartnerIncome, setReturnPartnerIncome]);

  const fullSalaryNum = toNumber(returnFullTimeSalary);
  const partnerIncomeNum = toNumber(returnPartnerIncome);
  const childcareCostNum = toNumber(childcareCost);
  const totalExpensesNum =
    (toNumber(rent) || 0) +
    (toNumber(bills) || 0) +
    (toNumber(groceries) || 0) +
    (toNumber(transport) || 0) +
    (toNumber(babyCosts) || 0) +
    (toNumber(misc) || 0);

  const expenseObj = useMemo(
    () => ({
      rent: toNumber(rent),
      bills: toNumber(bills),
      groceries: toNumber(groceries),
      transport: toNumber(transport),
      babyCosts: toNumber(babyCosts),
      misc: toNumber(misc),
    }),
    [babyCosts, bills, groceries, misc, rent, transport]
  );

  const enhancedNet = useMemo(() => {
    // Like-for-like: during enhanced/full pay period there is no childcare cost.
    return calculateMonthlyNet(toNumber(takeHome), toNumber(partnerPay), 0, expenseObj);
  }, [expenseObj, partnerPay, takeHome]);

  const selected = useMemo(() => {
    const ratio = getRatio(daysPerWeek);
    const adjustedSalary = fullSalaryNum * ratio;
    const monthlyNet = calculateMonthlyNet(adjustedSalary, partnerIncomeNum, childcareCostNum, expenseObj);
    return { ratio, adjustedSalary, monthlyNet };
  }, [daysPerWeek, expenseObj, fullSalaryNum, partnerIncomeNum, childcareCostNum]);

  const comparisons = useMemo(() => {
    return DAY_OPTIONS.map((days) => {
      const ratio = getRatio(days);
      const adjustedSalary = fullSalaryNum * ratio;
      const monthlyNet = calculateMonthlyNet(adjustedSalary, partnerIncomeNum, childcareCostNum, expenseObj);
      return { days, ratio, adjustedSalary, monthlyNet };
    });
  }, [expenseObj, fullSalaryNum, partnerIncomeNum, childcareCostNum]);

  const showResults = fullSalaryNum > 0 || partnerIncomeNum > 0 || childcareCostNum > 0 || totalExpensesNum > 0;

  return (
    <View style={styles.container}>
      <WizardProgress currentStep={1} />
      <WizardStepNav navigation={navigation} currentRoute="Return" />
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
                    <WorkIllustration height={illustrationHeight} />
                  </View>
                  <Text style={styles.title}>How will you work when you return?</Text>
                  <Text style={styles.subtitle}>This affects your salary and how much childcare you'll need.</Text>

                  <Text style={styles.optionLabel}>Choose your schedule</Text>
                  <View style={styles.radioGroup}>
                    {[
                      { days: 5, title: 'Full time — 5 days a week', sub: '100% of your salary' },
                      { days: 4, title: '4 days a week', sub: '80% of your salary' },
                      { days: 3, title: '3 days a week', sub: '60% of your salary' },
                    ].map((o) => {
                      const active = daysPerWeek === o.days;
                      return (
                        <TouchableOpacity
                          key={o.days}
                          style={[styles.radioRow, active ? styles.radioRowSelected : null]}
                          onPress={() => setDaysPerWeek(o.days)}
                        >
                          <View style={[styles.radioOuter, active ? styles.radioOuterSelected : null]}>
                            {active ? <View style={styles.radioInner} /> : null}
                          </View>
                          <View style={styles.radioTextCol}>
                            <Text style={styles.radioTitle}>{o.title}</Text>
                            <Text style={styles.radioHint}>{o.sub}</Text>
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  <Text style={styles.previewLine}>
                    Your take-home on return:{' '}
                    <Text style={styles.previewLineBold}>{formatGBP(selected.adjustedSalary)}</Text>
                    {partnerIncomeNum > 0 ? (
                      <>
                        {' · Partner: '}
                        <Text style={styles.previewLineBold}>{formatGBP(partnerIncomeNum)}</Text>
                      </>
                    ) : null}
                  </Text>
                  <Text style={styles.previewLineSub}>
                    Household income: <Text style={styles.previewLineBold}>{formatGBP(selected.monthlyNet.totalIncome)}</Text>
                    {' /month (before childcare and bills)'}
                  </Text>
                </View>
              ) : null}

              {subStep === 1 ? (
                <View>
                  <View style={[styles.illustrationWrap, { height: illustrationHeight }]}>
                    <ChildcareIllustration height={illustrationHeight} />
                  </View>
                  <Text style={styles.title}>What's your childcare plan?</Text>
                  <Text style={styles.subtitle}>Enter what you'll actually pay — no need to adjust for days, just your real monthly cost.</Text>

                  <Text style={styles.optionLabel}>Childcare type</Text>
                  <View style={styles.optionRow}>
                    {CHILDCARE_TYPES.map((type) => {
                      const active = type === childcareType;
                      return (
                        <TouchableOpacity
                          key={type}
                          style={[styles.optionBtn, active ? styles.optionBtnActive : styles.optionBtnInactive]}
                          onPress={() => setChildcareType(type)}
                        >
                          <Text style={[styles.optionBtnText, active ? styles.optionBtnTextActive : styles.optionBtnTextInactive]}>
                            {type}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  <InputField
                    label="Monthly childcare cost"
                    hint="The actual amount you'll pay each month"
                    value={childcareCost}
                    onChangeText={setChildcareCost}
                  />

                  <View style={styles.resultCard}>
                    <View style={styles.summaryRow}>
                      <Text style={styles.summaryLeft}>Your take-home on return</Text>
                      <Text style={styles.summaryRight}>{formatGBP(selected.adjustedSalary)}</Text>
                    </View>
                    <View style={styles.summaryRow}>
                      <Text style={styles.summaryLeft}>Partner's take-home</Text>
                      <Text style={styles.summaryRight}>{formatGBP(partnerIncomeNum)}</Text>
                    </View>
                    <View style={styles.summaryRow}>
                      <Text style={styles.summaryLeftBold}>Total household income</Text>
                      <Text style={styles.summaryRightBold}>{formatGBP(selected.monthlyNet.totalIncome)}</Text>
                    </View>
                    <View style={styles.summaryRow}>
                      <Text style={styles.summaryLeft}>Childcare cost</Text>
                      <Text style={styles.summaryRight}>-{formatGBP(childcareCostNum)}</Text>
                    </View>
                    <View style={styles.summaryRow}>
                      <Text style={styles.summaryLeft}>All household expenses</Text>
                      <Text style={styles.summaryRight}>-{formatGBP(totalExpensesNum)}</Text>
                    </View>
                    <View style={styles.summaryDivider} />
                    <View style={styles.summaryRow}>
                      <Text style={styles.summaryLeftBold}>Left over each month</Text>
                      <Text style={[styles.summaryRightBold, { color: selected.monthlyNet.net >= 0 ? '#1D9E75' : '#c0392b' }]}>
                        {formatGBP(selected.monthlyNet.net)}
                      </Text>
                    </View>
                    <Text style={styles.summaryFoot}>Income includes you and your partner; after childcare and all bills from Leave</Text>
                  </View>
                </View>
              ) : null}

              {subStep === 2 ? (
                <View>
                  <View style={[styles.illustrationWrap, { height: isSmallScreen ? 140 : 180 }]}>
                    <CompareIllustration height={isSmallScreen ? 140 : 180} />
                  </View>
                  <Text style={styles.title}>Your return options compared</Text>
                  <Text style={styles.subtitle}>Here's how each schedule affects your household.</Text>

                  {comparisons.map((c) => {
                    const isSelected = c.days === daysPerWeek;
                    const deltaVsEnhanced = c.monthlyNet.net - enhancedNet.net;
                    const deltaText = `${deltaVsEnhanced >= 0 ? '+' : '-'}${formatGBP(Math.abs(deltaVsEnhanced))}`;
                    return (
                      <View key={c.days} style={[styles.compareCard, isSelected ? styles.compareCardSelected : null]}>
                        <View style={styles.compareHeader}>
                          <Text style={styles.compareCardTitle}>{c.days === 5 ? 'Full time' : `${c.days} days a week`}</Text>
                          <View style={styles.daysBadge}>
                            <Text style={styles.daysBadgeText}>{c.days} days</Text>
                          </View>
                        </View>

                        <View style={styles.compareLine}>
                          <Text style={styles.compareLabel}>Your take-home on return</Text>
                          <Text style={styles.compareAmount}>{formatGBP(c.adjustedSalary)}</Text>
                        </View>
                        <View style={styles.compareLine}>
                          <Text style={styles.compareLabel}>Partner's take-home</Text>
                          <Text style={styles.compareAmount}>{formatGBP(partnerIncomeNum)}</Text>
                        </View>
                        <View style={styles.compareLine}>
                          <Text style={styles.compareLabel}>Total household income</Text>
                          <Text style={styles.compareAmount}>{formatGBP(c.monthlyNet.totalIncome)}</Text>
                        </View>
                        <View style={styles.compareLine}>
                          <Text style={styles.compareLabel}>After childcare and all bills</Text>
                          <Text style={[styles.compareAmount, { color: c.monthlyNet.net >= 0 ? '#1D9E75' : '#c0392b' }]}>
                            {formatGBP(c.monthlyNet.net)}
                          </Text>
                        </View>
                        <View style={styles.compareLine}>
                          <Text style={styles.compareLabel}>vs full pay period</Text>
                          <Text style={[styles.compareAmount, { color: deltaVsEnhanced >= 0 ? '#1D9E75' : '#c0392b' }]}>
                            {deltaText}
                          </Text>
                        </View>
                      </View>
                    );
                  })}
                </View>
              ) : null}
          </KeyboardAwareScrollView>
        </Animated.View>

        <View style={styles.bottomBar}>
          <TouchableOpacity style={styles.nextBtn} onPress={goNext}>
            <Text style={styles.nextBtnText}>Next: Holidays →</Text>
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
  backBtn: { alignSelf: 'flex-start', marginTop: 8, marginBottom: 12 },
  backBtnText: { color: '#185FA5', fontSize: 16, fontWeight: '500' },
  title: { fontSize: 22, fontWeight: '500', marginTop: 12, marginBottom: 8 },
  subtitle: { fontSize: 15, color: '#888', marginBottom: 24 },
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
  resultCard: { backgroundColor: '#f7f7f7', borderRadius: 12, padding: 16, marginTop: 8, marginBottom: 24 },
  resultLabel: { fontSize: 13, color: '#888', marginBottom: 2 },
  resultSubLabel: { fontSize: 13, color: '#888', marginBottom: 10 },
  resultValue: { fontSize: 22, fontWeight: '500', marginBottom: 12 },
  shortfallText: { fontSize: 13, fontWeight: '500', marginTop: -6, marginBottom: 12 },

  subProgressRow: { flexDirection: 'row', justifyContent: 'center', gap: 8, paddingBottom: 6 },
  dot: { width: 16, height: 16, borderRadius: 8 },
  dotActive: { backgroundColor: '#185FA5' },
  dotInactive: { borderWidth: 1.5, borderColor: '#ccc', backgroundColor: 'transparent' },

  illustrationWrap: { alignItems: 'center', justifyContent: 'center', marginTop: 6, marginBottom: 6 },

  radioGroup: { marginBottom: 16 },
  radioRow: { flexDirection: 'row', gap: 12, padding: 12, borderRadius: 10, borderWidth: 0.5, borderColor: '#E0E0E0', marginBottom: 10 },
  radioRowSelected: { backgroundColor: '#f0f5ff', borderColor: '#D6E4FF' },
  radioOuter: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: '#ccc', alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  radioOuterSelected: { borderColor: '#185FA5' },
  radioInner: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#185FA5' },
  radioTextCol: { flex: 1 },
  radioTitle: { fontSize: 15, fontWeight: '500', color: '#1a1a1a', marginBottom: 2 },
  radioHint: { fontSize: 13, color: '#888', lineHeight: 18 },
  previewLine: { fontSize: 14, color: '#185FA5', fontWeight: '500', marginTop: 4 },
  previewLineSub: { fontSize: 13, color: '#555', marginTop: 6, marginBottom: 4 },
  previewLineBold: { fontSize: 14, color: '#185FA5', fontWeight: '700' },

  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, marginBottom: 10 },
  summaryLeft: { fontSize: 13, color: '#888' },
  summaryRight: { fontSize: 13, fontWeight: '600', color: '#1a1a1a' },
  summaryDivider: { height: 1, backgroundColor: '#e0e0e0', marginVertical: 10 },
  summaryLeftBold: { fontSize: 13, color: '#1a1a1a', fontWeight: '700' },
  summaryRightBold: { fontSize: 13, fontWeight: '800' },
  summaryFoot: { marginTop: 6, fontSize: 12, color: '#888' },

  compareCard: { backgroundColor: '#fff', borderRadius: 12, padding: 14, borderWidth: 0.5, borderColor: '#e0e0e0', marginBottom: 12 },
  compareCardSelected: { borderLeftWidth: 3, borderLeftColor: '#185FA5' },
  compareHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  compareCardTitle: { fontSize: 15, fontWeight: '600', color: '#1a1a1a' },
  daysBadge: { backgroundColor: '#f7f7f7', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6, borderWidth: 0.5, borderColor: '#e0e0e0' },
  daysBadgeText: { fontSize: 12, color: '#888', fontWeight: '600' },
  compareLine: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, marginBottom: 8 },
  compareLabel: { fontSize: 13, color: '#888' },
  compareAmount: { fontSize: 13, fontWeight: '700', color: '#1a1a1a' },

  bottomBar: { paddingHorizontal: 24, paddingBottom: 36, paddingTop: 12, backgroundColor: '#fff', borderTopWidth: 0.5, borderTopColor: '#e0e0e0' },
  nextBtn: { backgroundColor: '#185FA5', borderRadius: 12, padding: 16, alignItems: 'center' },
  nextBtnText: { color: '#fff', fontSize: 16, fontWeight: '500' },
});