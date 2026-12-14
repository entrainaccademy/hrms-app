import { Pressable, StyleSheet, View } from 'react-native';
import AppText from './AppText';
import Icon from './Icon';
import { colors, radius, spacing } from '../theme';
import { tones } from './tones';
import { addDays, daysInMonth, formatMonthYear, isSameDay, startOfMonth, weekdayShort } from '../utils/date';

// Month grid. `getMeta(date)` may return { tone, disabled } to colour a dot / block selection.
export default function CalendarGrid({ month, onMonthChange, selected, onSelect, getMeta, today = new Date(), canGoPrev = true, canGoNext = true }) {
  const first = startOfMonth(month);
  const lead = first.getDay();
  const total = daysInMonth(month);
  const cells = [];
  for (let i = 0; i < lead; i += 1) cells.push(null);
  for (let d = 1; d <= total; d += 1) cells.push(new Date(month.getFullYear(), month.getMonth(), d));
  while (cells.length % 7) cells.push(null);
  const rows = [];
  for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));

  return (
    <View>
      <View style={styles.nav}>
        <Pressable onPress={() => onMonthChange(-1)} disabled={!canGoPrev} accessibilityRole="button" accessibilityLabel="Previous month" style={[styles.navBtn, !canGoPrev && { opacity: 0.3 }]}>
          <Icon name="chevron-back-outline" size={22} />
        </Pressable>
        <AppText variant="h3" accessibilityLiveRegion="polite">{formatMonthYear(month)}</AppText>
        <Pressable onPress={() => onMonthChange(1)} disabled={!canGoNext} accessibilityRole="button" accessibilityLabel="Next month" style={[styles.navBtn, !canGoNext && { opacity: 0.3 }]}>
          <Icon name="chevron-forward-outline" size={22} />
        </Pressable>
      </View>
      <View style={styles.row}>
        {weekdayShort.map((w, i) => (
          <View key={`${w}${i}`} style={styles.cell}><AppText variant="caption" align="center">{w}</AppText></View>
        ))}
      </View>
      {rows.map((r, ri) => (
        <View key={ri} style={styles.row}>
          {r.map((date, ci) => {
            if (!date) return <View key={ci} style={styles.cell} />;
            const meta = (getMeta && getMeta(date)) || {};
            const isSel = isSameDay(date, selected);
            const isToday = isSameDay(date, today);
            const dot = meta.tone ? tones[meta.tone].fg : null;
            return (
              <View key={ci} style={styles.cell}>
                <Pressable
                  disabled={meta.disabled}
                  onPress={() => onSelect(date)}
                  accessibilityRole="button"
                  accessibilityLabel={`${date.getDate()} ${formatMonthYear(date)}${meta.label ? `, ${meta.label}` : ''}`}
                  accessibilityState={{ selected: isSel, disabled: meta.disabled }}
                  style={[styles.day, isToday && styles.today, isSel && styles.selected, meta.disabled && { opacity: 0.35 }]}
                >
                  <AppText variant="smallStrong" color={isSel ? colors.onPrimary : colors.text}>{date.getDate()}</AppText>
                  <View style={[styles.dot, { backgroundColor: dot ? (isSel ? colors.onPrimary : dot) : 'transparent' }]} />
                </Pressable>
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  nav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.md },
  navBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row' },
  cell: { width: `${100 / 7}%`, alignItems: 'center', paddingVertical: 2 },
  day: { width: 44, height: 48, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', gap: 2, borderWidth: 1, borderColor: 'transparent' },
  today: { borderColor: colors.secondary },
  selected: { backgroundColor: colors.primary, borderColor: colors.primary },
  dot: { width: 6, height: 6, borderRadius: 3 },
});
