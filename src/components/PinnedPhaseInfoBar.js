import { View, Text, StyleSheet } from 'react-native';
import { usePlanner } from '../context/PlannerContext';
import { formatDate } from '../utils/leaveCalc';

function Col({ label, value, muted }) {
  return (
    <View style={styles.col}>
      <Text style={styles.label}>{label}</Text>
      <Text style={[styles.value, muted ? styles.muted : null]}>{value}</Text>
    </View>
  );
}

export default function PinnedPhaseInfoBar() {
  const planner = usePlanner();

  const fullPayUntil = planner.phase1EndDate ? formatDate(planner.phase1EndDate) : '—';

  // If they return before SMP starts, SMP is not applicable.
  let smpUntil = '—';
  let smpMuted = false;
  if (planner.plannedReturnDate && planner.phase2StartDate && planner.plannedReturnDate < planner.phase2StartDate) {
    smpUntil = 'SMP — n/a';
    smpMuted = true;
  } else if (planner.plannedReturnDate) {
    smpUntil = formatDate(planner.plannedReturnDate);
  }

  const returnDate = planner.plannedReturnDate ? formatDate(planner.plannedReturnDate) : '—';

  return (
    <View style={styles.wrap}>
      <Col label="Full pay until" value={fullPayUntil} />
      <Col label="SMP until" value={smpUntil} muted={smpMuted} />
      <Col label="Return date" value={returnDate} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginHorizontal: 24,
    marginTop: 6,
    marginBottom: 12,
    backgroundColor: '#f7f7f7',
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    maxHeight: 48,
  },
  col: { flex: 1 },
  label: { fontSize: 11, color: '#888', marginBottom: 2 },
  value: { fontSize: 13, fontWeight: '600', color: '#1a1a1a' },
  muted: { color: '#aaa', fontWeight: '600' },
});

