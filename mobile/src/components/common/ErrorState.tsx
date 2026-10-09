import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { AppText } from '../ui/AppText';
import { AppIcon } from '../ui/AppIcon';
import { AppButton } from '../ui/AppButton';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';

export interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
  retryTitle?: string;
  compact?: boolean;
  style?: ViewStyle;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title = 'Something went wrong',
  message = 'We encountered an error loading this data. Please try again.',
  onRetry,
  retryTitle = 'Try Again',
  compact = false,
  style,
}) => {
  if (compact) {
    return (
      <View style={[styles.compactContainer, style]}>
        <AppIcon name="alert-triangle" size={18} color={colors.danger} />
        <AppText variant="body2" color={colors.danger} style={styles.compactMessage}>
          {message}
        </AppText>
        {onRetry && (
          <AppButton
            title={retryTitle}
            variant="ghost"
            size="sm"
            onPress={onRetry}
            fullWidth={false}
          />
        )}
      </View>
    );
  }

  return (
    <View style={[styles.container, style]}>
      <View style={styles.iconCircle}>
        <AppIcon name="alert-triangle" size={36} color={colors.danger} />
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
      <AppText
        variant="body2"
        color={colors.textSecondary}
        align="center"
        style={styles.description}
      >
        {message}
      </AppText>
      {onRetry && (
        <AppButton
          title={retryTitle}
          variant="primary"
          size="md"
          onPress={onRetry}
          leftIcon="refresh-cw"
          fullWidth={false}
          style={styles.retryBtn}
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
  compactContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: colors.dangerLight,
    borderRadius: borderRadius.md,
    marginVertical: spacing.xs,
  },
  compactMessage: {
    flex: 1,
    marginHorizontal: spacing.sm,
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: borderRadius.round,
    backgroundColor: colors.dangerLight,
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
  retryBtn: {
    minWidth: 160,
  },
});
