import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { AppText } from '../ui/AppText';
import { AppGradient } from '../ui/AppGradient';
import { useTheme } from '../../store/ThemeContext';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';

export interface BadgeProps {
  label: string;
  color?: string;
  bgColor?: string;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'solid' | 'subtle' | 'outline' | 'gradient';
  gradientColors?: string[];
  style?: ViewStyle;
}

export const Badge: React.FC<BadgeProps> = ({
  label,
  color,
  bgColor,
  size = 'md',
  variant = 'subtle',
  gradientColors,
  style,
}) => {
  const { colors, isDark } = useTheme();
  const effectiveColor = color || colors.accent;

  const sizeStyles: Record<
    'sm' | 'md' | 'lg',
    { paddingHorizontal: number; paddingVertical: number; textVariant: 'badge' | 'caption' }
  > = {
    sm: { paddingHorizontal: spacing.xs, paddingVertical: 2, textVariant: 'caption' },
    md: { paddingHorizontal: spacing.sm, paddingVertical: 4, textVariant: 'badge' },
    lg: { paddingHorizontal: spacing.md, paddingVertical: 6, textVariant: 'badge' },
  };

  const currentSize = sizeStyles[size];

  let background = bgColor || `${effectiveColor}22`;
  let textColor = effectiveColor;
  let borderColor = 'transparent';

  if (variant === 'solid') {
    background = effectiveColor;
    textColor = '#FFFFFF';
  } else if (variant === 'outline') {
    background = 'transparent';
    textColor = effectiveColor;
    borderColor = `${effectiveColor}66`;
  }

  const content = (
    <AppText
      variant={currentSize.textVariant}
      color={variant === 'gradient' ? '#070C18' : textColor}
      weight="800"
    >
      {label}
    </AppText>
  );

  if (variant === 'gradient' || gradientColors) {
    return (
      <View style={[styles.badgeContainer, style]}>
        <AppGradient
          colors={gradientColors || colors.gradientGold}
          borderRadius={borderRadius.pill}
          style={{
            paddingHorizontal: currentSize.paddingHorizontal,
            paddingVertical: currentSize.paddingVertical,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {content}
        </AppGradient>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: background,
          borderColor,
          borderWidth: variant === 'outline' ? 1 : 0,
          paddingHorizontal: currentSize.paddingHorizontal,
          paddingVertical: currentSize.paddingVertical,
        },
        style,
      ]}
    >
      {content}
    </View>
  );
};

const styles = StyleSheet.create({
  badgeContainer: {
    borderRadius: borderRadius.pill,
    alignSelf: 'flex-start',
    overflow: 'hidden',
  },
  badge: {
    borderRadius: borderRadius.pill,
    alignSelf: 'flex-start',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
