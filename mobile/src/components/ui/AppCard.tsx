import React from 'react';
import {
  View,
  TouchableOpacity,
  StyleSheet,
  ViewStyle,
  StyleProp,
} from 'react-native';
import { AppText } from './AppText';
import { AppGradient } from './AppGradient';
import { useTheme } from '../../store/ThemeContext';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';
import { shadows } from '../../theme/shadows';

export type CardVariant = 'elevated' | 'outlined' | 'filled' | 'highlighted' | 'gold' | 'gradient' | 'glass';

export interface AppCardProps {
  title?: string;
  subtitle?: string;
  rightElement?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  onPress?: () => void;
  variant?: CardVariant;
  gradient?: string[];
  padding?: number;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
}

export const AppCard: React.FC<AppCardProps> = ({
  title,
  subtitle,
  rightElement,
  children,
  footer,
  onPress,
  variant = 'elevated',
  gradient,
  padding = spacing.lg,
  style,
  contentStyle,
}) => {
  const { colors, isDark } = useTheme();

  const variantStyles: Record<CardVariant, ViewStyle> = {
    elevated: {
      backgroundColor: colors.surface,
      borderColor: colors.border,
      borderWidth: 1,
      ...shadows.sm,
    },
    outlined: {
      backgroundColor: colors.surface,
      borderColor: colors.border,
      borderWidth: 1.5,
    },
    filled: {
      backgroundColor: colors.backgroundSecondary,
      borderColor: colors.transparent,
      borderWidth: 0,
    },
    highlighted: {
      backgroundColor: colors.surfaceElevated,
      borderColor: colors.accent,
      borderWidth: 1.5,
      ...shadows.md,
    },
    gold: {
      backgroundColor: colors.surfaceElevated,
      borderColor: colors.gold,
      borderWidth: 1.5,
      ...shadows.md,
    },
    gradient: {
      backgroundColor: colors.transparent,
      borderColor: colors.borderLight,
      borderWidth: 1,
      ...shadows.md,
    },
    glass: {
      backgroundColor: colors.surfaceGlass,
      borderColor: colors.borderLight,
      borderWidth: 1,
      ...shadows.sm,
    },
  };

  const ContainerComponent = onPress ? TouchableOpacity : View;

  const cardContent = (
    <View style={[{ padding }, contentStyle]}>
      {(title || rightElement) && (
        <View style={styles.header}>
          <View style={styles.titleContainer}>
            {title && (
              <AppText variant="h4" color={colors.textPrimary} weight="700">
                {title}
              </AppText>
            )}
            {subtitle && (
              <AppText variant="caption" color={colors.textSecondary} style={styles.subtitle}>
                {subtitle}
              </AppText>
            )}
          </View>
          {rightElement && <View style={styles.rightElement}>{rightElement}</View>}
        </View>
      )}

      <View style={styles.body}>{children}</View>

      {footer && (
        <View style={[styles.footer, { borderTopColor: colors.border, borderTopWidth: 1 }]}>
          {footer}
        </View>
      )}
    </View>
  );

  if (variant === 'gradient' || gradient) {
    const activeGradient = gradient || (isDark ? colors.gradientCard : colors.gradientHero);
    return (
      <ContainerComponent
        onPress={onPress}
        activeOpacity={onPress ? 0.85 : 1}
        style={[styles.card, variantStyles.gradient, style]}
      >
        <AppGradient colors={activeGradient} borderRadius={borderRadius.lg}>
          {cardContent}
        </AppGradient>
      </ContainerComponent>
    );
  }

  return (
    <ContainerComponent
      onPress={onPress}
      activeOpacity={onPress ? 0.85 : 1}
      style={[
        styles.card,
        variantStyles[variant],
        style,
      ]}
    >
      {cardContent}
    </ContainerComponent>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  titleContainer: {
    flex: 1,
    marginRight: spacing.sm,
  },
  subtitle: {
    marginTop: 2,
  },
  rightElement: {
    alignItems: 'flex-end',
  },
  body: {},
  footer: {
    marginTop: spacing.md,
    paddingTop: spacing.md,
  },
});
