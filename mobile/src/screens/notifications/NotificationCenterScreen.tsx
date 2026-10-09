import React, { useState } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  AppText,
  AppCard,
  AppHeader,
  ScreenContainer,
  AppIcon,
  EmptyState,
} from '../../components';
import { useTheme } from '../../store/ThemeContext';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';
import { NotificationItem, NotificationType } from '../../types';

export const NotificationCenterScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { colors } = useTheme();

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const markAllAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  const getNotificationIcon = (type: NotificationType) => {
    switch (type) {
      case NotificationType.OutBid:
        return { name: 'alert-triangle' as const, color: colors.danger, bg: colors.dangerLight };
      case NotificationType.PlayerSold:
        return { name: 'trophy' as const, color: colors.gold, bg: colors.goldMuted };
      case NotificationType.PlayerUnsold:
        return { name: 'x-circle' as const, color: colors.textSecondary, bg: colors.backgroundSecondary };
      case NotificationType.AuctionStarted:
        return { name: 'gavel' as const, color: colors.accent, bg: colors.accentMuted };
      case NotificationType.PurseWarning:
        return { name: 'dollar-sign' as const, color: colors.warning, bg: colors.warningLight };
      default:
        return { name: 'info' as const, color: colors.accent, bg: colors.accentMuted };
    }
  };

  return (
    <ScreenContainer scrollable={false} padding={0} backgroundColor={colors.background}>
      <AppHeader
        title="Notifications"
        subtitle="Live Alerts & Auction Updates"
        showBack
        onBack={() => navigation.goBack()}
        rightElement={
          <TouchableOpacity onPress={markAllAsRead}>
            <AppText variant="caption" color={colors.gold} weight="800">
              MARK ALL READ
            </AppText>
          </TouchableOpacity>
        }
      />

      <FlatList
        data={notifications}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={[styles.listContent, { paddingBottom: 60 }]}
        renderItem={({ item }) => {
          const iconConfig = getNotificationIcon(item.type);
          return (
            <AppCard
              variant={item.isRead ? 'outlined' : 'highlighted'}
              padding={spacing.md}
              style={[styles.card, { backgroundColor: colors.surface, borderColor: item.isRead ? colors.border : colors.gold }]}
            >
              <View style={styles.cardRow}>
                <View style={[styles.iconBox, { backgroundColor: iconConfig.bg }]}>
                  <AppIcon name={iconConfig.name} size={20} color={iconConfig.color} />
                </View>

                <View style={styles.contentBox}>
                  <View style={styles.topLine}>
                    <AppText variant="subtitle1" weight="800" color={colors.textPrimary}>
                      {item.title}
                    </AppText>
                    {!item.isRead && <View style={[styles.unreadDot, { backgroundColor: colors.gold }]} />}
                  </View>

                  <AppText variant="body2" color={colors.textSecondary} style={styles.message}>
                    {item.message}
                  </AppText>
                </View>
              </View>
            </AppCard>
          );
        }}
        ListEmptyComponent={
          <EmptyState
            icon="bell"
            title="No Notifications"
            description="You are all caught up with all live auction events."
          />
        }
      />
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  listContent: {
    padding: spacing.lg,
  },
  card: {
    marginBottom: spacing.sm,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  contentBox: {
    flex: 1,
  },
  topLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: borderRadius.round,
  },
  message: {
    marginTop: 2,
    lineHeight: 18,
  },
});
