import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AppText from './AppText';
import { colors } from '../theme';

const CIRCLE = 56;
const RING = 6;

// White rounded bar; the active tab lifts into a circle that sits in a notch cut out of the bar (see assets/button.jpg).
export default function TabBar({ state, descriptors, emitter, navigateToTab }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.outer, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      <View style={styles.bar}>
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const focused = state.index === index;
          const label = options.title || route.name;
          const onPress = () => {
            const e = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!focused && !e.defaultPrevented) navigateToTab(route.key);
          };
          return (
            <Pressable key={route.key} onPress={onPress} onLongPress={() => emitter.emit({ type: 'tabLongPress', target: route.key })}
              accessibilityRole="tab" accessibilityState={{ selected: focused }} accessibilityLabel={options.tabBarAccessibilityLabel || label} style={styles.item}>
              {focused ? (
                <View style={styles.circle}>{options.tabBarIcon?.({ color: colors.primary, focused: true })}</View>
              ) : (
                <View style={styles.iconSlot}>{options.tabBarIcon?.({ color: colors.textMuted, focused: false })}</View>
              )}
              <AppText numberOfLines={1} style={[styles.label, focused ? styles.labelOn : styles.labelOff]}>{label}</AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: { paddingHorizontal: 16, backgroundColor: 'transparent' },
  bar: {
    flexDirection: 'row', height: 70, backgroundColor: colors.card, borderRadius: 28,
    shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 14, shadowOffset: { width: 0, height: 4 }, elevation: 12,
  },
  item: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 10 },
  iconSlot: { height: 28, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  circle: {
    position: 'absolute', top: -(CIRCLE / 2 + RING - 6), width: CIRCLE + RING * 2, height: CIRCLE + RING * 2, borderRadius: (CIRCLE + RING * 2) / 2,
    backgroundColor: colors.card, borderWidth: RING, borderColor: colors.background, alignItems: 'center', justifyContent: 'center',
  },
  label: { fontSize: 12, lineHeight: 16 },
  labelOn: { fontWeight: '700', color: colors.text },
  labelOff: { color: colors.textMuted },
});
