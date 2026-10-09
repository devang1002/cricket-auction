import React, { useState } from 'react';
import {
  View,
  TouchableOpacity,
  StyleSheet,
  ViewStyle,
  ScrollView,
} from 'react-native';
import { AppText } from './AppText';
import { AppIcon } from './AppIcon';
import { AppModal } from './AppModal';
import { AppButton } from './AppButton';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';
import { formatTime } from '../../utils/dateUtils';

export interface AppTimePickerProps {
  value?: string;
  onTimeChange: (time: string) => void;
  label?: string;
  placeholder?: string;
  disabled?: boolean;
  error?: string;
  required?: boolean;
  containerStyle?: ViewStyle;
}

export const AppTimePicker: React.FC<AppTimePickerProps> = ({
  value,
  onTimeChange,
  label,
  placeholder = 'Select time',
  disabled = false,
  error,
  required = false,
  containerStyle,
}) => {
  const [modalVisible, setModalVisible] = useState(false);
  const [hours, setHours] = useState(10);
  const [minutes, setMinutes] = useState(0);
  const [period, setPeriod] = useState<'AM' | 'PM'>('AM');

  const handleConfirm = () => {
    let h24 = hours;
    if (period === 'PM' && hours < 12) h24 += 12;
    if (period === 'AM' && hours === 12) h24 = 0;

    const formatted = `${h24.toString().padStart(2, '0')}:${minutes
      .toString()
      .padStart(2, '0')}:00`;
    onTimeChange(formatted);
    setModalVisible(false);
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
          color={value ? colors.textPrimary : colors.textMuted}
          style={styles.triggerText}
        >
          {value ? formatTime(value) : placeholder}
        </AppText>
        <AppIcon name="clock" size={20} color={colors.textSecondary} />
      </TouchableOpacity>

      {error && (
        <AppText variant="caption" color={colors.danger} style={styles.errorText}>
          {error}
        </AppText>
      )}

      <AppModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        title={label || 'Select Time'}
        footer={
          <View style={styles.modalFooter}>
            <AppButton
              title="Cancel"
              variant="ghost"
              size="md"
              onPress={() => setModalVisible(false)}
              style={styles.footerBtn}
            />
            <AppButton
              title="Confirm"
              variant="primary"
              size="md"
              onPress={handleConfirm}
              style={styles.footerBtn}
            />
          </View>
        }
      >
        <View style={styles.pickerRow}>
          {/* Hours */}
          <View style={styles.column}>
            <AppText variant="caption" color={colors.textSecondary} align="center" style={styles.colHeader}>
              Hour
            </AppText>
            <ScrollView style={styles.scrollColumn} showsVerticalScrollIndicator={false}>
              {Array.from({ length: 12 }, (_, i) => i + 1).map((h) => {
                const isSelected = hours === h;
                return (
                  <TouchableOpacity
                    key={h}
                    onPress={() => setHours(h)}
                    style={[styles.item, isSelected && styles.itemSelected]}
                  >
                    <AppText
                      variant="body1"
                      weight={isSelected ? '700' : '400'}
                      color={isSelected ? colors.accent : colors.textPrimary}
                    >
                      {h.toString().padStart(2, '0')}
                    </AppText>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          <AppText variant="h3" color={colors.textSecondary} style={styles.separator}>
            :
          </AppText>

          {/* Minutes */}
          <View style={styles.column}>
            <AppText variant="caption" color={colors.textSecondary} align="center" style={styles.colHeader}>
              Minute
            </AppText>
            <ScrollView style={styles.scrollColumn} showsVerticalScrollIndicator={false}>
              {[0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55].map((m) => {
                const isSelected = minutes === m;
                return (
                  <TouchableOpacity
                    key={m}
                    onPress={() => setMinutes(m)}
                    style={[styles.item, isSelected && styles.itemSelected]}
                  >
                    <AppText
                      variant="body1"
                      weight={isSelected ? '700' : '400'}
                      color={isSelected ? colors.accent : colors.textPrimary}
                    >
                      {m.toString().padStart(2, '0')}
                    </AppText>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          {/* AM/PM */}
          <View style={[styles.column, styles.periodColumn]}>
            <TouchableOpacity
              onPress={() => setPeriod('AM')}
              style={[styles.periodBtn, period === 'AM' && styles.periodBtnActive]}
            >
              <AppText
                variant="button"
                color={period === 'AM' ? colors.textInverse : colors.textPrimary}
              >
                AM
              </AppText>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setPeriod('PM')}
              style={[styles.periodBtn, period === 'PM' && styles.periodBtnActive]}
            >
              <AppText
                variant="button"
                color={period === 'PM' ? colors.textInverse : colors.textPrimary}
              >
                PM
              </AppText>
            </TouchableOpacity>
          </View>
        </View>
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
  },
  errorText: {
    marginTop: spacing.xs,
  },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
  },
  column: {
    width: 70,
    height: 180,
  },
  colHeader: {
    marginBottom: spacing.xs,
  },
  scrollColumn: {
    flex: 1,
  },
  separator: {
    marginHorizontal: spacing.sm,
    marginTop: 20,
  },
  item: {
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: borderRadius.sm,
    marginVertical: 2,
  },
  itemSelected: {
    backgroundColor: colors.accentMuted,
  },
  periodColumn: {
    justifyContent: 'center',
    marginLeft: spacing.lg,
    height: 120,
    width: 60,
  },
  periodBtn: {
    paddingVertical: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: borderRadius.md,
    backgroundColor: colors.backgroundSecondary,
    marginVertical: spacing.xs,
  },
  periodBtnActive: {
    backgroundColor: colors.accent,
  },
  modalFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  footerBtn: {
    flex: 1,
  },
});
