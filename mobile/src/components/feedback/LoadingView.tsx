import React from 'react';
import { View, StyleSheet, ActivityIndicator } from 'react-native';
import { AppText } from '../ui/AppText';
import { useTheme } from '../../store/ThemeContext';

export interface LoadingViewProps {
  message?: string;
}

export const LoadingView: React.FC<LoadingViewProps> = ({ message = 'Loading...' }) => {
  const { colors } = useTheme();

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={colors.accent || colors.primary} />
      {message ? (
        <AppText variant="subtitle2" color={colors.textSecondary} style={styles.text}>
          {message}
        </AppText>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    minHeight: 200,
  },
  text: {
    marginTop: 12,
    textAlign: 'center',
  },
});
