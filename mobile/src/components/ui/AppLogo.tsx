import React from 'react';
import { View, Image, StyleSheet, StyleProp, ViewStyle, ImageStyle } from 'react-native';
import { AppText } from './AppText';
import { useTheme } from '../../store/ThemeContext';

export interface AppLogoProps {
  size?: number | 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'badge' | 'full' | 'round';
  showText?: boolean;
  tagline?: string;
  style?: StyleProp<ViewStyle>;
  imageStyle?: StyleProp<ImageStyle>;
}

const SIZE_MAP = {
  sm: 40,
  md: 64,
  lg: 96,
  xl: 140,
};

export const AppLogo: React.FC<AppLogoProps> = ({
  size = 'md',
  variant = 'badge',
  showText = false,
  tagline,
  style,
  imageStyle,
}) => {
  const { colors } = useTheme();
  const dimension = typeof size === 'number' ? size : SIZE_MAP[size] || 64;

  const imageSource =
    variant === 'full'
      ? require('../../assets/images/app_logo.png')
      : variant === 'round'
      ? require('../../assets/images/app_icon_round.png')
      : require('../../assets/images/app_icon.png');

  return (
    <View style={[styles.container, style]}>
      <View
        style={[
          styles.imageWrapper,
          {
            width: dimension,
            height: dimension,
            borderRadius: variant === 'round' ? dimension / 2 : dimension * 0.22,
            shadowColor: colors.primary || '#D4AF37',
          },
        ]}
      >
        <Image
          source={imageSource}
          style={[
            styles.image,
            {
              width: dimension,
              height: dimension,
              borderRadius: variant === 'round' ? dimension / 2 : dimension * 0.22,
            },
            imageStyle,
          ]}
          resizeMode="contain"
        />
      </View>

      {showText && (
        <View style={styles.textContainer}>
          <AppText variant="h2" weight="800" color={colors.textPrimary} align="center">
            CRICKET AUCTION
          </AppText>
          <AppText
            variant="subtitle2"
            weight="800"
            color={colors.gold || '#D4AF37'}
            align="center"
            style={styles.tagline}
          >
            {tagline || 'PREMIER LEAGUE PRO'}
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
  imageWrapper: {
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 8,
  },
  image: {
    overflow: 'hidden',
  },
  textContainer: {
    marginTop: 12,
    alignItems: 'center',
  },
  tagline: {
    letterSpacing: 2,
    marginTop: 2,
  },
});
