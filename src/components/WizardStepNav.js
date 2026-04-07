import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';

const STEPS = [
  { route: 'Leave', label: 'Leave' },
  { route: 'Return', label: 'Return' },
  { route: 'Holiday', label: 'Holidays' },
  { route: 'Summary', label: 'Summary' },
];

/**
 * Jump to any wizard screen. Same stack routes as App.js.
 */
export default function WizardStepNav({ navigation, currentRoute }) {
  return (
    <View style={styles.wrap}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {STEPS.map((s) => {
          const active = s.route === currentRoute;
          return (
            <TouchableOpacity
              key={s.route}
              style={[styles.chip, active && styles.chipActive]}
              onPress={() => navigation.navigate(s.route)}
              hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{s.label}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 24, paddingBottom: 8 },
  row: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#f0f0f0',
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  chipActive: {
    backgroundColor: '#E8F0FB',
    borderColor: '#185FA5',
  },
  chipText: { fontSize: 13, fontWeight: '600', color: '#555' },
  chipTextActive: { color: '#185FA5' },
});
