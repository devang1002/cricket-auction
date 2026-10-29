import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../store/AuthContext';
import { AuthNavigator } from './AuthNavigator';
import { MainTabNavigator } from './MainTabNavigator';
import { LiveAuctionArenaScreen } from '../screens/auction/LiveAuctionArenaScreen';
import { AuctioneerHammerConsoleScreen } from '../screens/auction/AuctioneerHammerConsoleScreen';
import { AuctionScheduleScreen } from '../screens/auction/AuctionScheduleScreen';
import { TeamProfileScreen } from '../screens/teams/TeamProfileScreen';
import { SquadManagementScreen } from '../screens/teams/SquadManagementScreen';
import { PurseHistoryScreen } from '../screens/teams/PurseHistoryScreen';
import { PlayerDetailScreen } from '../screens/players/PlayerDetailScreen';
import { PlayerRegistrationScreen } from '../screens/players/PlayerRegistrationScreen';
import { PlayerApprovalScreen } from '../screens/players/PlayerApprovalScreen';
import { TournamentsFranchiseRegistrationScreen } from '../screens/tournaments/TournamentsFranchiseRegistrationScreen';
import { NotificationCenterScreen } from '../screens/notifications/NotificationCenterScreen';
import { HelpSupportScreen } from '../screens/profile/HelpSupportScreen';
import { RulesGuideScreen } from '../screens/profile/RulesGuideScreen';
import { SeasonManagementScreen } from '../screens/admin/SeasonManagementScreen';
import { SeasonHubScreen } from '../screens/admin/SeasonHubScreen';
import { AuctionManagementScreen } from '../screens/admin/AuctionManagementScreen';
import { RetentionReleaseScreen } from '../screens/admin/RetentionReleaseScreen';
import { AuctionRulesScreen } from '../screens/admin/AuctionRulesScreen';
import { AuditLogsScreen } from '../screens/admin/AuditLogsScreen';
import { RolePermissionManagementScreen } from '../screens/admin/RolePermissionManagementScreen';
import { PlayerProfileHubScreen } from '../screens/players/PlayerProfileHubScreen';
import { AuctionCommandCenterScreen } from '../screens/matches/AuctionCommandCenterScreen';
import { ScheduleMatchScreen } from '../screens/matches/ScheduleMatchScreen';
import { MatchHubScreen } from '../screens/matches/MatchHubScreen';
import { MatchDetailScreen } from '../screens/matches/MatchDetailScreen';
import { LiveScorerScreen } from '../screens/matches/LiveScorerScreen';
import { GuestScorecardScreen } from '../screens/matches/GuestScorecardScreen';
import { RankingsScreen } from '../screens/heroes/RankingsScreen';
import { RecordsScreen } from '../screens/heroes/RecordsScreen';
import { TournamentsListScreen } from '../screens/tournaments/TournamentsListScreen';
import { TournamentDetailScreen } from '../screens/tournaments/TournamentDetailScreen';
import { NewsListScreen } from '../screens/news/NewsListScreen';
import { NewsDetailScreen } from '../screens/news/NewsDetailScreen';
import { LeaderboardScreen } from '../screens/reports/LeaderboardScreen';
import { SplashScreen } from '../screens/splash/SplashScreen';
import { AppLoader } from '../components/ui/AppLoader';
import { RootStackParamList } from '../types/navigation';

const RootStack = createNativeStackNavigator<RootStackParamList>();

export const RootNavigator: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const [showSplash, setShowSplash] = React.useState<boolean>(true);

  if (showSplash) {
    return <SplashScreen onFinish={() => setShowSplash(false)} />;
  }

  return (
    <NavigationContainer>
      <RootStack.Navigator
        screenOptions={{
          headerShown: false,
          animation: 'fade',
        }}
        initialRouteName="MainTabs"
      >

        {/* When authenticated, render full MainTabNavigator; when unauthenticated, show only the Scorecard */}
        <RootStack.Screen
          name="MainTabs"
          component={isAuthenticated ? MainTabNavigator : GuestScorecardScreen}
        />
        <RootStack.Screen name="Auth" component={AuthNavigator} />
            <RootStack.Screen
              name="LiveAuctionArena"
              component={LiveAuctionArenaScreen}
              options={{ animation: 'fade_from_bottom' }}
            />
            <RootStack.Screen
              name="AuctioneerConsole"
              component={AuctioneerHammerConsoleScreen}
              options={{ presentation: 'modal' }}
            />
            <RootStack.Screen name="AuctionSchedule" component={AuctionScheduleScreen} />
            <RootStack.Screen name="TeamDetail" component={TeamProfileScreen} />
            <RootStack.Screen name="SquadManagement" component={SquadManagementScreen} />
            <RootStack.Screen name="PurseTransactions" component={PurseHistoryScreen} />
            <RootStack.Screen name="PlayerDetail" component={PlayerDetailScreen} />
            <RootStack.Screen
              name="PlayerRegistration"
              component={PlayerRegistrationScreen}
              options={{ presentation: 'modal' }}
            />
            <RootStack.Screen name="PlayerApproval" component={PlayerApprovalScreen} />
            <RootStack.Screen
              name="RegisterFranchise"
              component={TournamentsFranchiseRegistrationScreen}
            />
            <RootStack.Screen
              name="TournamentsFranchiseRegistration"
              component={TournamentsFranchiseRegistrationScreen}
            />
            <RootStack.Screen name="NotificationCenter" component={NotificationCenterScreen} />
            <RootStack.Screen name="HelpSupport" component={HelpSupportScreen} />
            <RootStack.Screen name="RulesGuide" component={RulesGuideScreen} />
            <RootStack.Screen name="SeasonManagement" component={SeasonManagementScreen} />
            <RootStack.Screen name="SeasonHub" component={SeasonHubScreen} />
            <RootStack.Screen name="AuctionManagement" component={AuctionManagementScreen} />
            <RootStack.Screen name="RetentionRelease" component={RetentionReleaseScreen} />
            <RootStack.Screen name="AuctionRulesConfig" component={AuctionRulesScreen} />
            <RootStack.Screen name="AuditLogs" component={AuditLogsScreen} />
            <RootStack.Screen name="RolePermissionManagement" component={RolePermissionManagementScreen} />
            <RootStack.Screen name="PlayerProfileHub" component={PlayerProfileHubScreen} />
            {/* CricketHeroes Match Engine, Tournaments & Intelligence */}
            <RootStack.Screen name="AuctionCommandCenter" component={AuctionCommandCenterScreen} />
            <RootStack.Screen name="MatchHub" component={MatchHubScreen} />
            <RootStack.Screen name="ScheduleMatch" component={ScheduleMatchScreen} />
            <RootStack.Screen name="MatchDetail" component={MatchDetailScreen} />
            <RootStack.Screen name="LiveScorer" component={LiveScorerScreen} />
            <RootStack.Screen name="HeroRankings" component={RankingsScreen} />
            <RootStack.Screen name="Rankings" component={RankingsScreen} />
            <RootStack.Screen name="Records" component={RecordsScreen} />
            <RootStack.Screen name="TournamentsList" component={TournamentsListScreen} />
            <RootStack.Screen name="TournamentDetail" component={TournamentDetailScreen} />
            <RootStack.Screen name="NewsList" component={NewsListScreen} />
            <RootStack.Screen name="NewsDetail" component={NewsDetailScreen} />
            <RootStack.Screen name="Leaderboard" component={LeaderboardScreen} />
      </RootStack.Navigator>
    </NavigationContainer>
  );
};
