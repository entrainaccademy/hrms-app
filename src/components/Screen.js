import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { colors, layout, spacing } from '../theme';

// Standard screen shell: safe areas, keyboard avoidance, scrolling, max width on large screens.
//  - header: node rendered above the scroll area
//  - footer: node pinned below the scroll area (e.g. primary action)
//  - edges: safe-area edges to respect. Tab screens pass ['top'] because the tab bar handles the bottom.
export default function Screen({
  children, header, footer, scroll = true, edges = ['top', 'bottom'], padded = true,
  contentStyle, footerStyle, backgroundColor = colors.background, statusBarStyle = 'dark', refreshControl,
}) {
  const inner = [styles.inner, padded && styles.padded, contentStyle];
  return (
    <View style={[styles.root, { backgroundColor }]}>
      <StatusBar style={statusBarStyle} />
      <SafeAreaView edges={edges} style={styles.flex}>
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          {header}
          {scroll ? (
            <ScrollView
              style={styles.flex}
              contentContainerStyle={styles.scrollContent}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
              showsVerticalScrollIndicator={false}
              refreshControl={refreshControl}
            >
              <View style={inner}>{children}</View>
            </ScrollView>
          ) : (
            <View style={[styles.flex, inner]}>{children}</View>
          )}
          {footer ? <View style={[styles.footer, footerStyle]}><View style={styles.footerInner}>{footer}</View></View> : null}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  scrollContent: { flexGrow: 1, paddingBottom: spacing.xxxl },
  inner: { width: '100%', maxWidth: layout.maxContentWidth, alignSelf: 'center' },
  padded: { paddingHorizontal: layout.screenPadding, paddingTop: spacing.sm },
  footer: {
    backgroundColor: colors.background, borderTopWidth: 1, borderTopColor: colors.border,
    paddingHorizontal: layout.screenPadding, paddingVertical: spacing.md,
  },
  footerInner: { width: '100%', maxWidth: layout.maxContentWidth, alignSelf: 'center', gap: spacing.sm },
});
