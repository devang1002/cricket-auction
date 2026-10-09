import React, { useState, useMemo } from 'react';
import {
  View,
  TouchableOpacity,
  StyleSheet,
  ViewStyle,
  FlatList,
} from 'react-native';
import { AppText } from './AppText';
import { AppIcon } from './AppIcon';
import { AppModal } from './AppModal';
import { AppInput } from './AppInput';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';

export interface DropdownOption<T = string | number> {
  label: string;
  value: T;
  sublabel?: string;
}

export interface AppDropdownProps<T = string | number> {
  options: DropdownOption<T>[];
  selectedValue?: T | T[];
  onSelect: (value: T) => void;
  label?: string;
  placeholder?: string;
  searchable?: boolean;
  disabled?: boolean;
  error?: string;
  helperText?: string;
  multiSelect?: boolean;
  required?: boolean;
  containerStyle?: ViewStyle;
}

export const AppDropdown = <T extends string | number>({
  options,
  selectedValue,
  onSelect,
  label,
  placeholder = 'Select an option',
  searchable = false,
  disabled = false,
  error,
  helperText,
  multiSelect = false,
  required = false,
  containerStyle,
}: AppDropdownProps<T>) => {
  const [modalVisible, setModalVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const selectedLabel = useMemo(() => {
    if (selectedValue === undefined || selectedValue === null) return '';
    if (multiSelect && Array.isArray(selectedValue)) {
      const labels = options
        .filter((opt) => selectedValue.includes(opt.value))
        .map((opt) => opt.label);
      return labels.length > 0 ? labels.join(', ') : '';
    }
    const found = options.find((opt) => opt.value === selectedValue);
    return found ? found.label : '';
  }, [options, selectedValue, multiSelect]);

  const filteredOptions = useMemo(() => {
    if (!searchQuery.trim()) return options;
    const query = searchQuery.toLowerCase();
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(query) ||
        (opt.sublabel && opt.sublabel.toLowerCase().includes(query))
    );
  }, [options, searchQuery]);

  const handleSelect = (option: DropdownOption<T>) => {
    onSelect(option.value);
    if (!multiSelect) {
      setModalVisible(false);
      setSearchQuery('');
    }
  };

  const isSelected = (val: T) => {
    if (multiSelect && Array.isArray(selectedValue)) {
      return selectedValue.includes(val);
    }
    return selectedValue === val;
  };

  return (
    <View style={[styles.wrapper, containerStyle]}>
      {label && (
        <View style={styles.labelRow}>
          <AppText variant="subtitle2" color={colors.textPrimary} weight="600">
            {label}
          </AppText>
          {required && (
            <AppText variant="subtitle2" color={colors.danger} weight="700">
              {' *'}
            </AppText>
          )}
        </View>
      )}

      <TouchableOpacity
        activeOpacity={0.7}
        onPress={() => !disabled && setModalVisible(true)}
        disabled={disabled}
        style={[
          styles.trigger,
          !!error && styles.triggerError,
          disabled && styles.triggerDisabled,
        ]}
      >
        <AppText
          variant="body1"
          color={selectedLabel ? colors.textPrimary : colors.textMuted}
          numberOfLines={1}
          style={styles.triggerText}
        >
          {selectedLabel || placeholder}
        </AppText>
        <AppIcon name="chevron-down" size={20} color={colors.textSecondary} />
      </TouchableOpacity>

      {error ? (
        <AppText variant="caption" color={colors.danger} style={styles.errorText}>
          {error}
        </AppText>
      ) : helperText ? (
        <AppText variant="caption" color={colors.textMuted} style={styles.helperText}>
          {helperText}
        </AppText>
      ) : null}

      <AppModal
        visible={modalVisible}
        onClose={() => {
          setModalVisible(false);
          setSearchQuery('');
        }}
        title={label || placeholder}
      >
        {searchable && (
          <AppInput
            placeholder="Search..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            leftIcon="search"
            clearable
            containerStyle={styles.searchInput}
          />
        )}

        <FlatList
          data={filteredOptions}
          keyExtractor={(item) => item.value.toString()}
          style={styles.list}
          renderItem={({ item }) => {
            const active = isSelected(item.value);
            return (
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => handleSelect(item)}
                style={[styles.optionItem, active && styles.optionItemActive]}
              >
                <View style={styles.optionTextContainer}>
                  <AppText
                    variant="body1"
                    color={active ? colors.accent : colors.textPrimary}
                    weight={active ? '700' : '400'}
                  >
                    {item.label}
                  </AppText>
                  {item.sublabel && (
                    <AppText variant="caption" color={colors.textSecondary}>
                      {item.sublabel}
                    </AppText>
                  )}
                </View>
                {active && <AppIcon name="check" size={20} color={colors.accent} strokeWidth={2.5} />}
              </TouchableOpacity>
            );
          }}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <AppText variant="body2" color={colors.textMuted}>
                No options found
              </AppText>
            </View>
          }
        />
      </AppModal>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: spacing.md,
    width: '100%',
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    minHeight: 48,
  },
  triggerError: {
    borderColor: colors.danger,
    backgroundColor: colors.dangerLight,
  },
  triggerDisabled: {
    backgroundColor: colors.backgroundSecondary,
    borderColor: colors.borderLight,
  },
  triggerText: {
    flex: 1,
    marginRight: spacing.sm,
  },
  errorText: {
    marginTop: spacing.xs,
  },
  helperText: {
    marginTop: spacing.xs,
  },
  searchInput: {
    marginBottom: spacing.sm,
  },
  list: {
    maxHeight: 350,
  },
  optionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  optionItemActive: {
    backgroundColor: colors.accentMuted,
    borderRadius: borderRadius.sm,
  },
  optionTextContainer: {
    flex: 1,
    marginRight: spacing.sm,
  },
  emptyContainer: {
    padding: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
