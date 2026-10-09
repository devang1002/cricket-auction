import React from 'react';
import {
  TouchableOpacity,
  StyleSheet,
  ViewStyle,
  View,
} from 'react-native';
import { AppText } from './AppText';
import { AppIcon } from './AppIcon';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';

export interface AppCheckboxProps {
  checked: boolean;
  onToggle: (checked: boolean) => void;
  label?: string;
  sublabel?: string;
  disabled?: boolean;
  error?: string;
  style?: ViewStyle;
}

export const AppCheckbox: React.FC<AppCheckboxProps> = ({
  checked,
  onToggle,
  label,
  sublabel,
  disabled = false,
  error,
  style,
}) => {
  return (
    <View style={style}>
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={() => !disabled && onToggle(!checked)}
        disabled={disabled}
        style={[styles.container, disabled && styles.disabled]}
      >
        <View
          style={[
            styles.checkbox,
            checked && styles.checkboxChecked,
            !!error && styles.checkboxError,
          ]}
        >
          {checked && <AppIcon name="check" size={14} color={colors.textInverse} strokeWidth={3} />}
        </View>

        {(label || sublabel) && (
          <View style={styles.labelContainer}>
            {label && (
              <AppText variant="subtitle2" color={colors.textPrimary} weight="500">
                {label}
              </AppText>
            )}
            {sublabel && (
              <AppText variant="caption" color={colors.textSecondary}>
                {sublabel}
              </AppText>
            )}
          </View>
        )}
      </TouchableOpacity>

      {error && (
        <AppText variant="caption" color={colors.danger} style={styles.errorText}>
          {error}
        </AppText>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: spacing.xs,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: borderRadius.xs,
    borderWidth: 2,
    borderColor: colors.borderDark,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
    marginTop: 1,
  },
  checkboxChecked: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  checkboxError: {
    borderColor: colors.danger,
  },
  labelContainer: {
    flex: 1,
  },
  errorText: {
    marginTop: spacing.xxs,
    marginLeft: 30,
  },
  disabled: {
    opacity: 0.5,
  },
});
