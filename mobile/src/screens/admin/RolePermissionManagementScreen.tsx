import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Modal,
  RefreshControl,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  ScreenContainer,
  AppHeader,
  AppIcon,
} from '../../components';
import { useTheme } from '../../store/ThemeContext';
import { useAuth } from '../../store/AuthContext';
import { useDialog } from '../../store/DialogContext';
import { authService } from '../../services/api/authService';
import { teamService } from '../../services/api/teamService';
import { formatRoleType } from '../../utils/formatters';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';

export const RolePermissionManagementScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { colors } = useTheme();
  const { user: currentUser, isSuperAdmin } = useAuth();
  const { showSuccess, showError, confirm } = useDialog();

  const [activeTab, setActiveTab] = useState<'users' | 'permissions'>('users');
  const [refreshing, setRefreshing] = useState(false);

  // Tab 1: Users State
  const [users, setUsers] = useState<any[]>([]);
  const [teams, setTeams] = useState<any[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [userSearch, setUserSearch] = useState('');
  const [selectedRoleFilter, setSelectedRoleFilter] = useState<string>('all');

  // Edit User Modal State
  const [isEditUserModalOpen, setIsEditUserModalOpen] = useState(false);
  const [selectedUserForEdit, setSelectedUserForEdit] = useState<any | null>(null);
  const [editRoleType, setEditRoleType] = useState<number>(5); // Default Viewer
  const [editTeamId, setEditTeamId] = useState<number | undefined>(undefined);
  const [editIsActive, setEditIsActive] = useState<boolean>(true);
  const [isSavingUser, setIsSavingUser] = useState(false);

  // Tab 2: Permissions Matrix State
  const [roles, setRoles] = useState<any[]>([]);
  const [permissions, setPermissions] = useState<any[]>([]);
  const [loadingRolesPerms, setLoadingRolesPerms] = useState(true);
  const [selectedRoleId, setSelectedRoleId] = useState<number>(4); // Default TeamManager
  const [selectedPermissionIds, setSelectedPermissionIds] = useState<number[]>([]);
  const [isSavingPerms, setIsSavingPerms] = useState(false);
  const [permSearch, setPermSearch] = useState('');

  const fetchUsersAndTeams = useCallback(async () => {
    try {
      setLoadingUsers(true);
      const [usersRes, teamsRes] = await Promise.all([
        authService.getUsers(1, 150).catch(() => ({ data: [] } as any)),
        teamService.getTeams({ pageSize: 150 }).catch(() => ({ data: [] } as any)),
      ]);

      const uList = usersRes.data?.items || (Array.isArray(usersRes.data) ? usersRes.data : []);
      setUsers(uList);

      const tList = teamsRes.data?.items || (Array.isArray(teamsRes.data) ? teamsRes.data : []);
      setTeams(tList);
    } catch (e) {
      console.warn('Failed to load users or teams', e);
    } finally {
      setLoadingUsers(false);
    }
  }, []);

  const fetchRolesAndPermissions = useCallback(async () => {
    try {
      setLoadingRolesPerms(true);
      const [rolesRes, permsRes] = await Promise.all([
        authService.getRoles().catch(() => ({ data: [] } as any)),
        authService.getPermissions().catch(() => ({ data: [] } as any)),
      ]);

      const rList = Array.isArray(rolesRes.data) ? rolesRes.data : [];
      const pList = Array.isArray(permsRes.data) ? permsRes.data : [];
      setRoles(rList);
      setPermissions(pList);

      if (rList.length > 0) {
        const teamMgrRole = rList.find((r: any) => r.name?.toLowerCase().includes('team') || r.name?.toLowerCase().includes('manager')) || rList[0];
        setSelectedRoleId(teamMgrRole.id);
        try {
          const initialPerms = await authService.getRolePermissions(teamMgrRole.id);
          const assignedIds = (initialPerms.data || []).map((p: any) => p.id).filter(Boolean);
          setSelectedPermissionIds(assignedIds);
        } catch {
          const assignedIds = (teamMgrRole.permissions || []).map((p: any) => p.id).filter(Boolean);
          setSelectedPermissionIds(assignedIds);
        }
      }
    } catch (e) {
      console.warn('Failed to load roles and permissions', e);
    } finally {
      setLoadingRolesPerms(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchUsersAndTeams();
    fetchRolesAndPermissions();
  }, [fetchUsersAndTeams, fetchRolesAndPermissions]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchUsersAndTeams();
    fetchRolesAndPermissions();
  };

  const handleSelectRole = async (roleId: number) => {
    setSelectedRoleId(roleId);
    try {
      const res = await authService.getRolePermissions(roleId);
      const permIds = (res.data || []).map((p: any) => p.id).filter(Boolean);
      setSelectedPermissionIds(permIds);
    } catch {
      const targetRole = roles.find(r => r.id === roleId);
      if (targetRole) {
        const assignedIds = (targetRole.permissions || []).map((p: any) => p.id).filter(Boolean);
        setSelectedPermissionIds(assignedIds);
      } else {
        setSelectedPermissionIds([]);
      }
    }
  };

  const handleTogglePermission = (permissionId: number) => {
    setSelectedPermissionIds(prev =>
      prev.includes(permissionId) ? prev.filter(id => id !== permissionId) : [...prev, permissionId]
    );
  };

  const handleSaveRolePermissions = async () => {
    try {
      setIsSavingPerms(true);
      const res = await authService.updateRolePermissions({
        roleId: selectedRoleId,
        permissionIds: selectedPermissionIds,
      });

      if (res.success || !res.message?.toLowerCase().includes('error')) {
        showSuccess('Permissions saved and synced for this role!', 'Permissions Updated');
      } else {
        showError(res.message || 'Failed to update permissions');
      }
    } catch (err: any) {
      showError(err?.message || 'Error updating permissions');
    } finally {
      setIsSavingPerms(false);
    }
  };

  const handleOpenEditUser = (user: any) => {
    setSelectedUserForEdit(user);
    setEditRoleType(user.roleType ?? user.role ?? 5);
    setEditTeamId(user.teamId);
    setEditIsActive(user.isActive !== false);
    setIsEditUserModalOpen(true);
  };

  const handleSaveUser = async () => {
    if (!selectedUserForEdit) return;
    try {
      setIsSavingUser(true);
      const res = await authService.updateUser(selectedUserForEdit.id, {
        roleType: editRoleType,
        teamId: editTeamId,
        isActive: editIsActive,
      });

      if (res.success || !res.message?.toLowerCase().includes('error')) {
        showSuccess(`User role for ${selectedUserForEdit.fullName || selectedUserForEdit.username} updated!`, 'User Saved');
        setIsEditUserModalOpen(false);
        fetchUsersAndTeams();
      } else {
        showError(res.message || 'Failed to update user');
      }
    } catch (err: any) {
      showError(err?.message || 'Error saving user');
    } finally {
      setIsSavingUser(false);
    }
  };

  // Filtered Users
  const filteredUsers = useMemo(() => {
    return users.filter(u => {
      const q = userSearch.toLowerCase();
      const matchSearch =
        (u.fullName || '').toLowerCase().includes(q) ||
        (u.username || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q);

      if (!matchSearch) return false;
      if (selectedRoleFilter === 'all') return true;
      return (u.roleType?.toString() === selectedRoleFilter || u.role?.toString() === selectedRoleFilter);
    });
  }, [users, userSearch, selectedRoleFilter]);

  // Grouped Permissions by Module
  const groupedPermissions = useMemo(() => {
    const q = permSearch.toLowerCase();
    const filtered = permissions.filter(p =>
      (p.name || '').toLowerCase().includes(q) ||
      (p.code || '').toLowerCase().includes(q) ||
      (p.module || '').toLowerCase().includes(q)
    );

    const map: Record<string, any[]> = {};
    for (const p of filtered) {
      const mod = p.module || 'General';
      if (!map[mod]) map[mod] = [];
      map[mod].push(p);
    }
    return map;
  }, [permissions, permSearch]);

  return (
    <ScreenContainer
      scrollable={false}
      safeAreaTop={false}
      padding={0}
      backgroundColor={colors.background}
    >
      <AppHeader
        title="Roles & Permissions Console"
        showBack
        onBack={() => navigation.goBack()}
      />

      {/* Segmented Top Tabs */}
      <View style={[styles.tabBar, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <TouchableOpacity
          style={[styles.tabItem, activeTab === 'users' && [styles.tabItemActive, { borderBottomColor: colors.primary }]]}
          onPress={() => setActiveTab('users')}
        >
          <AppIcon name="users" size={16} color={activeTab === 'users' ? colors.primary : colors.textMuted} />
          <Text style={[styles.tabText, { color: activeTab === 'users' ? colors.primary : colors.textSecondary }]}>
            Users & Assignments
          </Text>
          {users.length > 0 && (
            <View style={[styles.badgePill, { backgroundColor: colors.primaryLight }]}>
              <Text style={[styles.badgeText, { color: colors.primary }]}>{users.length}</Text>
            </View>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabItem, activeTab === 'permissions' && [styles.tabItemActive, { borderBottomColor: colors.primary }]]}
          onPress={() => setActiveTab('permissions')}
        >
          <AppIcon name="shield" size={16} color={activeTab === 'permissions' ? colors.primary : colors.textMuted} />
          <Text style={[styles.tabText, { color: activeTab === 'permissions' ? colors.primary : colors.textSecondary }]}>
            Permissions Matrix
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        showsVerticalScrollIndicator={false}
      >
        {activeTab === 'users' ? (
          /* TAB 1: USERS */
          <View style={styles.tabContent}>
            {/* Search Box */}
            <View style={[styles.searchBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <AppIcon name="search" size={16} color={colors.textMuted} />
              <TextInput
                placeholder="Search users by name, username, email..."
                placeholderTextColor={colors.textMuted}
                value={userSearch}
                onChangeText={setUserSearch}
                style={[styles.searchInput, { color: colors.textPrimary }]}
              />
              {userSearch.length > 0 && (
                <TouchableOpacity onPress={() => setUserSearch('')}>
                  <AppIcon name="x" size={16} color={colors.textMuted} />
                </TouchableOpacity>
              )}
            </View>

            {loadingUsers ? (
              <View style={styles.loaderBox}>
                <ActivityIndicator size="large" color={colors.primary} />
                <Text style={[styles.loaderText, { color: colors.textSecondary }]}>Loading user accounts...</Text>
              </View>
            ) : filteredUsers.length === 0 ? (
              <View style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <AppIcon name="users" size={40} color={colors.textMuted} />
                <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>No Users Found</Text>
              </View>
            ) : (
              filteredUsers.map((u, idx) => (
                <View key={idx} style={[styles.userCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <View style={styles.userCardRow}>
                    <View style={styles.userAvatarCircle}>
                      <Text style={styles.userAvatarText}>
                        {(u.fullName || u.username || 'U').charAt(0).toUpperCase()}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.userName, { color: colors.textPrimary }]}>
                        {u.fullName || u.username}
                      </Text>
                      <Text style={[styles.userEmail, { color: colors.textMuted }]}>{u.email}</Text>
                      <View style={styles.roleRow}>
                        <View style={[styles.roleBadge, { backgroundColor: '#EFF6FF' }]}>
                          <Text style={[styles.roleBadgeText, { color: colors.primary }]}>
                            {formatRoleType(u.roleType ?? u.role ?? 5)}
                          </Text>
                        </View>
                        {u.teamName && (
                          <View style={[styles.roleBadge, { backgroundColor: '#ECFDF5' }]}>
                            <Text style={[styles.roleBadgeText, { color: '#059669' }]}>{u.teamName}</Text>
                          </View>
                        )}
                      </View>
                    </View>
                    <TouchableOpacity
                      style={[styles.btnEditUser, { borderColor: colors.border }]}
                      onPress={() => handleOpenEditUser(u)}
                    >
                      <AppIcon name="edit" size={14} color={colors.primary} />
                      <Text style={[styles.btnEditUserText, { color: colors.primary }]}>Assign</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))
            )}
          </View>
        ) : (
          /* TAB 2: PERMISSIONS MATRIX */
          <View style={styles.tabContent}>
            {/* Role Switcher Chips */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.roleChipRow}>
              {roles.map(r => {
                const isSelected = r.id === selectedRoleId;
                return (
                  <TouchableOpacity
                    key={r.id}
                    onPress={() => handleSelectRole(r.id)}
                    style={[
                      styles.roleSelectChip,
                      { borderColor: isSelected ? colors.primary : colors.border },
                      isSelected && { backgroundColor: colors.primaryLight },
                    ]}
                  >
                    <Text style={[styles.roleSelectText, { color: isSelected ? colors.primary : colors.textPrimary }]}>
                      {r.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Permission Search */}
            <View style={[styles.searchBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <AppIcon name="search" size={16} color={colors.textMuted} />
              <TextInput
                placeholder="Filter permissions by module or capability..."
                placeholderTextColor={colors.textMuted}
                value={permSearch}
                onChangeText={setPermSearch}
                style={[styles.searchInput, { color: colors.textPrimary }]}
              />
            </View>

            {/* Grouped Modules */}
            {loadingRolesPerms ? (
              <View style={styles.loaderBox}>
                <ActivityIndicator size="large" color={colors.primary} />
                <Text style={[styles.loaderText, { color: colors.textSecondary }]}>Loading permissions matrix...</Text>
              </View>
            ) : (
              Object.entries(groupedPermissions).map(([modName, perms]) => (
                <View key={modName} style={[styles.moduleCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <Text style={[styles.moduleTitle, { color: colors.textPrimary }]}>{modName}</Text>
                  <View style={styles.permsList}>
                    {perms.map(p => {
                      const isAssigned = selectedPermissionIds.includes(p.id);
                      return (
                        <TouchableOpacity
                          key={p.id}
                          style={[styles.permItem, { borderTopColor: colors.border }]}
                          onPress={() => handleTogglePermission(p.id)}
                        >
                          <View style={{ flex: 1 }}>
                            <Text style={[styles.permName, { color: colors.textPrimary }]}>{p.name}</Text>
                            <Text style={[styles.permCode, { color: colors.textMuted }]}>{p.code}</Text>
                          </View>
                          <View style={[styles.checkbox, isAssigned && { backgroundColor: colors.primary, borderColor: colors.primary }]}>
                            {isAssigned && <AppIcon name="check" size={12} color="#FFF" />}
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              ))
            )}

            {/* Sticky Save Button */}
            <TouchableOpacity
              style={[styles.savePermsBtn, { backgroundColor: colors.primary }]}
              onPress={handleSaveRolePermissions}
              disabled={isSavingPerms}
            >
              {isSavingPerms ? (
                <ActivityIndicator color="#FFF" size="small" />
              ) : (
                <>
                  <AppIcon name="check-circle" size={16} color="#FFF" />
                  <Text style={styles.savePermsBtnText}>Save Role Permissions ({selectedPermissionIds.length})</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      {/* Edit User Role Modal */}
      <Modal
        visible={isEditUserModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsEditUserModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>Assign Role & Access</Text>
              <TouchableOpacity onPress={() => setIsEditUserModalOpen(false)}>
                <AppIcon name="x" size={20} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              <Text style={[styles.modalUserTitle, { color: colors.textPrimary }]}>
                {selectedUserForEdit?.fullName || selectedUserForEdit?.username}
              </Text>
              <Text style={[styles.modalUserEmail, { color: colors.textMuted }]}>
                {selectedUserForEdit?.email}
              </Text>

              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Select Assigned Role</Text>
              <View style={styles.modalRoleList}>
                {[
                  { label: 'Super Administrator', val: 1 },
                  { label: 'Administrator', val: 2 },
                  { label: 'Auctioneer', val: 3 },
                  { label: 'Franchise Team Manager', val: 4 },
                  { label: 'Spectator / Viewer', val: 5 },
                ].map((roleOpt) => (
                  <TouchableOpacity
                    key={roleOpt.val}
                    onPress={() => setEditRoleType(roleOpt.val)}
                    style={[
                      styles.modalRoleChip,
                      { borderColor: editRoleType === roleOpt.val ? colors.primary : colors.border },
                      editRoleType === roleOpt.val && { backgroundColor: colors.primaryLight },
                    ]}
                  >
                    <Text style={[styles.modalRoleText, { color: editRoleType === roleOpt.val ? colors.primary : colors.textPrimary }]}>
                      {roleOpt.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Franchise Team Assignment if TeamManager */}
              {editRoleType === 4 && (
                <>
                  <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Assign Franchise Team</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.teamAssignRow}>
                    {teams.map(t => (
                      <TouchableOpacity
                        key={t.id}
                        onPress={() => setEditTeamId(t.id)}
                        style={[
                          styles.teamChip,
                          { borderColor: editTeamId === t.id ? colors.primary : colors.border },
                          editTeamId === t.id && { backgroundColor: colors.primaryLight },
                        ]}
                      >
                        <Text style={[styles.teamChipText, { color: editTeamId === t.id ? colors.primary : colors.textPrimary }]}>
                          {t.teamName}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </>
              )}
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={[styles.btnCancel, { borderColor: colors.border }]}
                onPress={() => setIsEditUserModalOpen(false)}
              >
                <Text style={[styles.btnCancelText, { color: colors.textSecondary }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.btnConfirm, { backgroundColor: colors.primary }]}
                onPress={handleSaveUser}
                disabled={isSavingUser}
              >
                {isSavingUser ? <ActivityIndicator color="#FFF" size="small" /> : <Text style={styles.btnConfirmText}>Save Role</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  tabBar: {
    flexDirection: 'row',
    borderBottomWidth: 1,
  },
  tabItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    gap: 4,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabItemActive: {
    borderBottomWidth: 2,
  },
  tabText: {
    fontSize: 12,
    fontWeight: '700',
  },
  badgePill: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 10,
    marginLeft: 2,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.md,
    paddingBottom: spacing.xxl,
  },
  tabContent: {
    gap: spacing.md,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    height: 40,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    gap: spacing.xs,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    padding: 0,
  },
  loaderBox: {
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.sm,
  },
  loaderText: {
    fontSize: 13,
  },
  emptyCard: {
    padding: spacing.xl,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: spacing.xs,
  },
  userCard: {
    borderRadius: borderRadius.md,
    borderWidth: 1,
    padding: spacing.sm,
  },
  userCardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  userAvatarCircle: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.round,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  userAvatarText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#2563EB',
  },
  userName: {
    fontSize: 14,
    fontWeight: '700',
  },
  userEmail: {
    fontSize: 11,
  },
  roleRow: {
    flexDirection: 'row',
    gap: 4,
    marginTop: 4,
  },
  roleBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  roleBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  btnEditUser: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
  },
  btnEditUserText: {
    fontSize: 11,
    fontWeight: '700',
  },
  roleChipRow: {
    gap: spacing.xs,
    paddingVertical: 2,
  },
  roleSelectChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: borderRadius.round,
    borderWidth: 1,
  },
  roleSelectText: {
    fontSize: 12,
    fontWeight: '700',
  },
  moduleCard: {
    borderRadius: borderRadius.md,
    borderWidth: 1,
    padding: spacing.md,
    gap: spacing.xs,
  },
  moduleTitle: {
    fontSize: 13,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  permsList: {
    marginTop: 4,
  },
  permItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderTopWidth: 1,
  },
  permName: {
    fontSize: 13,
    fontWeight: '600',
  },
  permCode: {
    fontSize: 11,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: '#94A3B8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  savePermsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.sm,
    marginTop: spacing.md,
  },
  savePermsBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFF',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  modalTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  modalBody: {
    padding: spacing.md,
  },
  modalUserTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  modalUserEmail: {
    fontSize: 12,
    marginBottom: spacing.md,
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '700',
    marginTop: spacing.xs,
    marginBottom: 6,
  },
  modalRoleList: {
    gap: 6,
  },
  modalRoleChip: {
    paddingVertical: 8,
    paddingHorizontal: spacing.sm,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
  },
  modalRoleText: {
    fontSize: 13,
    fontWeight: '600',
  },
  teamAssignRow: {
    gap: spacing.xs,
    paddingVertical: 4,
  },
  teamChip: {
    paddingVertical: 6,
    paddingHorizontal: spacing.sm,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
  },
  teamChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  modalFooter: {
    flexDirection: 'row',
    gap: spacing.sm,
    padding: spacing.md,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  btnCancel: {
    flex: 1,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    borderRadius: borderRadius.sm,
    borderWidth: 1,
  },
  btnCancelText: {
    fontSize: 13,
    fontWeight: '700',
  },
  btnConfirm: {
    flex: 1,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    borderRadius: borderRadius.sm,
  },
  btnConfirmText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFF',
  },
});
