import React, { useState } from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { AppDatePicker } from './AppDatePicker';
import { AppTimePicker } from './AppTimePicker';
import { spacing } from '../../theme/spacing';

export interface AppDateTimePickerProps {
  dateValue?: string;
  timeValue?: string;
  onDateChange: (date: string) => void;
  onTimeChange: (time: string) => void;
  dateLabel?: string;
  timeLabel?: string;
  required?: boolean;
  dateError?: string;
  timeError?: string;
  disabled?: boolean;
  containerStyle?: ViewStyle;
}

export const AppDateTimePicker: React.FC<AppDateTimePickerProps> = ({
  dateValue,
  timeValue,
  onDateChange,
  onTimeChange,
  dateLabel = 'Date',
  timeLabel = 'Time',
  required = false,
  dateError,
  timeError,
  disabled = false,
  containerStyle,
}) => {
  return (
    <View style={[styles.row, containerStyle]}>
      <View style={styles.flexItem}>
        <AppDatePicker
          value={dateValue}
          onDateChange={onDateChange}
          label={dateLabel}
          required={required}
          error={dateError}
          disabled={disabled}
        />
      </View>
      <View style={styles.flexItem}>
        <AppTimePicker
          value={timeValue}
          onTimeChange={onTimeChange}
          label={timeLabel}
          required={required}
          error={timeError}
          disabled={disabled}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.md,
    width: '100%',
  },
  flexItem: {
    flex: 1,
  },
});
