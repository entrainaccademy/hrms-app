import { forwardRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';
import AppText from './AppText';
import Icon from './Icon';
import { colors, layout, radius, spacing } from '../theme';

const Input = forwardRef(function Input(
  { label, icon, error, helper, secureTextEntry, multiline, style, fieldStyle, ...rest },
  ref,
) {
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(!!secureTextEntry);
  const borderColor = error ? colors.error : focused ? colors.primary : colors.border;

  return (
    <View style={style}>
      {label ? <AppText variant="smallStrong" style={styles.label}>{label}</AppText> : null}
      <View style={[styles.field, multiline && styles.multiline, fieldStyle, { borderColor }]}>
        {icon ? <Icon name={icon} size={20} color={colors.textMuted} style={styles.icon} /> : null}
        <TextInput
          ref={ref}
          style={[styles.input, multiline && styles.inputMultiline]}
          placeholderTextColor={colors.placeholder}
          secureTextEntry={hidden}
          multiline={multiline}
          textAlignVertical={multiline ? 'top' : 'center'}
          accessibilityLabel={label}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          maxFontSizeMultiplier={1.35}
          {...rest}
        />
        {secureTextEntry ? (
          <Pressable
            onPress={() => setHidden((h) => !h)}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
            style={styles.toggle}
          >
            <Icon name={hidden ? 'eye-outline' : 'eye-off-outline'} size={20} color={colors.textMuted} />
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <View style={styles.msgRow}>
          <Icon name="alert-circle-outline" size={16} color={colors.error} />
          <AppText variant="caption" color={colors.error}>{error}</AppText>
        </View>
      ) : helper ? (
        <AppText variant="caption" style={styles.msgRow}>{helper}</AppText>
      ) : null}
    </View>
  );
});

export default Input;

const styles = StyleSheet.create({
  label: { marginBottom: spacing.sm },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: layout.buttonHeight,
    borderWidth: 1,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    paddingHorizontal: spacing.lg,
  },
  multiline: { alignItems: 'flex-start', paddingVertical: spacing.md },
  icon: { marginRight: spacing.md },
  input: { flex: 1, fontSize: 16, color: colors.text, paddingVertical: spacing.md, ...Platform.select({ web: { outlineStyle: 'none' }, default: {} }) },
  inputMultiline: { minHeight: 96 },
  toggle: { minWidth: 32, minHeight: 32, alignItems: 'center', justifyContent: 'center' },
  msgRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginTop: spacing.sm },
});
