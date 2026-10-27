import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, StatusBar, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '../../components/ui/AppText';
import { AppLogo } from '../../components/ui/AppLogo';
import { colors } from '../../theme/colors';

interface SplashScreenProps {
  onFinish: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onFinish }) => {
  const insets = useSafeAreaInsets();
  const logoScale = useRef(new Animated.Value(0.85)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // 1. Entrance animation
    Animated.parallel([
      Animated.spring(logoScale, {
        toValue: 1,
        friction: 6,
        tension: 40,
        useNativeDriver: true,
      }),
      Animated.timing(logoOpacity, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.timing(textOpacity, {
        toValue: 1,
        duration: 600,
        delay: 250,
        useNativeDriver: true,
      }),
      Animated.timing(progressAnim, {
        toValue: 1,
        duration: 1100,
        delay: 150,
        useNativeDriver: false,
      }),
    ]).start(() => {
      // 2. Smooth transition to home screen
      setTimeout(() => {
        onFinish();
      }, 350);
    });
  }, [onFinish, logoScale, logoOpacity, textOpacity, progressAnim]);

  const progressBarWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <StatusBar barStyle="dark-content" />

      {/* Subtle Ambient Radial Glow */}
      <View style={styles.ambientGlow} />

      {/* Centered Brand Emblem & Identity */}
      <View style={styles.centerContainer}>
        <Animated.View
          style={[
            styles.logoWrap,
            {
              opacity: logoOpacity,
              transform: [{ scale: logoScale }],
            },
          ]}
        >
          <View style={styles.logoRing}>
            <AppLogo size={90} variant="round" />
          </View>
        </Animated.View>

        <Animated.View style={[styles.brandTextWrap, { opacity: textOpacity }]}>
          <View style={styles.brandTitleRow}>
            <AppText variant="h1" weight="900" color="#0F172A" style={styles.brandTitle}>
              CRICKET
            </AppText>
            <AppText variant="h1" weight="900" color="#2563EB" style={styles.brandTitleAccent}>
              AUCTION
            </AppText>
          </View>
          <AppText variant="caption" weight="800" color="#64748B" style={styles.brandSubtitle}>
            PRO AUCTIONEERING & CRICHEROES ARENA
          </AppText>
        </Animated.View>
      </View>

      {/* Bottom Minimal Progress Indicator */}
      <View style={styles.footerContainer}>
        <View style={styles.track}>
          <Animated.View style={[styles.fill, { width: progressBarWidth }]} />
        </View>
        <AppText variant="caption" weight="700" color="#94A3B8" style={styles.footerCaption}>
          INITIALIZING ARENA
        </AppText>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF', // Clean Crisp White Canvas
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  ambientGlow: {
    position: 'absolute',
    top: '28%',
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: 'rgba(37, 99, 235, 0.05)',
    transform: [{ scale: 1.5 }],
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoWrap: {
    marginBottom: 24,
  },
  logoRing: {
    padding: 8,
    borderRadius: 60,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 6,
  },
  brandTextWrap: {
    alignItems: 'center',
  },
  brandTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandTitle: {
    fontSize: 28,
    letterSpacing: 2,
  },
  brandTitleAccent: {
    fontSize: 28,
    letterSpacing: 2,
  },
  brandSubtitle: {
    marginTop: 6,
    letterSpacing: 1.5,
    fontSize: 10,
  },
  footerContainer: {
    width: '100%',
    maxWidth: 240,
    alignItems: 'center',
    marginBottom: Platform.OS === 'ios' ? 24 : 32,
  },
  track: {
    width: '100%',
    height: 3.5,
    backgroundColor: '#F1F5F9',
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: 12,
  },
  fill: {
    height: '100%',
    backgroundColor: '#2563EB',
    borderRadius: 2,
  },
  footerCaption: {
    fontSize: 9,
    letterSpacing: 1.2,
  },
});
