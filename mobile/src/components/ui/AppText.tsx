import React from 'react';
import { Text as RNText, TextProps as RNTextProps, StyleSheet, TextStyle, StyleProp } from 'react-native';
import { typography } from '../../theme/typography';
import { useTheme } from '../../store/ThemeContext';

export type TextVariant =
  | 'display'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'h4'
  | 'subtitle1'
  | 'subtitle2'
  | 'body1'
  | 'body2'
  | 'caption'
  | 'button'
  | 'badge'
  | 'priceTag';

export interface AppTextProps extends RNTextProps {
  variant?: TextVariant;
  color?: string;
  weight?: TextStyle['fontWeight'];
  align?: TextStyle['textAlign'];
  style?: StyleProp<TextStyle>;
  children?: React.ReactNode;
}

export const AppText: React.FC<AppTextProps> = ({
  variant = 'body1',
  color,
  weight,
  align = 'left',
  style,
  children,
  ...rest
}) => {
  const { colors } = useTheme();
  const presetStyle = typography.presets[variant] || typography.presets.body1;

  const resolvedColor = color || colors.textPrimary;

  const combinedStyle: TextStyle = {
    ...presetStyle,
    color: resolvedColor,
    textAlign: align,
    ...(weight ? { fontWeight: weight } : {}),
  };

  return (
    <RNText style={[styles.base, combinedStyle, style]} {...rest}>
      {children}
    </RNText>
  );
};

const styles = StyleSheet.create({
  base: {
    fontFamily: typography.fontFamily,
  },
});
