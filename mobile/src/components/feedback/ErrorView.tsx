import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { AppText } from '../ui/AppText';
import { AppIcon } from '../ui/AppIcon';
import { useTheme } from '../../store/ThemeContext';

export interface ErrorViewProps {
  message?: string;
  onRetry?: () => void;
}

export const ErrorView: React.FC<ErrorViewProps> = ({
  message = 'An error occurred while loading data',
  onRetry,
}) => {
  const { colors } = useTheme();

  return (
    <View style={styles.container}>
      <View style={[styles.iconCircle, { backgroundColor: colors.dangerLight }]}>
        <AppIcon name="alert-triangle" size={28} color={colors.danger} />
      </View>
      <AppText variant="subtitle1" weight="800" color={colors.textPrimary} align="center" style={styles.title}>
        Something Went Wrong
      </AppText>
      <AppText variant="body2" color={colors.textSecondary} align="center" style={styles.message}>
        {message}
      </AppText>
      {onRetry && (
        <TouchableOpacity
          onPress={onRetry}
          style={[styles.retryBtn, { backgroundColor: colors.primary }]}
          activeOpacity={0.8}
        >
          <AppText variant="button" color="#FFFFFF" weight="800">
            Try Again
          </AppText>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 200,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  title: {
    marginBottom: 6,
  },
  message: {
    marginBottom: 16,
    maxWidth: 280,
  },
  retryBtn: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
  },
});
