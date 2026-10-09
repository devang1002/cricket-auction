import React, { useState } from 'react';
import {
  View,
  TouchableOpacity,
  StyleSheet,
  ViewStyle,
} from 'react-native';
import { AppText } from './AppText';
import { AppIcon } from './AppIcon';
import { AppModal } from './AppModal';
import { AppButton } from './AppButton';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';
import { formatDate } from '../../utils/dateUtils';

export interface AppDatePickerProps {
  value?: string | Date;
  onDateChange: (date: string) => void;
  label?: string;
  placeholder?: string;
  minDate?: Date;
  maxDate?: Date;
  disabled?: boolean;
  error?: string;
  required?: boolean;
  containerStyle?: ViewStyle;
}

export const AppDatePicker: React.FC<AppDatePickerProps> = ({
  value,
  onDateChange,
  label,
  placeholder = 'Select date',
  disabled = false,
  error,
  required = false,
  containerStyle,
}) => {
  const [modalVisible, setModalVisible] = useState(false);
  const currentDate = value ? new Date(value) : new Date();
  const [selectedYear, setSelectedYear] = useState(currentDate.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(currentDate.getMonth());
  const [selectedDay, setSelectedDay] = useState(currentDate.getDate());

  const daysInMonth = new Date(selectedYear, selectedMonth + 1, 0).getDate();
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];

  const handleConfirm = () => {
    const formattedDate = `${selectedYear}-${(selectedMonth + 1)
      .toString()
      .padStart(2, '0')}-${selectedDay.toString().padStart(2, '0')}`;
    onDateChange(formattedDate);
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
          {value ? formatDate(value, { format: 'medium' }) : placeholder}
        </AppText>
        <AppIcon name="calendar" size={20} color={colors.textSecondary} />
      </TouchableOpacity>

      {error && (
        <AppText variant="caption" color={colors.danger} style={styles.errorText}>
          {error}
        </AppText>
      )}

      <AppModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        title={label || 'Select Date'}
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
        <View style={styles.calendarContainer}>
          {/* Month & Year Controls */}
          <View style={styles.navRow}>
            <TouchableOpacity
              onPress={() => {
                if (selectedMonth === 0) {
                  setSelectedMonth(11);
                  setSelectedYear(selectedYear - 1);
                } else {
                  setSelectedMonth(selectedMonth - 1);
                }
              }}
              style={styles.navBtn}
            >
              <AppIcon name="chevron-left" size={20} color={colors.textPrimary} />
            </TouchableOpacity>

            <AppText variant="subtitle1" weight="700" color={colors.textPrimary}>
              {`${monthNames[selectedMonth]} ${selectedYear}`}
            </AppText>

            <TouchableOpacity
              onPress={() => {
                if (selectedMonth === 11) {
                  setSelectedMonth(0);
                  setSelectedYear(selectedYear + 1);
                } else {
                  setSelectedMonth(selectedMonth + 1);
                }
              }}
              style={styles.navBtn}
            >
              <AppIcon name="chevron-right" size={20} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>

          {/* Days Grid */}
          <View style={styles.daysGrid}>
            {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((d) => {
              const isCurrentSelected = d === selectedDay;
              return (
                <TouchableOpacity
                  key={d}
                  onPress={() => setSelectedDay(d)}
                  style={[styles.dayCell, isCurrentSelected && styles.dayCellActive]}
                >
                  <AppText
                    variant="body2"
                    weight={isCurrentSelected ? '700' : '400'}
                    color={isCurrentSelected ? colors.textInverse : colors.textPrimary}
                  >
                    {d}
                  </AppText>
                </TouchableOpacity>
              );
            })}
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
  calendarContainer: {
    paddingVertical: spacing.sm,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  navBtn: {
    padding: spacing.sm,
    backgroundColor: colors.backgroundSecondary,
    borderRadius: borderRadius.md,
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-start',
  },
  dayCell: {
    width: '14.28%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: borderRadius.round,
    marginVertical: spacing.xxs,
  },
  dayCellActive: {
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
