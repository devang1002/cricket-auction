import React, { useState, useEffect } from 'react';
import { View, StyleSheet, FlatList } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import {
  AppText,
  AppCard,
  AppHeader,
  Badge,
  ScreenContainer,
  AppLoader,
  EmptyState,
  AppIcon,
} from '../../components';
import { teamService } from '../../services/api/teamService';
import { useTheme } from '../../store/ThemeContext';
import { spacing } from '../../theme/spacing';
import { TeamPurseTransaction, TransactionType } from '../../types';
import { formatCurrency } from '../../utils/currencyFormatter';
import { formatDate } from '../../utils/dateUtils';

export const PurseHistoryScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { colors, isDark } = useTheme();
  const teamId = route.params?.teamId || 1;
  const teamName = route.params?.teamName || 'Purse History';

  const [transactions, setTransactions] = useState<TeamPurseTransaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTransactions();
  }, [teamId]);

  const loadTransactions = async () => {
    try {
      const res = await teamService.getPurseHistory(teamId);
      if (res.success && res.data) {
        setTransactions(res.data);
      }
    } catch {
      // Fallback
    } finally {
      setLoading(false);
    }
  };

  const getTransactionDetails = (type: TransactionType) => {
    switch (type) {
      case TransactionType.InitialAllocation:
        return { label: 'Initial Budget', isCredit: true, color: colors.info };
      case TransactionType.PlayerPurchase:
        return { label: 'Player Buy', isCredit: false, color: colors.danger };
      case TransactionType.Retention:
        return { label: 'Retention', isCredit: false, color: colors.roleAllRounder };
      case TransactionType.Refund:
        return { label: 'Refund', isCredit: true, color: colors.success };
      case TransactionType.Penalty:
        return { label: 'Fine / Penalty', isCredit: false, color: colors.danger };
      default:
        return { label: 'Adjustment', isCredit: false, color: colors.secondary };
    }
  };

  return (
    <ScreenContainer scrollable={false} padding={0}>
      <AppHeader
        title={teamName}
        subtitle="Purse & Budget Transaction Ledger"
        showBack
        onBack={() => navigation.goBack()}
      />

      {loading ? (
        <AppLoader message="Loading purse transactions..." />
      ) : (
        <FlatList
          data={transactions}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={[styles.listContent, { paddingBottom: 60 }]}
          renderItem={({ item }) => {
            const config = getTransactionDetails(item.transactionType);
            return (
              <AppCard variant="outlined" padding={spacing.md} style={styles.card}>
                <View style={styles.row}>
                  <View style={styles.leftCol}>
                    <View style={styles.titleRow}>
                      <Badge label={config.label} color={config.color} size="sm" />
                      <AppText variant="caption" color={colors.textSecondary}>
                        {formatDate(item.createdAt, { showTime: true })}
                      </AppText>
                    </View>

                    {item.playerName && (
                      <AppText variant="subtitle2" weight="700" color={colors.textPrimary} style={styles.playerName}>
                        {item.playerName}
                      </AppText>
                    )}

                    {item.description && (
                      <AppText variant="caption" color={colors.textSecondary}>
                        {item.description}
                      </AppText>
                    )}
                  </View>

                  <View style={styles.rightCol}>
                    <AppText
                      variant="subtitle1"
                      weight="800"
                      color={config.isCredit ? colors.successDark : colors.danger}
                    >
                      {config.isCredit ? '+' : '-'}{formatCurrency(item.amount)}
                    </AppText>
                    <AppText variant="caption" color={colors.textMuted}>
                      Bal: {formatCurrency(item.balanceAfter)}
                    </AppText>
                  </View>
                </View>
              </AppCard>
            );
          }}
          ListEmptyComponent={
            <EmptyState
              icon="dollar-sign"
              title="No Transactions"
              description="No purse transactions found for this team."
            />
          }
        />
      )}
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  listContent: {
    padding: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  card: {
    marginBottom: spacing.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  leftCol: {
    flex: 1,
    marginRight: spacing.sm,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: 4,
  },
  playerName: {
    marginVertical: 2,
  },
  rightCol: {
    alignItems: 'flex-end',
  },
});
