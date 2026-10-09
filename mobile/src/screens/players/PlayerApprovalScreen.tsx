import React, { useState, useEffect } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  AppText,
  AppCard,
  AppHeader,
  Badge,
  AppButton,
  AppModal,
  AppDropdown,
  AppInput,
  ScreenContainer,
  AppLoader,
  EmptyState,
} from '../../components';
import { playerService } from '../../services/api/playerService';
import { useTheme } from '../../store/ThemeContext';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';
import { PlayerRegistration, PlayerCategory } from '../../types';
import { formatCurrency } from '../../utils/currencyFormatter';
import { PLAYER_TYPE_CONFIG } from '../../constants/cricketConstants';

export const PlayerApprovalScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { colors, isDark } = useTheme();
  const [registrations, setRegistrations] = useState<PlayerRegistration[]>([]);
  const [categories, setCategories] = useState<PlayerCategory[]>([]);
  const [selectedReg, setSelectedReg] = useState<PlayerRegistration | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<number>(1);
  const [basePrice, setBasePrice] = useState<string>('200000');
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);

  useEffect(() => {
    loadPending();
  }, []);

  const loadPending = async () => {
    try {
      const [regRes, catRes] = await Promise.all([
        playerService.getPendingRegistrations(),
        playerService.getCategories(),
      ]);

      if (regRes.success && regRes.data) {
        setRegistrations(regRes.data);
      }
      if (catRes.success && catRes.data) {
        setCategories(catRes.data);
        if (catRes.data.length > 0) setSelectedCategory(catRes.data[0].id);
      }
    } catch {
      // Fallback
    } finally {
      setLoading(false);
    }
  };

  const handleOpenApprove = (reg: PlayerRegistration) => {
    setSelectedReg(reg);
    setBasePrice(reg.basePrice ? reg.basePrice.toString() : '200000');
    setModalVisible(true);
  };

  const handleConfirmApprove = async () => {
    if (!selectedReg) return;
    setActionLoading(true);

    try {
      const res = await playerService.approveRegistration(
        selectedReg.id,
        selectedCategory,
        parseInt(basePrice, 10) || 200000
      );

      if (res.success) {
        Alert.alert('Approved', `${selectedReg.playerName} has been approved for auction.`);
        setModalVisible(false);
        loadPending();
      } else {
        Alert.alert('Error', res.message || 'Failed to approve registration');
      }
    } catch {
      Alert.alert('Error', 'Network error occurred');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async (reg: PlayerRegistration) => {
    Alert.alert('Reject Registration', `Are you sure you want to reject ${reg.playerName}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Reject',
        style: 'destructive',
        onPress: async () => {
          const res = await playerService.rejectRegistration(reg.id, 'Does not meet criteria');
          if (res.success) {
            loadPending();
          }
        },
      },
    ]);
  };

  return (
    <ScreenContainer scrollable={false} padding={0}>
      <AppHeader
        title="Registration Approvals"
        subtitle={`${registrations.length} Pending Players`}
        showBack
        onBack={() => navigation.goBack()}
      />

      {loading ? (
        <AppLoader message="Loading pending registrations..." />
      ) : (
        <FlatList
          data={registrations}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={[styles.listContent, { paddingBottom: 60 }]}
          renderItem={({ item }) => {
            const roleConfig = PLAYER_TYPE_CONFIG[item.playerType] || PLAYER_TYPE_CONFIG[1];
            return (
              <AppCard variant="outlined" padding={spacing.md} style={styles.card}>
                <View style={styles.cardRow}>
                  <View style={styles.info}>
                    <AppText variant="subtitle1" weight="800" color={colors.textPrimary}>
                      {item.playerName}
                    </AppText>
                    <AppText variant="caption" color={colors.textSecondary}>
                      {item.country || 'India'} • {roleConfig.label}
                    </AppText>
                    <AppText variant="caption" color={colors.accent} weight="700" style={styles.baseTag}>
                      Requested Base: {formatCurrency(item.basePrice)}
                    </AppText>
                  </View>

                  <View style={styles.actions}>
                    <AppButton
                      title="Approve"
                      variant="success"
                      size="sm"
                      onPress={() => handleOpenApprove(item)}
                      fullWidth={false}
                    />
                    <AppButton
                      title="Reject"
                      variant="ghost"
                      size="sm"
                      onPress={() => handleReject(item)}
                      fullWidth={false}
                    />
                  </View>
                </View>
              </AppCard>
            );
          }}
          ListEmptyComponent={
            <EmptyState
              icon="check-circle"
              title="All Caught Up!"
              description="No pending player registrations waiting for approval."
            />
          }
        />
      )}

      {/* Approve Category Assignment Modal */}
      <AppModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        title="Approve Player"
        subtitle={selectedReg?.playerName}
        footer={
          <View style={styles.modalFooter}>
            <AppButton
              title="Cancel"
              variant="ghost"
              size="md"
              onPress={() => setModalVisible(false)}
              style={styles.halfBtn}
            />
            <AppButton
              title="Confirm Approval"
              variant="primary"
              size="md"
              onPress={handleConfirmApprove}
              loading={actionLoading}
              style={styles.halfBtn}
            />
          </View>
        }
      >
        <AppDropdown
          label="Assign Auction Category / Set"
          options={categories.map((c) => ({
            label: `${c.name} (Default: ${formatCurrency(c.defaultBasePrice)})`,
            value: c.id,
          }))}
          selectedValue={selectedCategory}
          onSelect={(v) => {
            setSelectedCategory(v as number);
            const found = categories.find((c) => c.id === v);
            if (found) setBasePrice(found.defaultBasePrice.toString());
          }}
          required
        />

        <AppInput
          label="Confirmed Base Price (INR ₹)"
          value={basePrice}
          onChangeText={setBasePrice}
          leftIcon="dollar-sign"
          keyboardType="numeric"
          required
        />
      </AppModal>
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
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  info: {
    flex: 1,
  },
  baseTag: {
    marginTop: 4,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  modalFooter: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  halfBtn: {
    flex: 1,
  },
});
