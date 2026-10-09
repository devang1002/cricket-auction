import React from 'react';
import {
  TouchableOpacity,
  StyleSheet,
  ViewStyle,
  View,
} from 'react-native';
import { AppText } from './AppText';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';

export interface RadioOption<T = string | number> {
  label: string;
  value: T;
  sublabel?: string;
  disabled?: boolean;
}

export interface AppRadioButtonProps<T = string | number> {
  selected: boolean;
  onSelect: () => void;
  label?: string;
  sublabel?: string;
  disabled?: boolean;
  style?: ViewStyle;
}

export const AppRadioButton: React.FC<AppRadioButtonProps> = ({
  selected,
  onSelect,
  label,
  sublabel,
  disabled = false,
  style,
}) => {
  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={() => !disabled && onSelect()}
      disabled={disabled}
      style={[styles.container, disabled && styles.disabled, style]}
    >
      <View style={[styles.outerCircle, selected && styles.outerCircleSelected]}>
        {selected && <View style={styles.innerCircle} />}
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
  );
};

export interface AppRadioGroupProps<T = string | number> {
  options: RadioOption<T>[];
  selectedValue: T;
  onValueChange: (value: T) => void;
  style?: ViewStyle;
}

export const AppRadioGroup = <T extends string | number>({
  options,
  selectedValue,
  onValueChange,
  style,
}: AppRadioGroupProps<T>) => {
  return (
    <View style={style}>
      {options.map((option) => (
        <AppRadioButton
          key={option.value.toString()}
          label={option.label}
          sublabel={option.sublabel}
          selected={selectedValue === option.value}
          disabled={option.disabled}
          onSelect={() => onValueChange(option.value)}
        />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: spacing.sm,
  },
  outerCircle: {
    width: 22,
    height: 22,
    borderRadius: borderRadius.round,
    borderWidth: 2,
    borderColor: colors.borderDark,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
    marginTop: 1,
  },
  outerCircleSelected: {
    borderColor: colors.accent,
  },
  innerCircle: {
    width: 10,
    height: 10,
    borderRadius: borderRadius.round,
    backgroundColor: colors.accent,
  },
  labelContainer: {
    flex: 1,
  },
  disabled: {
    opacity: 0.5,
  },
});
