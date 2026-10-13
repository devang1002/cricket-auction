import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { AppText } from '../ui/AppText';

export interface StatusBadgeProps {
  label: string;
  color?: string;
  bg?: string;
  bgColor?: string;
  dot?: boolean;
  size?: 'sm' | 'md' | 'lg';
  style?: ViewStyle;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  label,
  color = '#38BDF8',
  bg,
  bgColor,
  dot = false,
  size = 'md',
  style,
}) => {
  const activeBg = bg || bgColor || `${color}20`;
  const isSm = size === 'sm';

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: activeBg,
          borderColor: `${color}40`,
          paddingHorizontal: isSm ? 7 : 10,
          paddingVertical: isSm ? 2 : 4,
        },
        style,
      ]}
    >
      {dot && <View style={[styles.dot, { backgroundColor: color }]} />}
      <AppText
        variant={isSm ? 'caption' : 'badge'}
        weight="800"
        color={color}
        style={{ fontSize: isSm ? 10 : 11 }}
      >
        {label}
      </AppText>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 1,
    alignSelf: 'flex-start',
    gap: 4,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
});
