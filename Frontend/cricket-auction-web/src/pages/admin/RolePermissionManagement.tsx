import React, { useState, useEffect } from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { Modal } from '../../components/common/Modal';
import { useAuth } from '../../contexts/AuthContext';
import { authApi } from '../../api/authApi';
import { teamApi } from '../../api/teamApi';
import { User, Role, Permission, Team, UserRoleType } from '../../types';
import { formatRoleType } from '../../utils/formatters';
import { 
  Shield, 
  Users, 
  CheckCircle2, 
  AlertTriangle, 
  Search, 
  Filter, 
  Lock, 
  Sliders, 
  Sparkles, 
  UserCheck, 
  Trophy, 
  Gavel, 
  Save, 
  RefreshCw, 
  Check, 
  X,
  Layers,
  ChevronRight,
  ShieldAlert,
  Crown,
  Plus,
  Eye,
  HelpCircle,
  CheckSquare,
  Square,
  Trash2,
  Tag,
  ChevronDown,
  ChevronUp
} from 'lucide-react';

export const RolePermissionManagement: React.FC = () => {
  const { user: currentUser, isSuperAdmin } = useAuth();

  // Navigation Tabs: 'users' or 'permissions'
  const [activeTab, setActiveTab] = useState<'users' | 'permissions'>('users');

  // -------------------------------------------------------------
  // TAB 1: USERS & ROLE ASSIGNMENT STATE
  // -------------------------------------------------------------
  const [users, setUsers] = useState<User[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [userSearch, setUserSearch] = useState('');
  const [selectedRoleFilter, setSelectedRoleFilter] = useState<string>('all');
  
  // Edit Role Modal State
  const [isEditUserModalOpen, setIsEditUserModalOpen] = useState(false);
  const [selectedUserForEdit, setSelectedUserForEdit] = useState<User | null>(null);
  const [editRoleType, setEditRoleType] = useState<UserRoleType>(UserRoleType.Viewer);
  const [editRoleId, setEditRoleId] = useState<number | undefined>(undefined);
  const [editTeamId, setEditTeamId] = useState<number | undefined>(undefined);
  const [editIsActive, setEditIsActive] = useState<boolean>(true);
  const [isSavingUserRole, setIsSavingUserRole] = useState(false);
  const [userActionFeedback, setUserActionFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // -------------------------------------------------------------
  // TAB 2: ROLE PERMISSIONS MATRIX STATE
  // -------------------------------------------------------------
  const [roles, setRoles] = useState<Role[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [loadingRolesPerms, setLoadingRolesPerms] = useState(true);
  const [selectedRoleId, setSelectedRoleId] = useState<number>(4); // Default to TeamManager (Franchise)
  const [selectedPermissionIds, setSelectedPermissionIds] = useState<number[]>([]);
  const [isSavingPerms, setIsSavingPerms] = useState(false);
  const [permsFeedback, setPermsFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Tab 2: Filter & Search State
  const [permStatusFilter, setPermStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [permModuleFilter, setPermModuleFilter] = useState<string>('all');
  const [permSearch, setPermSearch] = useState<string>('');
  const [showActiveDrawer, setShowActiveDrawer] = useState<boolean>(true);

  // Tab 2: Add New Permission Modal State
  const [isAddPermModalOpen, setIsAddPermModalOpen] = useState(false);
  const [newPermName, setNewPermName] = useState('');
  const [newPermCode, setNewPermCode] = useState('');
  const [newPermModule, setNewPermModule] = useState('Seasons');
  const [customModuleInput, setCustomModuleInput] = useState('');
  const [newPermDescription, setNewPermDescription] = useState('');
  const [newPermAssignCurrentRole, setNewPermAssignCurrentRole] = useState(true);
  const [isCreatingPerm, setIsCreatingPerm] = useState(false);
  const [createPermFeedback, setCreatePermFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Initial Data Fetch
  useEffect(() => {
    fetchUsersAndTeams();
    fetchRolesAndPermissions();
  }, []);

  const fetchUsersAndTeams = async () => {
    setLoadingUsers(true);
    try {
      const [usersData, teamsData] = await Promise.all([
        authApi.getUsers(1, 150),
        teamApi.getTeams()
      ]);
      const list = usersData?.items || (Array.isArray(usersData) ? usersData : []);
      setUsers(list);
      setTeams(teamsData || []);
    } catch (e: any) {
      console.error('Failed to load users or teams', e);
    } finally {
      setLoadingUsers(false);
    }
  };

  const fetchRolesAndPermissions = async () => {
    setLoadingRolesPerms(true);
    try {
      const [rolesData, permsData] = await Promise.all([
        authApi.getRoles(),
        authApi.getPermissions()
      ]);
      const rList = Array.isArray(rolesData) ? rolesData : [];
      const pList = Array.isArray(permsData) ? permsData : [];
      setRoles(rList);
      setPermissions(pList);

      // Set initial selected role
      if (rList.length > 0) {
        const teamMgrRole = rList.find(r => r.name.toLowerCase().includes('team') || r.name.toLowerCase().includes('manager')) || rList[0];
        setSelectedRoleId(teamMgrRole.id);
        try {
          const initialPerms = await authApi.getRolePermissions(teamMgrRole.id);
          const assignedIds = (initialPerms || []).map((p: any) => p.id).filter(Boolean);
          setSelectedPermissionIds(assignedIds);
        } catch {
          const assignedIds = (teamMgrRole.permissions || []).map((p: any) => p.id).filter(Boolean);
          setSelectedPermissionIds(assignedIds);
        }
      }
    } catch (e: any) {
      console.error('Failed to load roles and permissions', e);
    } finally {
      setLoadingRolesPerms(false);
    }
  };

  // Switch selected role in Permissions Matrix by fetching live permissions via getRolePermissions(roleId)
  const handleSelectRole = async (roleId: number) => {
    setSelectedRoleId(roleId);
    setPermsFeedback(null);
    try {
      const rolePerms = await authApi.getRolePermissions(roleId);
      const permIds = (rolePerms || []).map((p: any) => p.id).filter(Boolean);
      setSelectedPermissionIds(permIds);

      // Update local role's permissions
      setRoles(prevRoles => prevRoles.map(r => {
        if (r.id === roleId) {
          return { ...r, permissions: rolePerms };
        }
        return r;
      }));
    } catch (err) {
      console.error('Failed to fetch permissions by role ID', err);
      const targetRole = roles.find(r => r.id === roleId);
      if (targetRole) {
        const assignedIds = (targetRole.permissions || []).map(p => p.id).filter(Boolean);
        setSelectedPermissionIds(assignedIds);
      } else {
        setSelectedPermissionIds([]);
      }
    }
  };

  // Toggle single permission checkbox
  const handleTogglePermission = (permissionId: number) => {
    setSelectedPermissionIds(prev => 
      prev.includes(permissionId)
        ? prev.filter(id => id !== permissionId)
        : [...prev, permissionId]
    );
  };

  // Toggle all permissions for a specific module
  const handleToggleModulePermissions = (modulePermissions: Permission[]) => {
    const modPermIds = modulePermissions.map(p => p.id);
    const allSelected = modPermIds.every(id => selectedPermissionIds.includes(id));

    if (allSelected) {
      setSelectedPermissionIds(prev => prev.filter(id => !modPermIds.includes(id)));
    } else {
      setSelectedPermissionIds(prev => Array.from(new Set([...prev, ...modPermIds])));
    }
  };

  // Select all or Clear all permissions for selected role
  const handleSelectAllPerms = () => {
    setSelectedPermissionIds(permissions.map(p => p.id));
  };
  const handleClearAllPerms = () => {
    setSelectedPermissionIds([]);
  };

  // Save updated permissions for the role
  const handleSaveRolePermissions = async () => {
    setIsSavingPerms(true);
    setPermsFeedback(null);
    try {
      await authApi.updateRolePermissions({
        roleId: selectedRoleId,
        permissionIds: selectedPermissionIds
      });

      // Update local state for roles list
      setRoles(prevRoles => prevRoles.map(r => {
        if (r.id === selectedRoleId) {
          const updatedPerms = permissions.filter(p => selectedPermissionIds.includes(p.id));
          return { ...r, permissions: updatedPerms };
        }
        return r;
      }));

      setPermsFeedback({
        type: 'success',
        message: 'Role permissions updated and persisted successfully! All users in this role now have these access rights.'
      });
    } catch (err: any) {
      console.error('Error updating role permissions', err);
      setPermsFeedback({
        type: 'error',
        message: err.message || 'Failed to update role permissions.'
      });
    } finally {
      setIsSavingPerms(false);
    }
  };

  // Quick Preset Handlers (Default, Read-only, All, Clear)
  const handleApplyPreset = (type: 'default' | 'readonly' | 'all' | 'clear') => {
    setPermsFeedback(null);
    if (type === 'clear') {
      setSelectedPermissionIds([]);
      return;
    }
    if (type === 'all') {
      setSelectedPermissionIds(permissions.map(p => p.id));
      return;
    }
    if (type === 'readonly') {
      const readOnlyIds = permissions
        .filter(p => p.code.endsWith('.view') || p.code.includes('.view') || p.name.toLowerCase().includes('view'))
        .map(p => p.id);
      setSelectedPermissionIds(readOnlyIds);
      return;
    }
    if (type === 'default') {
      const r = roles.find(role => role.id === selectedRoleId);
      const rName = (r?.name || '').toLowerCase();
      let defaultPermCodes: string[] = [];
      if (rName.includes('super')) {
        setSelectedPermissionIds(permissions.map(p => p.id));
        return;
      } else if (rName.includes('admin')) {
        defaultPermCodes = permissions
          .filter(p => p.code !== 'users.manage' && p.code !== 'bidding.override')
          .map(p => p.code);
      } else if (rName.includes('team') || rName.includes('manager')) {
        defaultPermCodes = [
          'teams.view', 'teams.squad', 'players.view', 'bidding.participate', 'bidding.view', 'reports.view',
          'cricheroes.matches.view', 'cricheroes.heroscore.view'
        ];
      } else if (rName.includes('auctioneer')) {
        defaultPermCodes = permissions
          .filter(p => p.code.startsWith('auctions.') || p.code.startsWith('bidding.') || p.code.startsWith('cricheroes.') || p.code === 'players.view' || p.code === 'teams.view')
          .map(p => p.code);
      } else {
        defaultPermCodes = permissions.filter(p => p.code.endsWith('.view')).map(p => p.code);
      }
      const matchedIds = permissions.filter(p => defaultPermCodes.includes(p.code)).map(p => p.id);
      setSelectedPermissionIds(matchedIds);
    }
  };

  // Open modal to add a new permission
  const handleOpenAddPermModal = (preselectedModule?: string) => {
    setNewPermName('');
    setNewPermCode('');
    if (preselectedModule) {
      setNewPermModule(preselectedModule);
    } else {
      const existingModules = Object.keys(groupedPermissions);
      setNewPermModule(existingModules[0] || 'Seasons');
    }
    setCustomModuleInput('');
    setNewPermDescription('');
    setNewPermAssignCurrentRole(true);
    setCreatePermFeedback(null);
    setIsAddPermModalOpen(true);
  };

  // Submit creation of a new permission
  const handleCreatePermission = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalModule = newPermModule === '__NEW__' ? customModuleInput.trim() : newPermModule.trim();
    if (!newPermName.trim() || !newPermCode.trim() || !finalModule) {
      setCreatePermFeedback({
        type: 'error',
        message: 'Please provide Permission Name, Code, and Module.'
      });
      return;
    }

    setIsCreatingPerm(true);
    setCreatePermFeedback(null);
    try {
      const created = await authApi.createPermission({
        name: newPermName.trim(),
        code: newPermCode.trim().toLowerCase(),
        module: finalModule,
        description: newPermDescription.trim() || undefined,
        assignToRoleId: newPermAssignCurrentRole ? selectedRoleId : undefined
      });

      // Append to local permissions
      setPermissions(prev => {
        if (prev.some(p => p.id === created.id || p.code === created.code)) return prev;
        return [...prev, created];
      });

      // If assigned to current role, update selectedPermissionIds
      if (newPermAssignCurrentRole) {
        setSelectedPermissionIds(prev => Array.from(new Set([...prev, created.id])));
      }

      // Also update role's permissions list in state
      setRoles(prevRoles => prevRoles.map(r => {
        if (newPermAssignCurrentRole && r.id === selectedRoleId) {
          const already = (r.permissions || []).some(p => p.id === created.id);
          return already ? r : { ...r, permissions: [...(r.permissions || []), created] };
        }
        if (r.name.toLowerCase() === 'superadmin') {
          const already = (r.permissions || []).some(p => p.id === created.id);
          return already ? r : { ...r, permissions: [...(r.permissions || []), created] };
        }
        return r;
      }));

      setCreatePermFeedback({
        type: 'success',
        message: `Permission '${created.name}' (${created.code}) created under '${finalModule}' module successfully!`
      });

      setTimeout(() => {
        setIsAddPermModalOpen(false);
        setCreatePermFeedback(null);
      }, 1000);
    } catch (err: any) {
      console.error(err);
      setCreatePermFeedback({
        type: 'error',
        message: err.message || 'Failed to create permission.'
      });
    } finally {
      setIsCreatingPerm(false);
    }
  };

  // Quick remove single active permission from tag
  const handleRemoveActivePermissionTag = (permId: number) => {
    setSelectedPermissionIds(prev => prev.filter(id => id !== permId));
  };

  // -------------------------------------------------------------
  // USER EDIT ROLE HANDLERS
  // -------------------------------------------------------------
  const handleOpenEditUserModal = (u: User) => {
    setSelectedUserForEdit(u);
    setEditRoleType(u.roleType);
    setEditRoleId(u.roleId || Number(u.roleType));
    setEditTeamId(u.teamId);
    setEditIsActive(u.isActive !== false);
    setUserActionFeedback(null);
    setIsEditUserModalOpen(true);
  };

  const handleSaveUserRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserForEdit) return;

    setIsSavingUserRole(true);
    setUserActionFeedback(null);

    try {
      const correspondingRole = roles.find(r => Number(r.id) === Number(editRoleType));

      await authApi.updateUser(selectedUserForEdit.id, {
        fullName: selectedUserForEdit.fullName,
        phoneNumber: selectedUserForEdit.phoneNumber,
        avatarUrl: selectedUserForEdit.avatarUrl,
        isActive: editIsActive,
        roleType: editRoleType,
        roleId: correspondingRole?.id || Number(editRoleType),
        teamId: editRoleType === UserRoleType.TeamManager ? editTeamId : undefined
      });

      // Update local state
      const updatedTeamName = teams.find(t => t.id === editTeamId)?.teamName;
      setUsers(prev => prev.map(u => {
        if (u.id === selectedUserForEdit.id) {
          return {
            ...u,
            roleType: editRoleType,
            roleId: correspondingRole?.id || Number(editRoleType),
            teamId: editRoleType === UserRoleType.TeamManager ? editTeamId : undefined,
            teamName: editRoleType === UserRoleType.TeamManager ? updatedTeamName : undefined,
            isActive: editIsActive
          };
        }
        return u;
      }));

      setUserActionFeedback({
        type: 'success',
        message: `User '${selectedUserForEdit.fullName || selectedUserForEdit.username}' role updated to ${formatRoleType(editRoleType)} successfully!`
      });

      setTimeout(() => {
        setIsEditUserModalOpen(false);
        setUserActionFeedback(null);
      }, 1200);
    } catch (err: any) {
      console.error(err);
      setUserActionFeedback({
        type: 'error',
        message: err.message || 'Failed to update user role.'
      });
    } finally {
      setIsSavingUserRole(false);
    }
  };

  // Filtered Users
  const filteredUsers = users.filter(u => {
    const matchesSearch = 
      (u.fullName || '').toLowerCase().includes(userSearch.toLowerCase()) ||
      (u.email || '').toLowerCase().includes(userSearch.toLowerCase()) ||
      (u.username || '').toLowerCase().includes(userSearch.toLowerCase()) ||
      (u.teamName || '').toLowerCase().includes(userSearch.toLowerCase());

    if (!matchesSearch) return false;

    if (selectedRoleFilter === 'franchises') return u.roleType === UserRoleType.TeamManager;
    if (selectedRoleFilter === 'players') return u.roleType === UserRoleType.Viewer;
    if (selectedRoleFilter === 'auctioneers') return u.roleType === UserRoleType.Auctioneer;
    if (selectedRoleFilter === 'admins') return u.roleType === UserRoleType.Admin || u.roleType === UserRoleType.SuperAdmin;

    return true;
  });

  // Group Permissions by Module
  const groupedPermissions: Record<string, Permission[]> = permissions.reduce((acc, perm) => {
    const mod = perm.module || 'General';
    if (!acc[mod]) acc[mod] = [];
    acc[mod].push(perm);
    return acc;
  }, {} as Record<string, Permission[]>);

  const selectedRole = roles.find(r => r.id === selectedRoleId);

  // Helper to format role name for crystal-clear readability (Franchise, Player, Admin, etc.)
  const getRoleDisplayInfo = (rawName?: string) => {
    const lower = (rawName || '').toLowerCase();
    if (lower.includes('team') || lower.includes('manager')) {
      return {
        mainTitle: 'Franchise',
        systemCode: 'TeamManager',
        subLabel: 'Franchise / Team Owner',
        icon: '💼',
        badge: 'FRANCHISE',
      };
    }
    if (lower.includes('viewer')) {
      return {
        mainTitle: 'Player',
        systemCode: 'Viewer',
        subLabel: 'Player / Spectator',
        icon: '🏏',
        badge: 'PLAYER',
      };
    }
    if (lower.includes('auctioneer')) {
      return {
        mainTitle: 'Auctioneer',
        systemCode: 'Auctioneer',
        subLabel: 'Live Auctioneer & Host',
        icon: '🔨',
        badge: 'AUCTIONEER',
      };
    }
    if (lower.includes('super')) {
      return {
        mainTitle: 'SuperAdmin',
        systemCode: 'SuperAdmin',
        subLabel: 'SuperAdmin Full Control',
        icon: '👑',
        badge: 'SUPERADMIN',
      };
    }
    return {
      mainTitle: 'Admin',
      systemCode: 'Admin',
      subLabel: 'League Administrator',
      icon: '🛡️',
      badge: 'ADMIN',
    };
  };

  // Helper to format module badges & icons (CricHeroes, Seasons, Auctions, etc.)
  const getModuleBadge = (mod: string) => {
    const lower = mod.toLowerCase();
    if (lower.includes('cricheroes')) return { icon: '🏏', badge: 'CRICHEROES', color: 'border-amber-500/40 text-amber-300 bg-amber-500/10' };
    if (lower.includes('season')) return { icon: '🏆', badge: 'SEASONS', color: 'border-blue-500/40 text-blue-300 bg-blue-500/10' };
    if (lower.includes('auction')) return { icon: '🔨', badge: 'AUCTIONS', color: 'border-purple-500/40 text-purple-300 bg-purple-500/10' };
    if (lower.includes('team')) return { icon: '💼', badge: 'TEAMS', color: 'border-emerald-500/40 text-emerald-300 bg-emerald-500/10' };
    if (lower.includes('player')) return { icon: '🏃', badge: 'PLAYERS', color: 'border-teal-500/40 text-teal-300 bg-teal-500/10' };
    if (lower.includes('bid')) return { icon: '⚡', badge: 'BIDDING', color: 'border-yellow-500/40 text-yellow-300 bg-yellow-500/10' };
    if (lower.includes('report')) return { icon: '📊', badge: 'REPORTS', color: 'border-indigo-500/40 text-indigo-300 bg-indigo-500/10' };
    if (lower.includes('audit')) return { icon: '📜', badge: 'AUDIT', color: 'border-cyan-500/40 text-cyan-300 bg-cyan-500/10' };
    if (lower.includes('user')) return { icon: '👥', badge: 'USERS', color: 'border-pink-500/40 text-pink-300 bg-pink-500/10' };
    return { icon: '⚙️', badge: mod.toUpperCase(), color: 'border-slate-700 text-slate-300 bg-slate-800' };
  };

  // Currently active permissions for the selected role
  const activePermissions = permissions.filter(p => selectedPermissionIds.includes(p.id));

  // Determine if there are unsaved modifications
  const originalPermIds = new Set((selectedRole?.permissions || []).map(p => p.id));
  const isDirty = selectedPermissionIds.length !== originalPermIds.size || 
    selectedPermissionIds.some(id => !originalPermIds.has(id));

  // Filtered grouped permissions based on user search, status filter, and module filter
  const filteredGroupedPermissions = Object.entries(groupedPermissions).reduce((acc, [mod, perms]) => {
    // Module filter check
    if (permModuleFilter !== 'all' && mod.toLowerCase() !== permModuleFilter.toLowerCase()) {
      return acc;
    }

    // Filter perms within module
    const filteredPerms = perms.filter(p => {
      // Search check
      if (permSearch.trim()) {
        const query = permSearch.toLowerCase().trim();
        const matches = p.name.toLowerCase().includes(query) ||
          p.code.toLowerCase().includes(query) ||
          (p.description || '').toLowerCase().includes(query) ||
          mod.toLowerCase().includes(query);
        if (!matches) return false;
      }

      // Status filter check
      const isActive = selectedPermissionIds.includes(p.id);
      if (permStatusFilter === 'active' && !isActive) return false;
      if (permStatusFilter === 'inactive' && isActive) return false;

      return true;
    });

    if (filteredPerms.length > 0) {
      acc[mod] = filteredPerms;
    }
    return acc;
  }, {} as Record<string, Permission[]>);

  return (
    <div className="space-y-6 pb-12">
      {/* Page Header */}
      <PageHeader
        title="Role & Permission Access Control"
        subtitle="SuperAdmin command center to manually assign roles to users (Franchises, Players, Admins) and configure custom permissions per role"
        badge="SUPERADMIN SECURITY CONSOLE"
      >
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              fetchUsersAndTeams();
              fetchRolesAndPermissions();
            }}
            className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 font-bold text-xs border border-slate-800 flex items-center space-x-1.5 transition cursor-pointer"
            title="Refresh All"
          >
            <RefreshCw className="w-3.5 h-3.5 text-amber-400" />
            <span>Refresh</span>
          </button>
        </div>
      </PageHeader>

      {/* Primary Tab Navigation Pills */}
      <div className="flex items-center space-x-2 border-b border-slate-800 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('users')}
          className={`px-5 py-2.5 rounded-2xl font-bold text-xs flex items-center space-x-2 transition cursor-pointer ${
            activeTab === 'users'
              ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-black shadow-lg shadow-amber-500/20'
              : 'bg-slate-900/80 text-slate-400 hover:text-white hover:bg-slate-800 border border-slate-800'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>User Role Assignments ({users.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('permissions')}
          className={`px-5 py-2.5 rounded-2xl font-bold text-xs flex items-center space-x-2 transition cursor-pointer ${
            activeTab === 'permissions'
              ? 'bg-gradient-to-r from-purple-500 to-indigo-600 text-white font-black shadow-lg shadow-purple-500/20'
              : 'bg-slate-900/80 text-slate-400 hover:text-white hover:bg-slate-800 border border-slate-800'
          }`}
        >
          <Shield className="w-4 h-4 text-purple-400" />
          <span>Role Permissions Matrix ({roles.length} Roles)</span>
        </button>
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: USER ROLE ASSIGNMENTS (Franchises, Players, Admins)                */}
      {/* ========================================================================= */}
      {activeTab === 'users' && (
        <div className="space-y-5">
          {/* Quick Metrics Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-sm">
              <span className="text-[11px] font-mono text-slate-400">Total Users</span>
              <p className="text-xl font-black text-white font-mono mt-0.5">{users.length}</p>
            </div>
            <div className="p-3.5 rounded-2xl bg-amber-950/20 border border-amber-500/30 shadow-sm">
              <span className="text-[11px] font-mono text-amber-400 flex items-center gap-1">
                <Trophy className="w-3 h-3" />
                <span>Franchise Managers</span>
              </span>
              <p className="text-xl font-black text-amber-300 font-mono mt-0.5">
                {users.filter(u => u.roleType === UserRoleType.TeamManager).length}
              </p>
            </div>
            <div className="p-3.5 rounded-2xl bg-emerald-950/20 border border-emerald-500/30 shadow-sm">
              <span className="text-[11px] font-mono text-emerald-400 flex items-center gap-1">
                <UserCheck className="w-3 h-3" />
                <span>Players / Viewers</span>
              </span>
              <p className="text-xl font-black text-emerald-300 font-mono mt-0.5">
                {users.filter(u => u.roleType === UserRoleType.Viewer).length}
              </p>
            </div>
            <div className="p-3.5 rounded-2xl bg-purple-950/20 border border-purple-500/30 shadow-sm">
              <span className="text-[11px] font-mono text-purple-400 flex items-center gap-1">
                <Crown className="w-3 h-3" />
                <span>Admins & Auctioneers</span>
              </span>
              <p className="text-xl font-black text-purple-300 font-mono mt-0.5">
                {users.filter(u => u.roleType === UserRoleType.Admin || u.roleType === UserRoleType.SuperAdmin || u.roleType === UserRoleType.Auctioneer).length}
              </p>
            </div>
          </div>

          {/* Search & Filter Toolbar */}
          <div className="glass-panel p-4 rounded-3xl border border-slate-800 bg-slate-900/60 flex flex-col md:flex-row items-center justify-between gap-3 shadow-md">
            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search user by name, email, or team..."
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
              />
            </div>

            {/* Role Filter Pills */}
            <div className="flex items-center space-x-1.5 flex-wrap gap-1 w-full md:w-auto">
              {[
                { id: 'all', label: `All (${users.length})` },
                { id: 'franchises', label: `💼 Franchises (${users.filter(u => u.roleType === UserRoleType.TeamManager).length})` },
                { id: 'players', label: `🏏 Players (${users.filter(u => u.roleType === UserRoleType.Viewer).length})` },
                { id: 'auctioneers', label: `🔨 Auctioneers (${users.filter(u => u.roleType === UserRoleType.Auctioneer).length})` },
                { id: 'admins', label: `🛡️ Admins (${users.filter(u => u.roleType === UserRoleType.Admin || u.roleType === UserRoleType.SuperAdmin).length})` }
              ].map(f => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setSelectedRoleFilter(f.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                    selectedRoleFilter === f.id
                      ? 'bg-amber-400 text-slate-950 font-black shadow-xs'
                      : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Users Table */}
          {loadingUsers ? (
            <div className="p-12 text-center text-slate-400 font-mono text-xs glass-panel rounded-3xl border border-slate-800">
              <RefreshCw className="w-6 h-6 text-amber-400 animate-spin mx-auto mb-2" />
              <span>Loading user directory & roles...</span>
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="p-12 text-center text-slate-400 font-mono text-xs glass-panel rounded-3xl border border-slate-800">
              <AlertTriangle className="w-6 h-6 text-amber-400 mx-auto mb-2" />
              <span>No users found matching current filter or search criteria.</span>
            </div>
          ) : (
            <div className="glass-panel rounded-3xl border border-slate-800 overflow-hidden shadow-xl">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-300">
                  <thead className="bg-slate-950/80 text-[10px] font-mono uppercase text-slate-400 border-b border-slate-800">
                    <tr>
                      <th className="py-3 px-4">User</th>
                      <th className="py-3 px-4">Current Assigned Role</th>
                      <th className="py-3 px-4">Linked Franchise</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">SuperAdmin Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 font-sans">
                    {filteredUsers.map((u) => {
                      const isFranchise = u.roleType === UserRoleType.TeamManager;
                      const isPlayer = u.roleType === UserRoleType.Viewer;
                      const isAdminRole = u.roleType === UserRoleType.Admin || u.roleType === UserRoleType.SuperAdmin;
                      const isCurrent = currentUser?.id === u.id;

                      return (
                        <tr key={u.id} className="hover:bg-slate-900/50 transition">
                          <td className="py-3 px-4">
                            <div className="flex items-center space-x-3">
                              <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs shadow-inner shrink-0 ${
                                isFranchise 
                                  ? 'bg-amber-400 text-slate-950' 
                                  : isPlayer 
                                  ? 'bg-emerald-600 text-white' 
                                  : isAdminRole 
                                  ? 'bg-purple-600 text-white' 
                                  : 'bg-slate-800 text-slate-300'
                              }`}>
                                {u.fullName ? u.fullName.charAt(0).toUpperCase() : u.username.charAt(0).toUpperCase()}
                              </div>
                              <div className="truncate max-w-[200px]">
                                <p className="font-bold text-white text-xs flex items-center gap-1.5">
                                  <span>{u.fullName || u.username}</span>
                                  {isCurrent && (
                                    <span className="text-[9px] bg-amber-500/20 text-amber-300 border border-amber-500/30 px-1 rounded font-mono font-bold">
                                      YOU
                                    </span>
                                  )}
                                </p>
                                <p className="text-[11px] text-slate-400 truncate">{u.email}</p>
                              </div>
                            </div>
                          </td>

                          <td className="py-3 px-4">
                            <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-mono font-bold uppercase border ${
                              u.roleType === UserRoleType.SuperAdmin
                                ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30'
                                : u.roleType === UserRoleType.Admin
                                ? 'bg-purple-500/20 text-purple-300 border-purple-500/30'
                                : u.roleType === UserRoleType.Auctioneer
                                ? 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                                : isFranchise
                                ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                                : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                            }`}>
                              {isFranchise && <Trophy className="w-3 h-3 text-amber-400" />}
                              {isPlayer && <UserCheck className="w-3 h-3 text-emerald-400" />}
                              {isAdminRole && <Shield className="w-3 h-3 text-purple-400" />}
                              <span>{formatRoleType(u.roleType)}</span>
                            </span>
                          </td>

                          <td className="py-3 px-4">
                            {u.teamName ? (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-900 border border-amber-500/30 text-amber-300 font-bold text-xs">
                                <Trophy className="w-3 h-3 text-amber-400" />
                                <span>{u.teamName}</span>
                              </span>
                            ) : isFranchise ? (
                              <span className="text-amber-500/70 font-mono text-[11px] italic">
                                Franchise unassigned
                              </span>
                            ) : (
                              <span className="text-slate-500 font-mono text-[11px]">
                                — Free Agent / None
                              </span>
                            )}
                          </td>

                          <td className="py-3 px-4">
                            {u.isActive !== false ? (
                              <span className="inline-flex items-center gap-1 text-emerald-400 text-xs font-mono">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                                <span>Active</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-rose-400 text-xs font-mono">
                                <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />
                                <span>Suspended</span>
                              </span>
                            )}
                          </td>

                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => handleOpenEditUserModal(u)}
                              className="px-3.5 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500 text-amber-300 hover:text-slate-950 font-bold text-xs border border-amber-500/30 transition shadow-xs cursor-pointer inline-flex items-center gap-1.5"
                            >
                              <Sliders className="w-3 h-3" />
                              <span>Set Role & Access</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: ROLE PERMISSIONS MATRIX                                            */}
      {/* ========================================================================= */}
      {activeTab === 'permissions' && (
        <div className="space-y-6">
          {/* Quick Guidance / Instructions Banner */}
          <div className="p-4 rounded-3xl bg-gradient-to-r from-purple-950/40 via-indigo-950/30 to-slate-950 border border-purple-500/30 shadow-xl space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2 text-purple-300 font-bold text-xs font-display">
                <Sparkles className="w-4 h-4 text-purple-400 animate-pulse" />
                <span>SuperAdmin Role & Permission Manager Guide</span>
              </div>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30">
                MODULE-WISE RBAC
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-[11px] text-slate-300 font-sans pt-1">
              <div className="flex items-center space-x-2 p-2 rounded-xl bg-slate-900/60 border border-slate-800">
                <span className="w-5 h-5 rounded-full bg-purple-500/20 text-purple-300 font-mono font-bold flex items-center justify-center shrink-0">1</span>
                <span>Select Target Role below (e.g. <strong>TeamManager</strong>)</span>
              </div>
              <div className="flex items-center space-x-2 p-2 rounded-xl bg-slate-900/60 border border-slate-800">
                <span className="w-5 h-5 rounded-full bg-purple-500/20 text-purple-300 font-mono font-bold flex items-center justify-center shrink-0">2</span>
                <span>View & check active permissions per module</span>
              </div>
              <div className="flex items-center space-x-2 p-2 rounded-xl bg-slate-900/60 border border-slate-800">
                <span className="w-5 h-5 rounded-full bg-purple-500/20 text-purple-300 font-mono font-bold flex items-center justify-center shrink-0">3</span>
                <span>Click <strong>+ Add Permission</strong> to create new capabilities</span>
              </div>
              <div className="flex items-center space-x-2 p-2 rounded-xl bg-slate-900/60 border border-slate-800">
                <span className="w-5 h-5 rounded-full bg-purple-500/20 text-purple-300 font-mono font-bold flex items-center justify-center shrink-0">4</span>
                <span>Click <strong>Save Role Permissions</strong> to persist changes</span>
              </div>
            </div>
          </div>

          {/* Role Selector Header */}
          <div className="glass-panel p-5 rounded-3xl border border-slate-800 bg-slate-900/60 shadow-xl space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-sm font-bold text-white font-display flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-purple-400" />
                  <span>Choose Target Role to Configure Permissions</span>
                </h3>
                <p className="text-xs text-slate-400">
                  Select a role below to view, check, or revoke system permissions. Changes take effect on next token/session refresh.
                </p>
              </div>

              {/* Action Buttons: Presets & Add Permission & Save */}
              <div className="flex items-center space-x-2 flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleOpenAddPermModal()}
                  className="px-3.5 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 text-xs font-bold transition cursor-pointer flex items-center space-x-1"
                  title="Create a new permission under any module"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Permission</span>
                </button>

                <div className="h-4 w-px bg-slate-800 hidden sm:block" />

                <button
                  type="button"
                  onClick={() => handleApplyPreset('default')}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-purple-300 text-xs font-bold transition cursor-pointer"
                  title="Restore default permissions for this role"
                >
                  Default Preset
                </button>
                <button
                  type="button"
                  onClick={() => handleApplyPreset('readonly')}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition cursor-pointer"
                  title="Grant read-only (.view) access only"
                >
                  Read-Only
                </button>
                <button
                  type="button"
                  onClick={handleSelectAllPerms}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition cursor-pointer"
                >
                  Select All
                </button>
                <button
                  type="button"
                  onClick={handleClearAllPerms}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 text-xs font-bold transition cursor-pointer"
                >
                  Clear All
                </button>
                <button
                  type="button"
                  onClick={handleSaveRolePermissions}
                  disabled={isSavingPerms}
                  className={`px-4 py-1.5 rounded-xl font-black text-xs shadow-md transition cursor-pointer flex items-center space-x-1.5 disabled:opacity-50 ${
                    isDirty
                      ? 'bg-gradient-to-r from-purple-500 via-indigo-600 to-purple-500 text-white shadow-purple-500/30 animate-pulse'
                      : 'bg-gradient-to-r from-purple-500 to-indigo-600 text-white shadow-purple-500/20'
                  }`}
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{isSavingPerms ? 'Saving...' : isDirty ? 'Save Changes *' : 'Save Role Permissions'}</span>
                </button>
              </div>
            </div>

            {/* Role Badges with explicit, easily understandable titles (Franchise, Player, Admin, etc.) */}
            <div className="flex items-center space-x-2 flex-wrap gap-2.5">
              {roles.map((r) => {
                const isSelected = r.id === selectedRoleId;
                const roleMeta = getRoleDisplayInfo(r.name);

                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => handleSelectRole(r.id)}
                    className={`px-4 py-2.5 rounded-2xl font-bold text-xs transition cursor-pointer flex flex-col items-start gap-1 border ${
                      isSelected
                        ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white border-purple-400 shadow-lg shadow-purple-500/30 scale-[1.02]'
                        : 'bg-slate-950 text-slate-300 border-slate-800 hover:bg-slate-900 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center space-x-2 w-full justify-between gap-2.5">
                      <div className="flex items-center space-x-1.5">
                        <span className="text-sm">{roleMeta.icon}</span>
                        <span className="font-black text-white text-xs">{roleMeta.mainTitle}</span>
                        <span className={`text-[10px] px-1.5 py-0.2 rounded font-mono ${
                          isSelected ? 'bg-purple-950/80 text-purple-200 border border-purple-400/30' : 'bg-slate-900 text-slate-400 border border-slate-800'
                        }`}>
                          ({roleMeta.systemCode})
                        </span>
                      </div>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-bold ${
                        isSelected ? 'bg-black/40 text-white' : 'bg-slate-900 text-slate-400 border border-slate-800'
                      }`}>
                        {(r.permissions || []).length} perms
                      </span>
                    </div>
                    <span className={`text-[10px] font-sans font-semibold tracking-wide ${
                      isSelected ? 'text-purple-200' : 'text-slate-400'
                    }`}>
                      {roleMeta.subLabel}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Selected Role Info Card with Active Permissions Drawer */}
            {selectedRole && (
              <div className="p-4 rounded-3xl bg-purple-950/20 border border-purple-500/30 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-purple-300 font-bold font-display text-sm">
                        Configuring Permissions for:
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-white bg-purple-900/60 px-2.5 py-0.5 rounded-xl border border-purple-400/40 font-black text-xs font-mono">
                        <span>{getRoleDisplayInfo(selectedRole.name).icon}</span>
                        <span>{getRoleDisplayInfo(selectedRole.name).mainTitle}</span>
                        <span className="text-purple-300">({getRoleDisplayInfo(selectedRole.name).systemCode})</span>
                      </span>
                      {isDirty && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black font-mono bg-amber-500/20 text-amber-300 border border-amber-500/40 animate-pulse">
                          ● Unsaved Changes
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-300 mt-1 flex items-center gap-1.5 flex-wrap">
                      <span className="text-purple-200 font-semibold">{getRoleDisplayInfo(selectedRole.name).subLabel}</span>
                      <span className="text-slate-500">•</span>
                      <span className="text-slate-400">{selectedRole.description || 'System-defined auction role permissions.'}</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-mono text-purple-300 font-bold bg-purple-900/40 px-3 py-1 rounded-xl border border-purple-500/30">
                      {selectedPermissionIds.length} / {permissions.length} Permissions Active
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowActiveDrawer(prev => !prev)}
                      className="text-xs font-bold text-purple-400 hover:text-purple-300 flex items-center gap-1 transition cursor-pointer"
                    >
                      <span>{showActiveDrawer ? 'Hide Active List' : 'Show Active List'}</span>
                      {showActiveDrawer ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                {/* SHOWCASE OF CURRENTLY ACTIVE PERMISSIONS (Answers: "currently which permission add how to show this page") */}
                {showActiveDrawer && (
                  <div className="pt-3 border-t border-purple-500/20 space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-mono font-bold text-slate-400">
                      <span className="flex items-center gap-1.5 text-purple-300">
                        <CheckSquare className="w-3.5 h-3.5 text-emerald-400" />
                        <span>CURRENTLY ACTIVE PERMISSIONS ({activePermissions.length})</span>
                      </span>
                      {activePermissions.length > 0 && (
                        <span className="text-slate-500 text-[10px]">Click '✕' on any chip to revoke</span>
                      )}
                    </div>

                    {activePermissions.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto p-1">
                        {activePermissions.map(p => (
                          <div
                            key={p.id}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-purple-500/15 border border-purple-500/40 text-purple-200 text-xs font-medium group hover:bg-purple-500/25 transition"
                          >
                            <span className="text-[10px] uppercase font-bold text-purple-400 font-mono">
                              {p.module}:
                            </span>
                            <span className="font-semibold text-white">{p.name}</span>
                            <span className="text-[10px] font-mono text-slate-400">({p.code})</span>
                            <button
                              type="button"
                              onClick={() => handleRemoveActivePermissionTag(p.id)}
                              className="text-slate-400 hover:text-rose-400 hover:scale-125 transition ml-0.5 cursor-pointer"
                              title={`Revoke ${p.name}`}
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="p-3 text-center text-xs text-slate-500 italic font-mono rounded-xl bg-slate-950/40 border border-slate-800">
                        No permissions currently active for this role. Select checkboxes below or apply a Quick Preset.
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Filter, Search & Module Navigator Bar */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-2 border-t border-slate-800/80">
              {/* Search Bar */}
              <div className="relative flex-1 max-w-md">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search permissions by name, code (e.g. teams.squad) or module..."
                  value={permSearch}
                  onChange={(e) => setPermSearch(e.target.value)}
                  className="w-full pl-9 pr-8 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-500 text-xs focus:outline-none focus:border-purple-500 transition font-sans"
                />
                {permSearch && (
                  <button
                    type="button"
                    onClick={() => setPermSearch('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Status Filter Tabs (All / Active Only / Inactive Only) */}
              <div className="flex items-center gap-1.5 flex-wrap">
                {[
                  { id: 'all', label: `All Perms (${permissions.length})` },
                  { id: 'active', label: `Active Only (${selectedPermissionIds.length})` },
                  { id: 'inactive', label: `Inactive (${permissions.length - selectedPermissionIds.length})` }
                ].map(tab => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setPermStatusFilter(tab.id as any)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer font-mono ${
                      permStatusFilter === tab.id
                        ? 'bg-purple-500 text-white shadow-md shadow-purple-500/20'
                        : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}

                {/* Module Filter Select */}
                <select
                  value={permModuleFilter}
                  onChange={(e) => setPermModuleFilter(e.target.value)}
                  className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-300 text-xs font-bold focus:outline-none focus:border-purple-500 transition cursor-pointer"
                >
                  <option value="all">All Modules ({Object.keys(groupedPermissions).length})</option>
                  {Object.entries(groupedPermissions).map(([modName, perms]) => {
                    const activeInMod = perms.filter(p => selectedPermissionIds.includes(p.id)).length;
                    return (
                      <option key={modName} value={modName}>
                        {modName} ({activeInMod}/{perms.length} Active)
                      </option>
                    );
                  })}
                </select>
              </div>
            </div>

            {/* Feedback notification banner */}
            {permsFeedback && (
              <div className={`p-3 rounded-2xl text-xs font-semibold flex items-center space-x-2 ${
                permsFeedback.type === 'success' 
                  ? 'bg-emerald-950/40 border border-emerald-500/40 text-emerald-300' 
                  : 'bg-rose-950/40 border border-rose-500/40 text-rose-300'
              }`}>
                {permsFeedback.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
                <span>{permsFeedback.message}</span>
              </div>
            )}
          </div>

          {/* Grouped Permissions Matrix */}
          {loadingRolesPerms ? (
            <div className="p-12 text-center text-slate-400 font-mono text-xs glass-panel rounded-3xl border border-slate-800">
              <RefreshCw className="w-6 h-6 text-purple-400 animate-spin mx-auto mb-2" />
              <span>Loading permission modules...</span>
            </div>
          ) : Object.keys(filteredGroupedPermissions).length === 0 ? (
            <div className="glass-panel p-12 text-center rounded-3xl border border-slate-800 bg-slate-900/60 space-y-3">
              <Search className="w-8 h-8 text-slate-600 mx-auto" />
              <h4 className="text-sm font-bold text-white">No Permissions Match Your Filters</h4>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                No permissions found matching search '{permSearch}' or filter '{permStatusFilter}'.
              </p>
              <button
                type="button"
                onClick={() => {
                  setPermSearch('');
                  setPermStatusFilter('all');
                  setPermModuleFilter('all');
                }}
                className="px-4 py-2 rounded-xl bg-purple-500 hover:bg-purple-400 text-white font-bold text-xs transition cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Object.entries(filteredGroupedPermissions).map(([moduleName, modulePerms]) => {
                const activeInModCount = modulePerms.filter(p => selectedPermissionIds.includes(p.id)).length;
                const allModuleSelected = modulePerms.length > 0 && modulePerms.every(p => selectedPermissionIds.includes(p.id));
                const hasActive = activeInModCount > 0;

                return (
                  <div 
                    key={moduleName} 
                    className={`glass-panel p-5 rounded-3xl border transition-all duration-200 space-y-3 ${
                      allModuleSelected
                        ? 'border-emerald-500/50 bg-gradient-to-br from-emerald-950/20 via-slate-900/80 to-slate-900/60 shadow-lg shadow-emerald-500/5'
                        : hasActive
                        ? 'border-purple-500/50 bg-gradient-to-br from-purple-950/20 via-slate-900/80 to-slate-900/60 shadow-lg shadow-purple-500/5'
                        : 'border-slate-800 bg-slate-900/60'
                    }`}
                  >
                    {/* Module Header */}
                    <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                      <div className="flex items-center space-x-2">
                        <span className="text-base select-none">{getModuleBadge(moduleName).icon}</span>
                        <h4 className="font-bold text-white text-xs uppercase tracking-wider font-mono">
                          {moduleName} Module
                        </h4>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                          allModuleSelected
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                            : hasActive
                            ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                            : 'bg-slate-800 text-slate-500'
                        }`}>
                          {activeInModCount} / {modulePerms.length} Active {allModuleSelected ? '• ALL' : ''}
                        </span>
                      </div>

                      <div className="flex items-center space-x-2">
                        <button
                          type="button"
                          onClick={() => handleOpenAddPermModal(moduleName)}
                          className="text-[11px] font-bold text-slate-400 hover:text-emerald-400 transition cursor-pointer flex items-center space-x-1"
                          title={`Add new permission to ${moduleName}`}
                        >
                          <Plus className="w-3 h-3" />
                          <span>Add</span>
                        </button>
                        <span className="text-slate-700">|</span>
                        <button
                          type="button"
                          onClick={() => handleToggleModulePermissions(modulePerms)}
                          className={`text-[11px] font-bold transition cursor-pointer ${
                            allModuleSelected ? 'text-rose-400 hover:text-rose-300' : 'text-purple-400 hover:text-purple-300'
                          }`}
                        >
                          {allModuleSelected ? 'Uncheck All' : 'Check All'}
                        </button>
                      </div>
                    </div>

                    {/* Permissions List for this module */}
                    <div className="space-y-2">
                      {modulePerms.map((perm) => {
                        const isChecked = selectedPermissionIds.includes(perm.id);

                        return (
                          <label
                            key={perm.id}
                            className={`flex items-start space-x-3 p-2.5 rounded-2xl border transition cursor-pointer select-none ${
                              isChecked
                                ? 'bg-purple-950/40 border-purple-500/50 text-purple-100 shadow-sm'
                                : 'bg-slate-950/60 border-slate-800/80 text-slate-400 hover:bg-slate-800/50'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => handleTogglePermission(perm.id)}
                              className="mt-0.5 rounded border-slate-700 text-purple-500 focus:ring-purple-400 cursor-pointer"
                            />
                            <div className="flex-1 text-xs">
                              <div className="flex items-center justify-between">
                                <span className={`font-semibold ${isChecked ? 'text-white' : 'text-slate-300'}`}>
                                  {perm.name}
                                </span>
                                <span className={`font-mono text-[10px] px-1.5 py-0.2 rounded ${
                                  isChecked ? 'bg-purple-900/50 text-purple-300' : 'bg-slate-900 text-slate-500'
                                }`}>
                                  {perm.code}
                                </span>
                              </div>
                              {perm.description && (
                                <p className="text-[10px] text-slate-400 mt-0.5 leading-relaxed font-sans">
                                  {perm.description}
                                </p>
                              )}
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Sticky Bottom Save Bar */}
          <div className="sticky bottom-4 z-20 glass-panel p-4 rounded-3xl border border-purple-500/40 bg-slate-950/95 shadow-2xl flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center space-x-3 text-xs">
              <Shield className="w-5 h-5 text-purple-400 shrink-0" />
              <div className="space-y-0.5">
                <span className="text-slate-300 font-mono">
                  Role: <strong className="text-white">{selectedRole?.name}</strong> • Active Permissions: <strong className="text-purple-400">{selectedPermissionIds.length}</strong> / {permissions.length}
                </span>
                {isDirty && (
                  <p className="text-[11px] text-amber-400 font-bold flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping inline-block" />
                    <span>Unsaved changes detected. Click 'Save Role Permissions' to persist.</span>
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={() => handleApplyPreset('default')}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 text-xs font-bold border border-slate-800 transition cursor-pointer"
              >
                Reset to Default
              </button>
              <button
                type="button"
                onClick={handleSaveRolePermissions}
                disabled={isSavingPerms}
                className={`px-6 py-2.5 rounded-2xl font-black text-xs shadow-lg transition cursor-pointer flex items-center space-x-2 disabled:opacity-50 ${
                  isDirty
                    ? 'bg-gradient-to-r from-purple-500 via-indigo-600 to-purple-500 text-white shadow-purple-500/30 scale-105'
                    : 'bg-gradient-to-r from-purple-500 to-indigo-600 text-white shadow-purple-500/25'
                }`}
              >
                <Save className="w-4 h-4" />
                <span>{isSavingPerms ? 'Saving Permissions...' : 'Save Role Permissions'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: EDIT USER ROLE & ACCESS (SuperAdmin manual assignment)             */}
      {/* ========================================================================= */}
      {isEditUserModalOpen && selectedUserForEdit && (
        <Modal
          isOpen={isEditUserModalOpen}
          onClose={() => setIsEditUserModalOpen(false)}
          title={`Set Role & Access: ${selectedUserForEdit.fullName || selectedUserForEdit.username}`}
        >
          <form onSubmit={handleSaveUserRole} className="space-y-4 text-xs">
            {/* User Summary Pill */}
            <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-1">
              <p className="font-bold text-white text-sm">
                {selectedUserForEdit.fullName || selectedUserForEdit.username}
              </p>
              <p className="text-slate-400 font-mono text-[11px]">{selectedUserForEdit.email}</p>
              <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full text-[10px] font-mono bg-slate-900 border border-slate-700 text-amber-300">
                Current Role: {formatRoleType(selectedUserForEdit.roleType)}
              </span>
            </div>

            {/* Role Selection Dropdown */}
            <div>
              <label className="block font-semibold text-slate-300 mb-1">
                Assign System Role *
              </label>
              <select
                value={editRoleType}
                onChange={(e) => {
                  const newRole = Number(e.target.value) as UserRoleType;
                  setEditRoleType(newRole);
                  setEditRoleId(newRole);
                }}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white font-bold focus:outline-none focus:border-amber-400 cursor-pointer"
              >
                <option value={UserRoleType.Viewer}>🏏 Player / Spectator (Viewer)</option>
                <option value={UserRoleType.TeamManager}>💼 Franchise Manager (Team Manager)</option>
                <option value={UserRoleType.Auctioneer}>🔨 Live Auctioneer</option>
                <option value={UserRoleType.Admin}>🛡️ League Administrator (Admin)</option>
                <option value={UserRoleType.SuperAdmin}>👑 SuperAdmin (Full System Control)</option>
              </select>
              <p className="text-[11px] text-slate-400 mt-1">
                {editRoleType === UserRoleType.TeamManager && "Franchise Managers can participate in live auctions, manage team rosters, and manage purse budgets."}
                {editRoleType === UserRoleType.Viewer && "Players and general audience have spectator access and can register in player pools."}
                {editRoleType === UserRoleType.Auctioneer && "Auctioneers conduct live hammer calls and pause/resume lots."}
                {editRoleType === UserRoleType.Admin && "Administrators oversee seasons, auctions, and approvals."}
                {editRoleType === UserRoleType.SuperAdmin && "SuperAdmin has unrestricted system access."}
              </p>
            </div>

            {/* Franchise Team Linking (Conditional on TeamManager or if linking) */}
            {editRoleType === UserRoleType.TeamManager && (
              <div className="p-3.5 rounded-2xl bg-amber-950/20 border border-amber-500/30 space-y-2">
                <label className="block font-semibold text-amber-300">
                  Link to Franchise Team *
                </label>
                <select
                  value={editTeamId || ''}
                  onChange={(e) => setEditTeamId(e.target.value ? Number(e.target.value) : undefined)}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-amber-500/40 text-amber-200 font-bold focus:outline-none focus:border-amber-400 cursor-pointer"
                >
                  <option value="">-- Select Franchise Team --</option>
                  {teams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.teamName} ({t.shortCode})
                    </option>
                  ))}
                </select>
                <p className="text-[10px] text-amber-400/80">
                  This user will be authorized to spend this franchise's purse budget on the auction floor.
                </p>
              </div>
            )}

            {/* Active Status Toggle */}
            <div className="flex items-center space-x-2 pt-1">
              <input
                type="checkbox"
                id="editIsActiveCheckbox"
                checked={editIsActive}
                onChange={(e) => setEditIsActive(e.target.checked)}
                className="rounded border-slate-700 text-amber-500 focus:ring-amber-400 cursor-pointer"
              />
              <label htmlFor="editIsActiveCheckbox" className="font-semibold text-slate-300 cursor-pointer">
                Account Active (uncheck to suspend account access)
              </label>
            </div>

            {/* Action Feedback */}
            {userActionFeedback && (
              <div className={`p-3 rounded-xl text-xs font-semibold flex items-center space-x-2 ${
                userActionFeedback.type === 'success' 
                  ? 'bg-emerald-950/40 border border-emerald-500/40 text-emerald-300' 
                  : 'bg-rose-950/40 border border-rose-500/40 text-rose-300'
              }`}>
                {userActionFeedback.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
                <span>{userActionFeedback.message}</span>
              </div>
            )}

            {/* Modal Buttons */}
            <div className="flex justify-end space-x-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setIsEditUserModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-bold hover:bg-slate-700 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSavingUserRole}
                className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black shadow-md shadow-amber-500/20 transition cursor-pointer flex items-center space-x-1.5 disabled:opacity-50"
              >
                <Check className="w-4 h-4" />
                <span>{isSavingUserRole ? 'Updating...' : 'Save Role Assignment'}</span>
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* ========================================================================= */}
      {/* MODAL: ADD NEW PERMISSION TO MODULE (Module-wise Permission Creator)      */}
      {/* ========================================================================= */}
      {isAddPermModalOpen && (
        <Modal
          isOpen={isAddPermModalOpen}
          onClose={() => setIsAddPermModalOpen(false)}
          title="Add New Permission to Module"
        >
          <form onSubmit={handleCreatePermission} className="space-y-4 text-xs">
            <div className="p-3 rounded-2xl bg-purple-950/20 border border-purple-500/30 text-purple-300 font-sans leading-relaxed">
              Register a new custom capability or access rule. SuperAdmin automatically receives all new permissions, and you can optionally assign it to <strong>{selectedRole ? `${getRoleDisplayInfo(selectedRole.name).mainTitle} (${getRoleDisplayInfo(selectedRole.name).systemCode})` : 'Selected Role'}</strong> immediately.
            </div>

            {/* Target Module Dropdown & New Module Input */}
            <div className="space-y-1.5">
              <label className="block font-semibold text-slate-300">
                Target Module *
              </label>
              <select
                value={newPermModule}
                onChange={(e) => {
                  setNewPermModule(e.target.value);
                  if (e.target.value !== '__NEW__' && !newPermCode) {
                    setNewPermCode(`${e.target.value.toLowerCase()}.`);
                  }
                }}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white font-bold focus:outline-none focus:border-purple-400 cursor-pointer"
              >
                {Object.keys(groupedPermissions).map((m) => (
                  <option key={m} value={m}>
                    {m} Module
                  </option>
                ))}
                <option value="__NEW__">➕ Create New Custom Module...</option>
              </select>

              {newPermModule === '__NEW__' && (
                <div className="pt-2">
                  <label className="block font-semibold text-purple-300 mb-1">
                    Enter New Module Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Matches, Franchise, Stadium, Financials"
                    value={customModuleInput}
                    onChange={(e) => {
                      setCustomModuleInput(e.target.value);
                      if (!newPermCode || newPermCode.endsWith('.')) {
                        setNewPermCode(`${e.target.value.toLowerCase().trim()}.`);
                      }
                    }}
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-purple-500/50 text-white font-bold focus:outline-none focus:border-purple-400"
                  />
                </div>
              )}
            </div>

            {/* Permission Name */}
            <div className="space-y-1.5">
              <label className="block font-semibold text-slate-300">
                Permission Display Name *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Score Live Match, Edit Franchise Profile, Export Audit"
                value={newPermName}
                onChange={(e) => {
                  setNewPermName(e.target.value);
                  const mod = newPermModule === '__NEW__' ? customModuleInput : newPermModule;
                  const slug = e.target.value
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, '_')
                    .replace(/^_+|_+$/g, '');
                  if (mod && slug) {
                    setNewPermCode(`${mod.toLowerCase()}.${slug}`);
                  }
                }}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white font-bold focus:outline-none focus:border-purple-400"
              />
            </div>

            {/* Permission Code */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="block font-semibold text-slate-300">
                  Permission Code (System Key) *
                </label>
                <span className="text-[10px] text-slate-500 font-mono">Format: module.action</span>
              </div>
              <input
                type="text"
                required
                placeholder="e.g. matches.score, teams.logo_edit, bidding.override"
                value={newPermCode}
                onChange={(e) => setNewPermCode(e.target.value.toLowerCase())}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-emerald-400 font-mono text-xs focus:outline-none focus:border-purple-400"
              />
            </div>

            {/* Description */}
            <div className="space-y-1.5">
              <label className="block font-semibold text-slate-300">
                Description (Optional)
              </label>
              <textarea
                rows={2}
                placeholder="Briefly describe what capabilities this permission grants to users..."
                value={newPermDescription}
                onChange={(e) => setNewPermDescription(e.target.value)}
                className="w-full px-4 py-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-200 text-xs focus:outline-none focus:border-purple-400 resize-none font-sans"
              />
            </div>

            {/* Assign to Selected Role Checkbox */}
            {selectedRole && (
              <div className="flex items-center space-x-2 pt-1 p-3 rounded-xl bg-slate-950 border border-slate-800">
                <input
                  type="checkbox"
                  id="newPermAssignCurrentRoleCheckbox"
                  checked={newPermAssignCurrentRole}
                  onChange={(e) => setNewPermAssignCurrentRole(e.target.checked)}
                  className="rounded border-slate-700 text-purple-500 focus:ring-purple-400 cursor-pointer"
                />
                <label htmlFor="newPermAssignCurrentRoleCheckbox" className="font-semibold text-slate-300 cursor-pointer text-xs">
                  Immediately assign this permission to <strong className="text-purple-300">{getRoleDisplayInfo(selectedRole.name).mainTitle} ({getRoleDisplayInfo(selectedRole.name).systemCode})</strong>
                </label>
              </div>
            )}

            {/* Action Feedback */}
            {createPermFeedback && (
              <div className={`p-3 rounded-xl text-xs font-semibold flex items-center space-x-2 ${
                createPermFeedback.type === 'success' 
                  ? 'bg-emerald-950/40 border border-emerald-500/40 text-emerald-300' 
                  : 'bg-rose-950/40 border border-rose-500/40 text-rose-300'
              }`}>
                {createPermFeedback.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
                <span>{createPermFeedback.message}</span>
              </div>
            )}

            {/* Modal Buttons */}
            <div className="flex justify-end space-x-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setIsAddPermModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-bold hover:bg-slate-700 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isCreatingPerm}
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-400 hover:to-indigo-500 text-white font-black shadow-md shadow-purple-500/20 transition cursor-pointer flex items-center space-x-1.5 disabled:opacity-50"
              >
                <Plus className="w-4 h-4" />
                <span>{isCreatingPerm ? 'Creating Permission...' : 'Create & Register Permission'}</span>
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

export default RolePermissionManagement;
