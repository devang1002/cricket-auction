import React from 'react';
import { ViewStyle, StyleProp } from 'react-native';
import { AppIcon, IconName } from '../ui/AppIcon';

export interface IconProps {
  size?: number;
  color?: string;
  style?: StyleProp<ViewStyle>;
  strokeWidth?: number;
}

const createIcon = (name: IconName) => {
  const IconComponent: React.FC<IconProps> = ({ size = 20, color, style, strokeWidth }) => (
    <AppIcon name={name} size={size} color={color} style={style} strokeWidth={strokeWidth} />
  );
  IconComponent.displayName = `Icon(${name})`;
  return IconComponent;
};

export const Shield = createIcon('shield');
export const Sparkles = createIcon('sparkles');
export const Trophy = createIcon('trophy');
export const Info = createIcon('info');
export const Award = createIcon('award');
export const Calendar = createIcon('calendar');
export const Users = createIcon('users');
export const User = createIcon('user');
export const UserIcon = createIcon('user');
export const Activity = createIcon('activity');
export const Newspaper = createIcon('newspaper');
export const Eye = createIcon('eye');
export const Share = createIcon('share');
export const Share2 = createIcon('share-2');
export const Star = createIcon('star');
export const MapPin = createIcon('map-pin');
export const TrendingUp = createIcon('trending-up');
export const TrendingDown = createIcon('trending-down');
export const Minus = createIcon('minus');
export const Target = createIcon('target');
export const Flame = createIcon('flame');
export const Zap = createIcon('zap');
export const Swords = createIcon('swords');
export const Sword = createIcon('sword');
export const Clock = createIcon('clock');
export const Check = createIcon('check');
export const X = createIcon('x');
export const Search = createIcon('search');
export const Filter = createIcon('filter');
export const Settings = createIcon('settings');
