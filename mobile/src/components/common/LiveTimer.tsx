import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, ViewStyle } from 'react-native';
import { AppText } from '../ui/AppText';
import { AppIcon } from '../ui/AppIcon';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';

export interface LiveTimerProps {
  seconds: number;
  totalSeconds?: number;
  isPaused?: boolean;
  size?: 'sm' | 'md' | 'lg';
  style?: ViewStyle;
}

export const LiveTimer: React.FC<LiveTimerProps> = ({
  seconds,
  totalSeconds = 30,
  isPaused = false,
  size = 'md',
  style,
}) => {
  const pulseAnim = useRef(new Animated.Value(1)).current;

  const isUrgent = seconds <= 5 && seconds > 0 && !isPaused;
  const isWarning = seconds > 5 && seconds <= 12 && !isPaused;

  useEffect(() => {
    if (isUrgent) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.15,
            duration: 300,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 300,
            useNativeDriver: true,
          }),
        ])
      ).start();
    } else {
      pulseAnim.setValue(1);
    }
  }, [isUrgent, pulseAnim]);

  let timerColor = colors.accent;
  let timerBg = colors.accentMuted;

  if (isPaused) {
    timerColor = colors.warning;
    timerBg = colors.warningLight;
  } else if (isUrgent) {
    timerColor = colors.danger;
    timerBg = colors.dangerLight;
  } else if (isWarning) {
    timerColor = colors.goldDark;
    timerBg = colors.goldLight;
  }

  const dimensions = {
    sm: { box: 50, textVariant: 'subtitle1' as const, iconSize: 14 },
    md: { box: 72, textVariant: 'h2' as const, iconSize: 18 },
    lg: { box: 96, textVariant: 'h1' as const, iconSize: 24 },
  }[size];

  return (
    <View style={[styles.container, style]}>
      <Animated.View
        style={[
          styles.timerBox,
          {
            width: dimensions.box,
            height: dimensions.box,
            backgroundColor: timerBg,
            borderColor: timerColor,
            transform: [{ scale: pulseAnim }],
          },
        ]}
      >
        <AppIcon
          name="clock"
          size={dimensions.iconSize}
          color={timerColor}
          style={styles.icon}
        />
        <AppText
          variant={dimensions.textVariant}
          color={timerColor}
          weight="800"
        >
          {seconds}s
        </AppText>
      </Animated.View>

      {isPaused && (
        <View style={styles.pausedBadge}>
          <AppText variant="caption" color={colors.warningDark} weight="700">
            PAUSED
          </AppText>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  timerBox: {
    borderRadius: borderRadius.round,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    marginBottom: 2,
  },
  pausedBadge: {
    marginTop: spacing.xs,
    backgroundColor: colors.warningLight,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.pill,
  },
});
