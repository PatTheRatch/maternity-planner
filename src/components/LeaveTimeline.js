import { ScrollView, View, Text, StyleSheet } from 'react-native';
import { formatDate } from '../utils/leaveCalc';

function monthRange(start, end) {
  if (!(start instanceof Date) || !(end instanceof Date)) return '—';
  const s = start.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
  const e = end.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
  return s === e ? s : `${s} – ${e}`;
}

function PhaseBlock({ phase, color, textColor, minWidth, badgeText }) {
  return (
    <View style={[styles.block, { backgroundColor: color, minWidth }]}>
      <View style={styles.blockTopRow}>
        <Text style={[styles.blockTitle, { color: textColor }]}>{phase.name}</Text>
        {badgeText ? (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{badgeText}</Text>
          </View>
        ) : null}
      </View>
      <Text style={[styles.blockMuted, { color: textColor }]}>{monthRange(phase.start, phase.end)}</Text>
      <Text style={[styles.blockIncome, { color: textColor }]}>{phase.monthlyIncomeLabel}</Text>
      <Text style={[styles.blockMuted, { color: textColor }]}>{phase.durationLabel}</Text>
      <Text style={[styles.blockTiny, { color: textColor }]}>
        {formatDate(phase.start)} → {formatDate(phase.end)}
      </Text>
    </View>
  );
}

/**
 * Horizontal timeline of pay phases.
 * - Blocks are proportional to duration in weeks (min width for readability).
 * - Supports an optional holiday extension block and an optional SMP badge for top-up days.
 */
export default function LeaveTimeline({
  phases,
  holidayExtension,
  returnMarkerPct = 1,
  smpTopUpBadgeText,
}) {
  return (
    <View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {phases.map((p, idx) => {
          const minWidth = Math.max(80, Math.round((p.weeks || 1) * 14));
          const scheme = p.kind;
          const palette =
            scheme === 'full'
              ? { bg: '#185FA5', fg: '#fff' }
              : scheme === 'smp'
                ? { bg: '#BA7517', fg: '#fff' }
                : scheme === 'unpaid'
                  ? { bg: '#888780', fg: '#fff' }
                  : { bg: '#1D9E75', fg: '#fff' };

          const badge = scheme === 'smp' ? smpTopUpBadgeText : null;

          return (
            <View key={p.key} style={styles.blockWrap}>
              <PhaseBlock phase={p} color={palette.bg} textColor={palette.fg} minWidth={minWidth} badgeText={badge} />
              {idx < phases.length - 1 || holidayExtension ? <Text style={styles.chev}>{'>'}</Text> : null}
            </View>
          );
        })}

        {holidayExtension ? (
          <View style={styles.blockWrap}>
            <PhaseBlock
              phase={holidayExtension}
              color="#1D9E75"
              textColor="#fff"
              minWidth={Math.max(80, Math.round((holidayExtension.weeks || 1) * 14))}
            />
          </View>
        ) : null}
      </ScrollView>

      <View style={styles.pinLineWrap}>
        <View style={styles.pinLine} />
        <View style={[styles.pin, { left: `${Math.round(returnMarkerPct * 100)}%` }]} />
        <Text style={[styles.pinLabel, { left: `${Math.round(returnMarkerPct * 100)}%` }]}>Return</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { paddingVertical: 6, paddingRight: 24 },
  blockWrap: { flexDirection: 'row', alignItems: 'center' },
  block: { borderRadius: 14, padding: 12, marginLeft: 24 },
  blockTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  blockTitle: { fontSize: 12, fontWeight: '700', marginBottom: 4 },
  blockMuted: { fontSize: 11, opacity: 0.9, marginBottom: 2 },
  blockIncome: { fontSize: 14, fontWeight: '700', marginTop: 6, marginBottom: 2 },
  blockTiny: { fontSize: 10, opacity: 0.9, marginTop: 4 },
  chev: { marginHorizontal: 10, fontSize: 14, color: '#888' },
  badge: { backgroundColor: 'rgba(255,255,255,0.22)', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3 },
  badgeText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  pinLineWrap: { marginHorizontal: 24, marginTop: 10, height: 22, position: 'relative' },
  pinLine: { position: 'absolute', left: 0, right: 0, top: 8, height: 1, backgroundColor: '#E0E0E0' },
  pin: { position: 'absolute', top: 2, width: 10, height: 10, marginLeft: -5, borderRadius: 5, backgroundColor: '#185FA5' },
  pinLabel: { position: 'absolute', top: 12, marginLeft: -18, fontSize: 11, color: '#888' },
});

