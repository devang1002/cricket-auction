import React, { useState } from 'react';
import {
  View,
  TextInput,
  TextInputProps,
  TouchableOpacity,
  StyleSheet,
  ViewStyle,
  TextStyle,
} from 'react-native';
import { AppText } from './AppText';
import { AppIcon, IconName } from './AppIcon';
import { useTheme } from '../../store/ThemeContext';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';

export interface AppInputProps extends Omit<TextInputProps, 'style'> {
  label?: string;
  error?: string;
  helperText?: string;
  leftIcon?: IconName;
  rightIcon?: IconName;
  onRightIconPress?: () => void;
  isPassword?: boolean;
  clearable?: boolean;
  containerStyle?: ViewStyle;
  inputStyle?: TextStyle;
  required?: boolean;
}

export const AppInput: React.FC<AppInputProps> = ({
  label,
  value,
  onChangeText,
  placeholder,
  error,
  helperText,
  leftIcon,
  rightIcon,
  onRightIconPress,
  isPassword = false,
  clearable = false,
  editable = true,
  containerStyle,
  inputStyle,
  required = false,
  multiline = false,
  numberOfLines = 1,
  ...rest
}) => {
  const { colors, isDark } = useTheme();
  const [isFocused, setIsFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const hasError = !!error;
  const isClearable = clearable && !!value && editable;

  const handleClear = () => {
    onChangeText?.('');
  };

  return (
    <View style={[styles.wrapper, containerStyle]}>
      {label && (
        <View style={styles.labelRow}>
          <AppText variant="subtitle2" color={colors.textPrimary} weight="700">
            {label}
          </AppText>
          {required && (
            <AppText variant="subtitle2" color={colors.danger} weight="700">
              {' *'}
            </AppText>
          )}
        </View>
      )}

      <View
        style={[
          styles.inputContainer,
          {
            backgroundColor: isDark ? colors.surface : colors.surfaceElevated,
            borderColor: hasError
              ? colors.danger
              : isFocused
              ? colors.borderFocused
              : colors.border,
          },
          multiline && { minHeight: numberOfLines * 24 + 28, alignItems: 'flex-start' },
          !editable && { backgroundColor: colors.backgroundSecondary, opacity: 0.6 },
        ]}
      >
        {leftIcon && (
          <AppIcon
            name={leftIcon}
            size={18}
            color={hasError ? colors.danger : isFocused ? colors.accent : colors.textMuted}
            style={styles.leftIcon}
          />
        )}

        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.textMuted}
          secureTextEntry={isPassword && !showPassword}
          editable={editable}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          multiline={multiline}
          numberOfLines={numberOfLines}
          style={[
            styles.input,
            {
              color: colors.textPrimary,
            },
            multiline && styles.multilineInput,
            inputStyle,
          ]}
          {...rest}
        />

        {isPassword && (
          <TouchableOpacity
            onPress={() => setShowPassword(!showPassword)}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            style={styles.rightIconButton}
            accessibilityRole="button"
            accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
          >
            <AppIcon
              name={showPassword ? 'eye-off' : 'eye'}
              size={18}
              color={colors.textSecondary}
            />
          </TouchableOpacity>
        )}

        {isClearable && !isPassword && (
          <TouchableOpacity
            onPress={handleClear}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            style={styles.rightIconButton}
            accessibilityRole="button"
            accessibilityLabel="Clear input"
          >
            <AppIcon name="x" size={16} color={colors.textMuted} />
          </TouchableOpacity>
        )}

        {rightIcon && !isPassword && !isClearable && (
          <TouchableOpacity
            onPress={onRightIconPress}
            disabled={!onRightIconPress}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            style={styles.rightIconButton}
          >
            <AppIcon name={rightIcon} size={18} color={colors.textSecondary} />
          </TouchableOpacity>
        )}
      </View>

      {(hasError || helperText) && (
        <AppText
          variant="caption"
          color={hasError ? colors.danger : colors.textMuted}
          weight="500"
          style={styles.helperText}
        >
          {error || helperText}
        </AppText>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: spacing.md,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    borderRadius: borderRadius.md,
    borderWidth: 1.5,
    paddingHorizontal: spacing.md,
  },
  input: {
    flex: 1,
    fontSize: 13.5,
    paddingVertical: spacing.sm,
  },
  multilineInput: {
    textAlignVertical: 'top',
    paddingTop: spacing.sm,
  },
  leftIcon: {
    marginRight: spacing.sm,
  },
  rightIconButton: {
    padding: spacing.xs,
    marginLeft: spacing.xs,
  },
  helperText: {
    marginTop: 4,
    marginLeft: spacing.xs,
  },
});
