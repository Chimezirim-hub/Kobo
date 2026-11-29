import { Pressable, Text, View } from 'react-native';
import { isCurrentMonth, monthLabelOf, shiftMonth } from '../lib/format';
import { useTheme } from '../theme';

export default function MonthBar({ month, onChange }: { month: string; onChange: (m: string) => void }) {
  const { styles, c } = useTheme();
  const current = isCurrentMonth(month);
  return (
    <View style={[styles.row, { justifyContent: 'center', gap: 18, paddingVertical: 6 }]}>
      <Pressable onPress={() => onChange(shiftMonth(month, -1))} style={styles.xBtn} accessibilityLabel="Previous month">
        <Text style={{ color: c.green, fontSize: 26 }}>‹</Text>
      </Pressable>
      <Text style={[styles.strong, { minWidth: 150, textAlign: 'center' }]}>{monthLabelOf(month)}</Text>
      <Pressable
        onPress={() => !current && onChange(shiftMonth(month, 1))}
        style={[styles.xBtn, current && { opacity: 0.25 }]}
        disabled={current}
        accessibilityLabel="Next month"
      >
        <Text style={{ color: c.green, fontSize: 26 }}>›</Text>
      </Pressable>
    </View>
  );
}
