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
    xs: 10,
    sm: 12,
    md: 13,
    lg: 15,
    xl: 17,
    xxl: 20,
    xxxl: 23,
    display: 26,
  },

  // Line Heights
  lineHeights: {
    xs: 14,
    sm: 16,
    md: 18,
    lg: 20,
    xl: 22,
    xxl: 26,
    xxxl: 29,
    display: 32,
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
      fontSize: 26,
      lineHeight: 32,
      fontWeight: '800' as TextStyle['fontWeight'],
      letterSpacing: -0.4,
    },
    h1: {
      fontSize: 20,
      lineHeight: 26,
      fontWeight: '700' as TextStyle['fontWeight'],
      letterSpacing: -0.3,
    },
    h2: {
      fontSize: 17,
      lineHeight: 22,
      fontWeight: '700' as TextStyle['fontWeight'],
      letterSpacing: -0.2,
    },
    h3: {
      fontSize: 15,
      lineHeight: 20,
      fontWeight: '600' as TextStyle['fontWeight'],
    },
    h4: {
      fontSize: 13.5,
      lineHeight: 18,
      fontWeight: '600' as TextStyle['fontWeight'],
    },
    subtitle1: {
      fontSize: 13,
      lineHeight: 18,
      fontWeight: '500' as TextStyle['fontWeight'],
    },
    subtitle2: {
      fontSize: 12,
      lineHeight: 16,
      fontWeight: '500' as TextStyle['fontWeight'],
    },
    body1: {
      fontSize: 13,
      lineHeight: 18,
      fontWeight: '400' as TextStyle['fontWeight'],
    },
    body2: {
      fontSize: 12,
      lineHeight: 16,
      fontWeight: '400' as TextStyle['fontWeight'],
    },
    caption: {
      fontSize: 10.5,
      lineHeight: 14,
      fontWeight: '400' as TextStyle['fontWeight'],
    },
    button: {
      fontSize: 13.5,
      lineHeight: 18,
      fontWeight: '600' as TextStyle['fontWeight'],
      letterSpacing: 0.2,
    },
    badge: {
      fontSize: 10,
      lineHeight: 13,
      fontWeight: '700' as TextStyle['fontWeight'],
      letterSpacing: 0.4,
      textTransform: 'uppercase' as TextStyle['textTransform'],
    },
    priceTag: {
      fontSize: 15,
      lineHeight: 20,
      fontWeight: '800' as TextStyle['fontWeight'],
      letterSpacing: 0.2,
    },
  },

  // Direct preset access
  display: { fontSize: 26, lineHeight: 32, fontWeight: '800' as TextStyle['fontWeight'], letterSpacing: -0.4 },
  h1: { fontSize: 20, lineHeight: 26, fontWeight: '700' as TextStyle['fontWeight'], letterSpacing: -0.3 },
  h2: { fontSize: 17, lineHeight: 22, fontWeight: '700' as TextStyle['fontWeight'], letterSpacing: -0.2 },
  h3: { fontSize: 15, lineHeight: 20, fontWeight: '600' as TextStyle['fontWeight'] },
  h4: { fontSize: 13.5, lineHeight: 18, fontWeight: '600' as TextStyle['fontWeight'] },
  body: { fontSize: 13, lineHeight: 18, fontWeight: '400' as TextStyle['fontWeight'] },
  bodyLarge: { fontSize: 15, lineHeight: 20, fontWeight: '400' as TextStyle['fontWeight'] },
  bodySmall: { fontSize: 12, lineHeight: 16, fontWeight: '400' as TextStyle['fontWeight'] },
  caption: { fontSize: 10.5, lineHeight: 14, fontWeight: '400' as TextStyle['fontWeight'] },
  label: { fontSize: 13.5, lineHeight: 18, fontWeight: '600' as TextStyle['fontWeight'], letterSpacing: 0.2 },
};

export type Typography = typeof typography;

