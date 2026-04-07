import { View, Text, StyleSheet } from 'react-native';

const STEPS = ['Leave', 'Return', 'Holidays', 'Summary'];

export default function WizardProgress({ currentStep }) {
  return (
    <View style={styles.container}>
      <View style={styles.barRow}>
        {STEPS.map((step, i) => (
          <View
            key={step}
            style={[styles.segment, i <= currentStep ? styles.active : styles.inactive]}
          />
        ))}
      </View>
      <Text style={styles.label}>
        Step {currentStep + 1} of {STEPS.length} — {STEPS[currentStep]}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 24, paddingTop: 60, paddingBottom: 16 },
  barRow: { flexDirection: 'row', gap: 6, marginBottom: 8 },
  segment: { flex: 1, height: 4, borderRadius: 2 },
  active: { backgroundColor: '#185FA5' },
  inactive: { backgroundColor: '#E0E0E0' },
  label: { fontSize: 13, color: '#888' },
});