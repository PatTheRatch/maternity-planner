import { View, Text, TextInput, StyleSheet } from 'react-native';

export default function InputField({ label, hint, value, onChangeText, prefix = '£' }) {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      {hint && <Text style={styles.hint}>{hint}</Text>}
      <View style={styles.inputRow}>
        {prefix ? <Text style={styles.prefix}>{prefix}</Text> : null}
        <TextInput
          style={styles.input}
          value={value}
          onChangeText={onChangeText}
          keyboardType="numeric"
          placeholder="0"
          placeholderTextColor="#ccc"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginBottom: 20 },
  label: { fontSize: 15, fontWeight: '500', marginBottom: 4, color: '#1a1a1a' },
  hint: { fontSize: 13, color: '#888', marginBottom: 6 },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 0.5,
    borderColor: '#ccc',
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 48,
  },
  prefix: { fontSize: 16, color: '#888', marginRight: 6 },
  input: { flex: 1, fontSize: 16, color: '#1a1a1a' },
});