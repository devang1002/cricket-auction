import React from 'react';
import {
  View,
  TouchableOpacity,
  StyleSheet,
  ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from './AppText';
import { AppIcon, IconName } from './AppIcon';
import { AppGradient } from './AppGradient';
import { useTheme } from '../../store/ThemeContext';
import { spacing } from '../../theme/spacing';

export interface AppHeaderProps {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  showBack?: boolean;
  rightIcon?: IconName;
  onRightPress?: () => void;
  rightElement?: React.ReactNode;
  transparent?: boolean;
  withGradient?: boolean;
  style?: ViewStyle;
}

export const AppHeader: React.FC<AppHeaderProps> = ({
  title,
  subtitle,
  onBack,
  showBack = false,
  rightIcon,
  onRightPress,
  rightElement,
  transparent = false,
  withGradient = false,
  style,
}) => {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();

  const content = (
    <View
      style={[
        styles.container,
        { paddingTop: Math.max(insets.top, 12) },
        !withGradient && (transparent ? styles.transparent : { backgroundColor: colors.surface, borderBottomColor: colors.border, borderBottomWidth: 1 }),
        style,
      ]}
    >
      <View style={styles.content}>
        {showBack && (
          <TouchableOpacity
            onPress={onBack}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            style={[styles.backButton, { backgroundColor: colors.backgroundSecondary }]}
            accessibilityRole="button"
            accessibilityLabel="Back"
          >
            <AppIcon name="chevron-left" size={22} color={colors.textPrimary} />
          </TouchableOpacity>
        )}

        <View style={[styles.titleWrapper, !showBack && styles.titleNoBack]}>
          <AppText
            variant="h3"
            color={colors.textPrimary}
            weight="800"
            numberOfLines={1}
          >
            {title}
          </AppText>
          {subtitle && (
            <AppText
              variant="caption"
              color={colors.textSecondary}
              weight="600"
              numberOfLines={1}
            >
              {subtitle}
            </AppText>
          )}
        </View>

        <View style={styles.rightContainer}>
          {rightElement ? (
            rightElement
          ) : rightIcon ? (
            <TouchableOpacity
              onPress={onRightPress}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              style={[styles.rightIconButton, { backgroundColor: colors.backgroundSecondary }]}
            >
              <AppIcon name={rightIcon} size={20} color={colors.textPrimary} />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
    </View>
  );

  if (withGradient) {
    return (
      <AppGradient
        colors={isDark ? colors.gradientHero : ['#FFFFFF', '#F8FAFC']}
        style={[styles.gradientHeader, { borderBottomColor: colors.border, borderBottomWidth: 1 }]}
      >
        {content}
      </AppGradient>
    );
  }

  return content;
};

const styles = StyleSheet.create({
  container: {
    paddingBottom: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  gradientHeader: {
    width: '100%',
  },
  transparent: {
    backgroundColor: 'transparent',
    borderBottomWidth: 0,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  titleWrapper: {
    flex: 1,
    justifyContent: 'center',
  },
  titleNoBack: {
    paddingLeft: spacing.xs,
  },
  rightContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    minWidth: 40,
  },
  rightIconButton: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: spacing.xs,
  },
});
