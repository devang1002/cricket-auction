import { TextStyle, Platform } from 'react-native';

const fontFamily = Platform.select({
  ios: 'System',
  android: 'Roboto',
  default: 'System',
});

export const typography = {
  fontFamily,

  // Font Sizes
  sizes: {
    xs: 11,
    sm: 13,
    md: 15,
    lg: 17,
    xl: 20,
    xxl: 24,
    xxxl: 30,
    display: 36,
  },

  // Line Heights
  lineHeights: {
    xs: 16,
    sm: 18,
    md: 22,
    lg: 24,
    xl: 28,
    xxl: 32,
    xxxl: 38,
    display: 44,
  },

  // Font Weights
  weights: {
    regular: '400' as TextStyle['fontWeight'],
    medium: '500' as TextStyle['fontWeight'],
    semibold: '600' as TextStyle['fontWeight'],
    bold: '700' as TextStyle['fontWeight'],
    heavy: '800' as TextStyle['fontWeight'],
  },

  // Pre-configured Heading and Text Styles
  presets: {
    display: {
      fontSize: 36,
      lineHeight: 44,
      fontWeight: '800' as TextStyle['fontWeight'],
      letterSpacing: -0.5,
    },
    h1: {
      fontSize: 28,
      lineHeight: 34,
      fontWeight: '700' as TextStyle['fontWeight'],
      letterSpacing: -0.3,
    },
    h2: {
      fontSize: 22,
      lineHeight: 28,
      fontWeight: '700' as TextStyle['fontWeight'],
      letterSpacing: -0.2,
    },
    h3: {
      fontSize: 18,
      lineHeight: 24,
      fontWeight: '600' as TextStyle['fontWeight'],
    },
    h4: {
      fontSize: 16,
      lineHeight: 22,
      fontWeight: '600' as TextStyle['fontWeight'],
    },
    subtitle1: {
      fontSize: 15,
      lineHeight: 22,
      fontWeight: '500' as TextStyle['fontWeight'],
    },
    subtitle2: {
      fontSize: 13,
      lineHeight: 18,
      fontWeight: '500' as TextStyle['fontWeight'],
    },
    body1: {
      fontSize: 15,
      lineHeight: 22,
      fontWeight: '400' as TextStyle['fontWeight'],
    },
    body2: {
      fontSize: 13,
      lineHeight: 18,
      fontWeight: '400' as TextStyle['fontWeight'],
    },
    caption: {
      fontSize: 11,
      lineHeight: 15,
      fontWeight: '400' as TextStyle['fontWeight'],
    },
    button: {
      fontSize: 15,
      lineHeight: 20,
      fontWeight: '600' as TextStyle['fontWeight'],
      letterSpacing: 0.2,
    },
    badge: {
      fontSize: 11,
      lineHeight: 14,
      fontWeight: '700' as TextStyle['fontWeight'],
      letterSpacing: 0.5,
      textTransform: 'uppercase' as TextStyle['textTransform'],
    },
    priceTag: {
      fontSize: 18,
      lineHeight: 24,
      fontWeight: '800' as TextStyle['fontWeight'],
      letterSpacing: 0.3,
    },
  },

  // Direct preset access
  display: { fontSize: 36, lineHeight: 44, fontWeight: '800' as TextStyle['fontWeight'], letterSpacing: -0.5 },
  h1: { fontSize: 28, lineHeight: 34, fontWeight: '700' as TextStyle['fontWeight'], letterSpacing: -0.3 },
  h2: { fontSize: 22, lineHeight: 28, fontWeight: '700' as TextStyle['fontWeight'], letterSpacing: -0.2 },
  h3: { fontSize: 18, lineHeight: 24, fontWeight: '600' as TextStyle['fontWeight'] },
  h4: { fontSize: 16, lineHeight: 22, fontWeight: '600' as TextStyle['fontWeight'] },
  body: { fontSize: 15, lineHeight: 22, fontWeight: '400' as TextStyle['fontWeight'] },
  bodyLarge: { fontSize: 17, lineHeight: 24, fontWeight: '400' as TextStyle['fontWeight'] },
  bodySmall: { fontSize: 13, lineHeight: 18, fontWeight: '400' as TextStyle['fontWeight'] },
  caption: { fontSize: 11, lineHeight: 15, fontWeight: '400' as TextStyle['fontWeight'] },
  label: { fontSize: 15, lineHeight: 20, fontWeight: '600' as TextStyle['fontWeight'], letterSpacing: 0.2 },
};

export type Typography = typeof typography;

