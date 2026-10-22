import React from 'react';
import {
  View,
  ScrollView,
  RefreshControl,
  StatusBar,
  StyleSheet,
  ViewStyle,
  KeyboardAvoidingView,
  Platform,
  StatusBarStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../store/ThemeContext';
import { AppGradient } from '../ui/AppGradient';
import { spacing } from '../../theme/spacing';

export interface ScreenContainerProps {
  children: React.ReactNode;
  scrollable?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  safeAreaTop?: boolean;
  safeAreaBottom?: boolean;
  hasTabBar?: boolean;
  backgroundColor?: string;
  withGradient?: boolean;
  gradientColors?: string[];
  padding?: number;
  style?: ViewStyle;
  contentContainerStyle?: ViewStyle;
  statusBarStyle?: StatusBarStyle;
}

export const ScreenContainer: React.FC<ScreenContainerProps> = ({
  children,
  scrollable = true,
  refreshing = false,
  onRefresh,
  safeAreaTop = true,
  safeAreaBottom = true,
  hasTabBar = false,
  backgroundColor,
  withGradient = false,
  gradientColors,
  padding = spacing.lg,
  style,
  contentContainerStyle,
  statusBarStyle,
}) => {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();

  const activeBg = backgroundColor || colors.background;
  const effectiveStatusBarStyle: StatusBarStyle =
    statusBarStyle || (isDark ? 'light-content' : 'dark-content');

  const containerStyle: ViewStyle = {
    flex: 1,
    backgroundColor: withGradient ? 'transparent' : activeBg,
    paddingTop: safeAreaTop ? insets.top : 0,
    paddingBottom: safeAreaBottom && !hasTabBar ? insets.bottom : 0,
  };

  const keyboardBehavior = Platform.OS === 'ios' ? 'padding' : undefined;
  const bottomPadding = (hasTabBar ? 100 : 32) + insets.bottom;

  const innerContent = (
    <KeyboardAvoidingView
      behavior={keyboardBehavior}
      style={styles.flexOne}
    >
      {scrollable ? (
        <ScrollView
          style={styles.flexOne}
          contentContainerStyle={[
            {
              paddingHorizontal: padding,
              paddingTop: spacing.md,
              paddingBottom: bottomPadding,
            },
            contentContainerStyle,
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          refreshControl={
            onRefresh ? (
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                colors={[colors.gold, colors.accent]}
                tintColor={colors.gold}
              />
            ) : undefined
          }
        >
          {children}
        </ScrollView>
      ) : (
        <View
          style={[
            styles.flexOne,
            {
              paddingHorizontal: padding,
              paddingTop: padding === 0 ? 0 : spacing.md,
              paddingBottom: padding === 0 ? 0 : (hasTabBar ? 90 + insets.bottom : insets.bottom),
            },
            contentContainerStyle,
          ]}
        >
          {children}
        </View>
      )}
    </KeyboardAvoidingView>
  );

  return (
    <View style={[containerStyle, style]}>
      <StatusBar barStyle={effectiveStatusBarStyle} />
      {withGradient ? (
        <AppGradient
          colors={gradientColors || (isDark ? colors.gradientHero : ['#FFFFFF', '#F8FAFC'])}
          style={styles.flexOne}
        >
          {innerContent}
        </AppGradient>
      ) : (
        innerContent
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  flexOne: {
    flex: 1,
  },
});
