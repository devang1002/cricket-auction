import React from 'react';
import {
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  ViewStyle,
  TextStyle,
  View,
  StyleProp,
} from 'react-native';
import { AppText } from './AppText';
import { AppIcon, IconName } from './AppIcon';
import { AppGradient } from './AppGradient';
import { useTheme } from '../../store/ThemeContext';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';
import { shadows } from '../../theme/shadows';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'danger'
  | 'success'
  | 'gold'
  | 'gradient';

export type ButtonSize = 'sm' | 'md' | 'lg';

export interface AppButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  gradientColors?: string[];
  size?: ButtonSize;
  loading?: boolean;
  disabled?: boolean;
  leftIcon?: IconName;
  rightIcon?: IconName;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  accessibilityLabel?: string;
}

export const AppButton: React.FC<AppButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  gradientColors,
  size = 'md',
  loading = false,
  disabled = false,
  leftIcon,
  rightIcon,
  fullWidth = true,
  style,
  textStyle,
  accessibilityLabel,
}) => {
  const { colors, isDark } = useTheme();
  const isInteractive = !disabled && !loading;

  const sizeStyles: Record<
    ButtonSize,
    { container: ViewStyle; textVariant: 'button' | 'body2' | 'caption'; iconSize: number }
  > = {
    sm: {
      container: { height: 38, paddingHorizontal: spacing.md },
      textVariant: 'body2',
      iconSize: 16,
    },
    md: {
      container: { height: 48, paddingHorizontal: spacing.lg },
      textVariant: 'button',
      iconSize: 18,
    },
    lg: {
      container: { height: 56, paddingHorizontal: spacing.xl },
      textVariant: 'button',
      iconSize: 20,
    },
  };

  const isGradientVariant = variant === 'gold' || variant === 'primary' || variant === 'gradient' || !!gradientColors;

  let activeGradientColors: string[] | null = null;
  if (gradientColors) {
    activeGradientColors = gradientColors;
  } else if (variant === 'gold') {
    activeGradientColors = colors.gradientGold;
  } else if (variant === 'primary') {
    activeGradientColors = colors.gradientCyan;
  } else if (variant === 'gradient') {
    activeGradientColors = colors.gradientPrimary;
  }

  const variantStyles: Record<
    ButtonVariant,
    { bg: string; text: string; border?: string; shadow?: ViewStyle }
  > = {
    primary: {
      bg: colors.accent,
      text: colors.textInverse,
      shadow: shadows.sm,
    },
    secondary: {
      bg: colors.surfaceElevated,
      text: colors.textPrimary,
      border: colors.borderLight,
      shadow: shadows.sm,
    },
    outline: {
      bg: colors.transparent,
      text: colors.accent,
      border: colors.borderLight,
    },
    ghost: {
      bg: colors.transparent,
      text: colors.textSecondary,
    },
    danger: {
      bg: colors.danger,
      text: '#FFFFFF',
      shadow: shadows.sm,
    },
    success: {
      bg: colors.success,
      text: '#FFFFFF',
      shadow: shadows.sm,
    },
    gold: {
      bg: colors.goldDark,
      text: '#070C18',
      shadow: shadows.md,
    },
    gradient: {
      bg: colors.primary,
      text: colors.textPrimary,
      shadow: shadows.sm,
    },
  };

  const currentVariant = variantStyles[variant];
  const textColor = disabled
    ? colors.textDisabled
    : variant === 'gold'
    ? '#070C18'
    : currentVariant.text;

  const buttonContent = (
    <View style={styles.innerRow}>
      {loading ? (
        <ActivityIndicator
          size="small"
          color={textColor}
          style={styles.spinner}
        />
      ) : (
        <>
          {leftIcon && (
            <AppIcon
              name={leftIcon}
              size={sizeStyles[size].iconSize}
              color={textColor}
              style={styles.leftIcon}
            />
          )}

          <AppText
            variant={sizeStyles[size].textVariant}
            weight="800"
            color={textColor}
            style={[styles.text, textStyle]}
          >
            {title}
          </AppText>

          {rightIcon && (
            <AppIcon
              name={rightIcon}
              size={sizeStyles[size].iconSize}
              color={textColor}
              style={styles.rightIcon}
            />
          )}
        </>
      )}
    </View>
  );

  if (isGradientVariant && activeGradientColors && isInteractive) {
    return (
      <TouchableOpacity
        onPress={onPress}
        disabled={!isInteractive}
        activeOpacity={0.82}
        accessibilityLabel={accessibilityLabel || title}
        accessibilityRole="button"
        style={[
          styles.baseButton,
          sizeStyles[size].container,
          fullWidth && styles.fullWidth,
          disabled && styles.disabled,
          { borderRadius: borderRadius.md, paddingHorizontal: 0, paddingVertical: 0 },
          style,
        ]}
      >
        <AppGradient
          colors={activeGradientColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          borderRadius={borderRadius.md}
          style={[styles.gradientFill, sizeStyles[size].container]}
        >
          {buttonContent}
        </AppGradient>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={!isInteractive}
      activeOpacity={0.82}
      accessibilityLabel={accessibilityLabel || title}
      accessibilityRole="button"
      style={[
        styles.baseButton,
        sizeStyles[size].container,
        {
          backgroundColor: disabled ? colors.backgroundSecondary : currentVariant.bg,
          borderColor: currentVariant.border || colors.transparent,
          borderWidth: currentVariant.border ? 1.5 : 0,
        },
        currentVariant.shadow,
        fullWidth && styles.fullWidth,
        disabled && styles.disabled,
        style,
      ]}
    >
      {buttonContent}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  baseButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: borderRadius.md,
  },
  gradientFill: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullWidth: {
    width: '100%',
  },
  innerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: {
    opacity: 0.5,
  },
  leftIcon: {
    marginRight: spacing.sm,
  },
  rightIcon: {
    marginLeft: spacing.sm,
  },
  spinner: {
    marginRight: spacing.sm,
  },
  text: {
    textAlign: 'center',
    letterSpacing: 0.5,
  },
});
