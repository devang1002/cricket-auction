import React from 'react';
import {
  View,
  ActivityIndicator,
  StyleSheet,
  ViewStyle,
  Modal,
} from 'react-native';
import { AppText } from './AppText';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';
import { shadows } from '../../theme/shadows';

export interface AppLoaderProps {
  size?: 'small' | 'large';
  color?: string;
  message?: string;
  fullScreen?: boolean;
  style?: ViewStyle;
}

export const AppLoader: React.FC<AppLoaderProps> = ({
  size = 'large',
  color = colors.accent,
  message,
  fullScreen = false,
  style,
}) => {
  if (fullScreen) {
    return (
      <Modal transparent visible animationType="fade">
        <View style={styles.overlay}>
          <View style={styles.dialog}>
            <ActivityIndicator size={size} color={color} />
            {message && (
              <AppText
                variant="subtitle2"
                color={colors.textPrimary}
                weight="600"
                style={styles.message}
              >
                {message}
              </AppText>
            )}
          </View>
        </View>
      </Modal>
    );
  }

  return (
    <View style={[styles.container, style]}>
      <ActivityIndicator size={size} color={color} />
      {message && (
        <AppText
          variant="caption"
          color={colors.textSecondary}
          weight="500"
          style={styles.inlineMessage}
        >
          {message}
        </AppText>
      )}
    </View>
  );
};

export const SkeletonBox: React.FC<{
  width?: number | string;
  height?: number;
  radius?: number;
  style?: ViewStyle;
}> = ({ width = '100%', height = 20, radius = borderRadius.sm, style }) => {
  return (
    <View
      style={[
        {
          width: width as any,
          height,
          borderRadius: radius,
          backgroundColor: colors.borderLight,
        },
        style,
      ]}
    />
  );
};

const styles = StyleSheet.create({
  container: {
    padding: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inlineMessage: {
    marginTop: spacing.sm,
  },
  overlay: {
    flex: 1,
    backgroundColor: colors.backdrop,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dialog: {
    backgroundColor: colors.surface,
    padding: spacing.xxl,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 140,
    ...shadows.lg,
  },
  message: {
    marginTop: spacing.md,
    textAlign: 'center',
  },
});
