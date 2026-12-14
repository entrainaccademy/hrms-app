import { colors } from '../theme';

// Shared tone → colour mapping for badges, icon circles and banners.
export const tones = {
  success: { fg: colors.success, bg: colors.successSoft },
  error: { fg: colors.error, bg: colors.errorSoft },
  warning: { fg: colors.warning, bg: colors.warningSoft },
  info: { fg: colors.secondary, bg: colors.infoSoft },
  neutral: { fg: colors.textMuted, bg: colors.neutralSoft },
  primary: { fg: colors.primary, bg: colors.infoSoft },
};
