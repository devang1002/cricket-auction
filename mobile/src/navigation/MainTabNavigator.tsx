import React from 'react';
import { StyleSheet, Platform } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HomeScreen } from '../screens/dashboard/HomeScreen';
import { AuctionScheduleScreen } from '../screens/auction/AuctionScheduleScreen';
import { TournamentsListScreen } from '../screens/tournaments/TournamentsListScreen';
import { TeamsDirectoryScreen } from '../screens/teams/TeamsDirectoryScreen';
import { PlayersDirectoryScreen } from '../screens/players/PlayersDirectoryScreen';
import { ProfileScreen } from '../screens/profile/ProfileScreen';
import { AppIcon } from '../components/ui/AppIcon';
import { AppText } from '../components/ui/AppText';
import { useTheme } from '../store/ThemeContext';
import { MainTabParamList } from '../types/navigation';

const Tab = createBottomTabNavigator<MainTabParamList>();

export const MainTabNavigator: React.FC = () => {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const bottomInset = Math.max(insets.bottom, Platform.OS === 'android' ? 10 : 20);

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: true,
        tabBarStyle: {
          backgroundColor: isDark ? colors.surface : colors.surfaceElevated,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          height: Platform.OS === 'ios' ? 88 : 64 + bottomInset,
          paddingBottom: bottomInset,
          paddingTop: 8,
          elevation: 20,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -4 },
          shadowOpacity: isDark ? 0.35 : 0.08,
          shadowRadius: 10,
        },
        tabBarActiveTintColor: colors.gold,
        tabBarInactiveTintColor: colors.textSecondary,
      }}
    >
      <Tab.Screen
        name="HomeTab"
        component={HomeScreen}
        options={{
          tabBarLabel: ({ focused, color }) => (
            <AppText
              variant="caption"
              color={color}
              weight={focused ? '800' : '500'}
              style={styles.tabLabel}
            >
              Home
            </AppText>
          ),
          tabBarIcon: ({ color, focused }) => (
            <AppIcon name="home" size={focused ? 23 : 21} color={color} />
          ),
        }}
      />

      <Tab.Screen
        name="AuctionsTab"
        component={AuctionScheduleScreen}
        options={{
          tabBarLabel: ({ focused, color }) => (
            <AppText
              variant="caption"
              color={color}
              weight={focused ? '800' : '500'}
              style={styles.tabLabel}
            >
              Auctions
            </AppText>
          ),
          tabBarIcon: ({ color, focused }) => (
            <AppIcon name="gavel" size={focused ? 23 : 21} color={color} />
          ),
        }}
      />

      <Tab.Screen
        name="HeroesTab"
        component={TournamentsListScreen}
        options={{
          tabBarLabel: ({ focused, color }) => (
            <AppText
              variant="caption"
              color={color}
              weight={focused ? '800' : '500'}
              style={styles.tabLabel}
            >
              Heroes
            </AppText>
          ),
          tabBarIcon: ({ color, focused }) => (
            <AppIcon name="trophy" size={focused ? 23 : 21} color={color} />
          ),
        }}
      />

      <Tab.Screen
        name="TeamsTab"
        component={TeamsDirectoryScreen}
        options={{
          tabBarLabel: ({ focused, color }) => (
            <AppText
              variant="caption"
              color={color}
              weight={focused ? '800' : '500'}
              style={styles.tabLabel}
            >
              Teams
            </AppText>
          ),
          tabBarIcon: ({ color, focused }) => (
            <AppIcon name="shield" size={focused ? 23 : 21} color={color} />
          ),
        }}
      />

      <Tab.Screen
        name="PlayersTab"
        component={PlayersDirectoryScreen}
        options={{
          tabBarLabel: ({ focused, color }) => (
            <AppText
              variant="caption"
              color={color}
              weight={focused ? '800' : '500'}
              style={styles.tabLabel}
            >
              Players
            </AppText>
          ),
          tabBarIcon: ({ color, focused }) => (
            <AppIcon name="user" size={focused ? 23 : 21} color={color} />
          ),
        }}
      />

      <Tab.Screen
        name="ReportsTab"
        component={ProfileScreen}
        options={{
          tabBarLabel: ({ focused, color }) => (
            <AppText
              variant="caption"
              color={color}
              weight={focused ? '800' : '500'}
              style={styles.tabLabel}
            >
              Account
            </AppText>
          ),
          tabBarIcon: ({ color, focused }) => (
            <AppIcon name="settings" size={focused ? 23 : 21} color={color} />
          ),
        }}
      />
    </Tab.Navigator>
  );
};

const styles = StyleSheet.create({
  tabLabel: {
    marginTop: 2,
  },
});
