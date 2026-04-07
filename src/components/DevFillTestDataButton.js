import { TouchableOpacity, Text, StyleSheet } from 'react-native';

/**
 * Dev-only helper: small unobtrusive control to load mock wizard data.
 */
export default function DevFillTestDataButton({ onPress }) {
  if (!__DEV__) return null;
  return (
    <TouchableOpacity style={styles.wrap} onPress={onPress} accessibilityLabel="Fill test data">
      <Text style={styles.text}>Fill test data</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignSelf: 'flex-start',
    marginHorizontal: 24,
    marginBottom: 8,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  text: {
    fontSize: 12,
    color: '#aaa',
  },
});
