import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { AppText } from '../ui/AppText';
import { AppIcon, IconName } from '../ui/AppIcon';
import { AppButton } from '../ui/AppButton';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';

export interface EmptyStateProps {
  icon?: IconName | React.ReactNode;
  title: string;
  description?: string;
  actionTitle?: string;
  onActionPress?: () => void;
  style?: ViewStyle;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon = 'search',
  title,
  description,
  actionTitle,
  onActionPress,
  style,
}) => {
  return (
    <View style={[styles.container, style]}>
      <View style={styles.iconCircle}>
        {React.isValidElement(icon) ? (
          icon
        ) : (
          <AppIcon name={(icon as IconName) || 'search'} size={36} color={colors.textSecondary} />
        )}
      </View>
      <AppText
        variant="h3"
        color={colors.textPrimary}
        weight="700"
        align="center"
        style={styles.title}
      >
        {title}
      </AppText>
      {description && (
        <AppText
          variant="body2"
          color={colors.textSecondary}
          align="center"
          style={styles.description}
        >
          {description}
        </AppText>
      )}
      {actionTitle && onActionPress && (
        <AppButton
          title={actionTitle}
          variant="outline"
          size="md"
          onPress={onActionPress}
          fullWidth={false}
          style={styles.actionBtn}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: spacing.xxxl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: borderRadius.round,
    backgroundColor: colors.backgroundSecondary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  title: {
    marginBottom: spacing.xs,
  },
  description: {
    maxWidth: 280,
    marginBottom: spacing.lg,
  },
  actionBtn: {
    minWidth: 160,
  },
});
