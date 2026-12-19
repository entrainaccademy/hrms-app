// Centralised design tokens for Mireva Staff.

export const colors = {
  primary: '#493025',
  secondary: '#8B634B',
  background: '#F7F5F2',
  card: '#FFFFFF',
  text: '#242424',
  textMuted: '#6B645F',
  placeholder: '#9A918A',
  border: '#E7E1DA',
  borderStrong: '#D3C8BE',
  success: '#27815C',
  successSoft: '#E6F2EC',
  error: '#B64D45',
  errorSoft: '#F8E9E7',
  warning: '#9A6A14',
  warningSoft: '#F7EFDD',
  infoSoft: '#F1E9E3',
  neutralSoft: '#EEEAE5',
  onPrimary: '#FFFFFF',
  onPrimaryMuted: 'rgba(255,255,255,0.72)',
  overlay: 'rgba(36,36,36,0.45)',
  camera: '#1E1613',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 48,
};

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  pill: 999,
};

export const layout = {
  screenPadding: 20,
  touchTarget: 48,
  buttonHeight: 52,
  maxContentWidth: 560,
};

// Every variant sets size, weight and line-height. Text scales with the
// system font size up to the multiplier set in <AppText>.
export const typography = {
  display: { fontSize: 32, lineHeight: 40, fontWeight: '600', color: colors.text, letterSpacing: -0.5 },
  h1: { fontSize: 26, lineHeight: 34, fontWeight: '600', color: colors.text, letterSpacing: -0.3 },
  h2: { fontSize: 20, lineHeight: 28, fontWeight: '600', color: colors.text },
  h3: { fontSize: 17, lineHeight: 24, fontWeight: '500', color: colors.text },
  body: { fontSize: 16, lineHeight: 24, fontWeight: '400', color: colors.text },
  bodyStrong: { fontSize: 16, lineHeight: 24, fontWeight: '500', color: colors.text },
  small: { fontSize: 14, lineHeight: 20, fontWeight: '400', color: colors.textMuted },
  smallStrong: { fontSize: 14, lineHeight: 20, fontWeight: '500', color: colors.text },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '400', color: colors.textMuted },
  overline: { fontSize: 12, lineHeight: 16, fontWeight: '600', color: colors.textMuted, letterSpacing: 1, textTransform: 'uppercase' },
  button: { fontSize: 16, lineHeight: 22, fontWeight: '500' },
  clock: { fontSize: 40, lineHeight: 48, fontWeight: '600', color: colors.text, letterSpacing: -1, fontVariant: ['tabular-nums'] },
};

export const border = { width: 1, color: colors.border };

export const theme = { colors, spacing, radius, layout, typography };
