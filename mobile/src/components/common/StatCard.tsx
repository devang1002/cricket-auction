import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { AppText } from '../ui/AppText';
import { AppIcon, IconName } from '../ui/AppIcon';
import { AppGradient } from '../ui/AppGradient';
import { useTheme } from '../../store/ThemeContext';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';
import { shadows } from '../../theme/shadows';

export interface StatCardProps {
  label: string;
  value: string | number;
  sublabel?: string;
  icon?: IconName;
  iconColor?: string;
  iconBgColor?: string;
  withGradient?: boolean;
  gradientColors?: string[];
  style?: ViewStyle;
}

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  sublabel,
  icon,
  iconColor,
  iconBgColor,
  withGradient = false,
  gradientColors,
  style,
}) => {
  const { colors, isDark } = useTheme();

  const effectiveIconColor = iconColor || colors.gold;
  const effectiveIconBg = iconBgColor || colors.goldMuted;

  const content = (
    <View style={[styles.innerContent, !withGradient && { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1 }]}>
      <View style={styles.topRow}>
        <AppText variant="caption" color={colors.textSecondary} weight="700" numberOfLines={1} style={{ flex: 1, marginRight: 4 }}>
          {label.toUpperCase()}
        </AppText>
        {icon && (
          <View style={[styles.iconBox, { backgroundColor: effectiveIconBg }]}>
            <AppIcon name={icon} size={16} color={effectiveIconColor} />
          </View>
        )}
      </View>

      <AppText variant="h2" color={colors.textPrimary} weight="800" style={styles.value}>
        {value}
      </AppText>

      {sublabel && (
        <AppText variant="caption" color={colors.textMuted} weight="600">
          {sublabel}
        </AppText>
      )}
    </View>
  );

  if (withGradient) {
    return (
      <View style={[styles.cardWrapper, style]}>
        <AppGradient
          colors={gradientColors || (isDark ? colors.gradientCard : colors.gradientHero)}
          borderRadius={borderRadius.lg}
          style={styles.gradientContainer}
        >
          {content}
        </AppGradient>
      </View>
    );
  }

  return <View style={[styles.cardWrapper, style]}>{content}</View>;
};

const styles = StyleSheet.create({
  cardWrapper: {
    flex: 1,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    ...shadows.sm,
  },
  gradientContainer: {
    flex: 1,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  innerContent: {
    flex: 1,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    justifyContent: 'space-between',
    minHeight: 92,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 30,
    marginBottom: spacing.xs,
  },
  iconBox: {
    width: 30,
    height: 30,
    borderRadius: borderRadius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  value: {
    marginVertical: 2,
  },
});
