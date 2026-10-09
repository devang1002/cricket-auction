import { colors, Colors } from './colors';
import { typography, Typography } from './typography';
import { spacing, Spacing } from './spacing';
import { shadows, Shadows } from './shadows';
import { borderRadius, BorderRadius } from './borderRadius';

export const theme = {
  colors,
  typography,
  spacing,
  shadows,
  borderRadius,
  isDark: false,
};

export type Theme = typeof theme;

export { colors, typography, spacing, shadows, borderRadius };
export type { Colors, Typography, Spacing, Shadows, BorderRadius };
