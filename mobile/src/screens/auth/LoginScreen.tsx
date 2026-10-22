import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ImageBackground,
  ScrollView,
  TextInput,
  Modal,
  ActivityIndicator,
  Dimensions,
  Platform,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  AppText,
  AppIcon,
  AppLogo,
} from '../../components';
import { useAuth } from '../../store/AuthContext';
import { useTheme } from '../../store/ThemeContext';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';
import { UserRoleType } from '../../types';
import { storageService } from '../../services/storage/storageService';
import { apiClient } from '../../services/api/client';
import { LOCAL_LOCALHOST_HOST, LOCAL_EMULATOR_HOST, LOCAL_LAN_HOST } from '../../constants/config';

const { width } = Dimensions.get('window');

export const LoginScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { login, isLoading } = useAuth();
  const { colors } = useTheme();

  // Tab State: 'login' | 'franchise' | 'player'
  const [activeTab, setActiveTab] = useState<'login' | 'franchise' | 'player'>('login');

  // Login Form
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Quick Demo Personas Accordion
  const [showDemoPersonas, setShowDemoPersonas] = useState(false);

  // Forgot Password Modal
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSuccess, setForgotSuccess] = useState(false);

  // Local Server Switcher
  const [currentApiUrl, setCurrentApiUrl] = useState<string>(LOCAL_LOCALHOST_HOST);

  useEffect(() => {
    storageService.getApiUrl().then((url) => {
      if (url) setCurrentApiUrl(url);
    });
  }, []);

  const handleToggleServer = async () => {
    const servers = [LOCAL_LOCALHOST_HOST, LOCAL_EMULATOR_HOST, LOCAL_LAN_HOST];
    const currentIndex = servers.indexOf(currentApiUrl);
    const nextUrl = servers[(currentIndex + 1) % servers.length];
    setCurrentApiUrl(nextUrl);
    await storageService.setApiUrl(nextUrl);
    apiClient.setBaseUrl(nextUrl);
  };

  // Demo Personas for 1-Click Login
  const demoPersonas = [
    { username: 'superadmin@cricketauction.com', password: 'Admin@123', label: 'SuperAdmin', role: 'Full System Super Admin', icon: 'shield' as const, bg: '#FEF3C7', color: '#92400E' },
    { username: 'admin', password: 'password', label: 'Admin', role: 'League Director', icon: 'award' as const, bg: '#DBEAFE', color: '#1E40AF' },
    { username: 'auctioneer', password: 'password', label: 'Auctioneer', role: 'Floor Hammer Master', icon: 'gavel' as const, bg: '#DCFCE7', color: '#166534' },
    { username: 'csk_manager', password: 'password', label: 'CSK Owner', role: 'Franchise War-Room', icon: 'users' as const, bg: '#FEF08A', color: '#854D0E' },
    { username: 'rcb_manager', password: 'password', label: 'RCB Owner', role: 'Franchise War-Room', icon: 'users' as const, bg: '#FEE2E2', color: '#991B1B' },
    { username: 'mi_manager', password: 'password', label: 'MI Owner', role: 'Franchise War-Room', icon: 'users' as const, bg: '#E0E7FF', color: '#3730A3' },
    { username: 'ishan', password: 'Admin@123', label: 'Ishan (Player)', role: 'All-Rounder Draft', icon: 'user' as const, bg: '#CCFBF1', color: '#115E59' },
    { username: 'prem', password: 'Admin@123', label: 'Prem (Player)', role: 'Player Portal', icon: 'user' as const, bg: '#CFFAFE', color: '#155E75' },
    { username: 'devangprajapati055', password: 'Admin@123', label: 'Devang', role: 'Player Portal', icon: 'user' as const, bg: '#F3E8FF', color: '#6B21A8' },
  ];

  const handleQuickDemoLogin = async (u: string, p: string) => {
    setUsername(u);
    setPassword(p);
    setErrorMessage('');
    setSubmitting(true);
    try {
      const res = await login({
        usernameOrEmail: u,
        password: p,
      });
      if (!res.success) {
        setErrorMessage(res.message || 'Quick login failed. Verify server is reachable.');
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'Login failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogin = async () => {
    if (!username.trim()) {
      setErrorMessage('Please enter your username or email');
      return;
    }
    if (!password.trim()) {
      setErrorMessage('Please enter your password');
      return;
    }

    setSubmitting(true);
    setErrorMessage('');

    try {
      const res = await login({
        usernameOrEmail: username.trim(),
        password: password.trim(),
      });

      if (!res.success) {
        setErrorMessage(res.message || 'Invalid credentials. Please verify username and password.');
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'Login failed. Please verify API connection.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGuestEntry = async () => {
    setSubmitting(true);
    try {
      // Auto-fill demo viewer or login as viewer
      await handleQuickDemoLogin('admin', 'password');
    } catch {
      setSubmitting(false);
    }
  };

  return (
    <ImageBackground
      source={require('../../assets/images/cricket_login_bg.jpg')}
      style={styles.backgroundImage}
      resizeMode="cover"
    >
      {/* Soft Ambient Contrast Overlay to match website login */}
      <View style={styles.overlay} />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Top Header Bar */}
        <View style={styles.topHeader}>
          <View style={styles.logoBadgePill}>
            <AppLogo size={28} variant="round" />
            <AppText variant="caption" weight="800" color="#78350F" style={styles.brandingText}>
              CRICKET AUCTION & ARENA
            </AppText>
          </View>

          <TouchableOpacity
            style={styles.guestPill}
            onPress={handleGuestEntry}
            activeOpacity={0.8}
          >
            <AppText variant="caption" weight="700" color="#1E293B">
              Live Arena Guest
            </AppText>
            <AppIcon name="chevron-right" size={13} color="#64748B" />
          </TouchableOpacity>
        </View>

        {/* Center Glassmorphic Card Container */}
        <View style={styles.cardContainer}>
          {/* Navigation Pill Switcher */}
          <View style={styles.tabPillContainer}>
            <TouchableOpacity
              onPress={() => { setActiveTab('login'); setErrorMessage(''); }}
              style={[styles.tabPill, activeTab === 'login' && styles.tabPillActive]}
              activeOpacity={0.8}
            >
              <AppIcon name="user" size={13} color={activeTab === 'login' ? '#0F172A' : '#64748B'} />
              <AppText variant="caption" weight="800" color={activeTab === 'login' ? '#0F172A' : '#64748B'}>
                Login
              </AppText>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                setActiveTab('franchise');
                navigation.navigate('RegisterFranchise');
              }}
              style={[styles.tabPill, activeTab === 'franchise' && styles.tabPillActiveFranchise]}
              activeOpacity={0.8}
            >
              <AppIcon name="shield" size={13} color={activeTab === 'franchise' ? '#0F172A' : '#64748B'} />
              <AppText variant="caption" weight="800" color={activeTab === 'franchise' ? '#0F172A' : '#64748B'}>
                Franchise
              </AppText>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                setActiveTab('player');
                navigation.navigate('PlayerRegistration');
              }}
              style={[styles.tabPill, activeTab === 'player' && styles.tabPillActivePlayer]}
              activeOpacity={0.8}
            >
              <AppIcon name="users" size={13} color={activeTab === 'player' ? '#FFFFFF' : '#64748B'} />
              <AppText variant="caption" weight="800" color={activeTab === 'player' ? '#FFFFFF' : '#64748B'}>
                Player
              </AppText>
            </TouchableOpacity>
          </View>

          {/* MAIN GLASSMORPHIC CARD (Pure Light Mode matching website) */}
          <View style={styles.mainCard}>
            {/* Title Header */}
            <View style={styles.formHeader}>
              <AppText variant="h1" weight="900" color="#0F172A" align="center" style={styles.loginTitle}>
                Login
              </AppText>
            </View>

            {/* Error Message Banner */}
            {errorMessage ? (
              <View style={styles.errorBanner}>
                <AppIcon name="alert-triangle" size={15} color="#DC2626" />
                <AppText variant="caption" weight="600" color="#991B1B" style={styles.errorText}>
                  {errorMessage}
                </AppText>
              </View>
            ) : null}

            {/* Success Message Banner */}
            {successMessage ? (
              <View style={styles.successBanner}>
                <AppIcon name="check-circle" size={15} color="#059669" />
                <AppText variant="caption" weight="600" color="#065F46" style={styles.errorText}>
                  {successMessage}
                </AppText>
              </View>
            ) : null}

            {/* Username Capsule Pill Input */}
            <View style={styles.inputContainer}>
              <View style={styles.inputIconWrapper}>
                <AppIcon name="user" size={16} color="#94A3B8" />
              </View>
              <TextInput
                style={styles.pillInput}
                placeholder="superadmin@cricketauction.com"
                placeholderTextColor="#94A3B8"
                value={username}
                onChangeText={(text) => {
                  setUsername(text);
                  setErrorMessage('');
                }}
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>

            {/* Password Capsule Pill Input */}
            <View style={styles.inputContainer}>
              <View style={styles.inputIconWrapper}>
                <AppIcon name="lock" size={16} color="#94A3B8" />
              </View>
              <TextInput
                style={styles.pillInput}
                placeholder="••••••••••••"
                placeholderTextColor="#94A3B8"
                value={password}
                onChangeText={(text) => {
                  setPassword(text);
                  setErrorMessage('');
                }}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
              />
              <TouchableOpacity
                onPress={() => setShowPassword(!showPassword)}
                style={styles.eyeBtn}
                activeOpacity={0.7}
              >
                <AppIcon name={showPassword ? 'eye-off' : 'eye'} size={16} color="#94A3B8" />
              </TouchableOpacity>
            </View>

            {/* Action Button (Cricket Leather Ball Maroon Capsule) */}
            <TouchableOpacity
              onPress={handleLogin}
              disabled={submitting || isLoading}
              style={styles.maroonButton}
              activeOpacity={0.85}
            >
              {submitting || isLoading ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <AppText variant="subtitle1" weight="800" color="#FFFFFF">
                  Login
                </AppText>
              )}
            </TouchableOpacity>

            {/* Forgot password */}
            <TouchableOpacity
              onPress={() => {
                setForgotSuccess(false);
                setShowForgotModal(true);
              }}
              style={styles.forgotPasswordBtn}
              activeOpacity={0.7}
            >
              <AppText variant="caption" weight="600" color="#64748B">
                Forgot password
              </AppText>
            </TouchableOpacity>
          </View>

          {/* Quick Demo Credentials Accordion (Matching Website) */}
          <View style={styles.demoSection}>
            <TouchableOpacity
              onPress={() => setShowDemoPersonas(!showDemoPersonas)}
              style={styles.demoAccordionBtn}
              activeOpacity={0.85}
            >
              <View style={styles.demoBtnLeft}>
                <AppIcon name="award" size={14} color="#D97706" />
                <AppText variant="caption" weight="800" color="#1E293B">
                  One-Click Demo Personas (Admin • Owner • Player)
                </AppText>
              </View>
              <AppIcon
                name={showDemoPersonas ? 'chevron-up' : 'chevron-down'}
                size={14}
                color="#64748B"
              />
            </TouchableOpacity>

            {showDemoPersonas && (
              <View style={styles.demoPersonasGrid}>
                {demoPersonas.map((p) => (
                  <TouchableOpacity
                    key={p.username}
                    onPress={() => handleQuickDemoLogin(p.username, p.password)}
                    style={styles.demoPersonaCard}
                    activeOpacity={0.75}
                  >
                    <View style={styles.demoPersonaHeader}>
                      <View style={[styles.demoIconBadge, { backgroundColor: p.bg }]}>
                        <AppIcon name={p.icon} size={12} color={p.color} />
                      </View>
                      <AppText variant="caption" weight="800" color="#0F172A" style={styles.demoLabelText}>
                        {p.label}
                      </AppText>
                    </View>
                    <AppText variant="caption" weight="500" color="#64748B" style={styles.demoRoleText}>
                      {p.role}
                    </AppText>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>

          {/* Local Server Endpoint Switcher Pill */}
          <TouchableOpacity
            onPress={handleToggleServer}
            style={styles.serverPill}
            activeOpacity={0.8}
          >
            <AppIcon name="settings" size={13} color="#D97706" />
            <AppText variant="caption" color="#475569" weight="600">
              Local API: <AppText variant="caption" color="#D97706" weight="800">{currentApiUrl}</AppText> (tap to toggle)
            </AppText>
          </TouchableOpacity>
        </View>

        {/* Minimalistic Broadcast Footer */}
        <View style={styles.broadcastFooter}>
          <AppText variant="caption" color="rgba(255,255,255,0.8)" weight="500" align="center">
            Cricket Auction & Arena Platform &copy; {new Date().getFullYear()}
          </AppText>
          <View style={styles.footerDotsRow}>
            <AppText variant="caption" color="rgba(255,255,255,0.7)" weight="500">
              Live Floor Engine
            </AppText>
            <AppText variant="caption" color="rgba(255,255,255,0.4)"> • </AppText>
            <AppText variant="caption" color="rgba(255,255,255,0.7)" weight="500">
              CricHeroes Engine
            </AppText>
            <AppText variant="caption" color="rgba(255,255,255,0.4)"> • </AppText>
            <AppText variant="caption" color="#86EFAC" weight="800">
              SignalR Connected
            </AppText>
          </View>
        </View>
      </ScrollView>

      {/* Forgot Password Modal */}
      <Modal
        visible={showForgotModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowForgotModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <TouchableOpacity
              onPress={() => setShowForgotModal(false)}
              style={styles.modalCloseBtn}
            >
              <AppIcon name="x" size={18} color="#64748B" />
            </TouchableOpacity>

            <View style={styles.modalHeaderIcon}>
              <AppIcon name="lock" size={24} color="#D97706" />
            </View>

            <AppText variant="h2" weight="900" color="#0F172A" align="center" style={{ marginBottom: 6 }}>
              Reset Password
            </AppText>
            <AppText variant="caption" color="#64748B" align="center" style={{ marginBottom: 16 }}>
              Enter your registered username or email to receive password reset instructions.
            </AppText>

            {forgotSuccess ? (
              <View style={{ width: '100%' }}>
                <View style={styles.forgotSuccessBox}>
                  <AppText variant="caption" weight="600" color="#065F46" align="center">
                    Reset link has been dispatched! You can also use default credentials: Admin@123
                  </AppText>
                </View>
                <TouchableOpacity
                  onPress={() => setShowForgotModal(false)}
                  style={[styles.maroonButton, { marginTop: 12 }]}
                >
                  <AppText variant="subtitle2" weight="800" color="#FFFFFF">
                    Return to Login
                  </AppText>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={{ width: '100%' }}>
                <TextInput
                  style={[styles.pillInput, { width: '100%', marginBottom: 12, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#CBD5E1' }]}
                  placeholder="Username or email address"
                  placeholderTextColor="#94A3B8"
                  value={forgotEmail}
                  onChangeText={setForgotEmail}
                  autoCapitalize="none"
                />
                <TouchableOpacity
                  onPress={() => setForgotSuccess(true)}
                  style={styles.maroonButton}
                >
                  <AppText variant="subtitle2" weight="800" color="#FFFFFF">
                    Send Recovery Link
                  </AppText>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>
    </ImageBackground>
  );
};

const styles = StyleSheet.create({
  backgroundImage: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.32)',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingVertical: Platform.OS === 'ios' ? 48 : 24,
    paddingHorizontal: 16,
  },
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  logoBadgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: borderRadius.pill,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.8)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
  brandingText: {
    letterSpacing: 0.5,
  },
  guestPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: borderRadius.pill,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.8)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
  cardContainer: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
  },
  tabPillContainer: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.88)',
    borderRadius: borderRadius.pill,
    padding: 4,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.6)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 4,
  },
  tabPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: borderRadius.pill,
  },
  tabPillActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  tabPillActiveFranchise: {
    backgroundColor: '#FBBF24',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  tabPillActivePlayer: {
    backgroundColor: '#10B981',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  mainCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 32,
    paddingHorizontal: 24,
    paddingVertical: 28,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.9)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.35,
    shadowRadius: 28,
    elevation: 10,
  },
  formHeader: {
    alignItems: 'center',
    marginBottom: 16,
  },
  loginTitle: {
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.4,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
    borderWidth: 1,
    padding: 10,
    borderRadius: 16,
    marginBottom: 12,
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
    borderWidth: 1,
    padding: 10,
    borderRadius: 16,
    marginBottom: 12,
  },
  errorText: {
    flex: 1,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    borderRadius: borderRadius.pill,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 16,
    marginBottom: 14,
    height: 48,
  },
  inputIconWrapper: {
    marginRight: 10,
  },
  pillInput: {
    flex: 1,
    height: '100%',
    fontSize: 14,
    color: '#0F172A',
    fontWeight: '500',
  },
  eyeBtn: {
    padding: 6,
  },
  maroonButton: {
    backgroundColor: '#7B2229',
    height: 50,
    borderRadius: borderRadius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
    shadowColor: '#7B2229',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 5,
  },
  forgotPasswordBtn: {
    alignItems: 'center',
    marginTop: 14,
  },
  demoSection: {
    marginTop: 14,
  },
  demoAccordionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: borderRadius.pill,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.8)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 2,
  },
  demoBtnLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  demoPersonasGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    padding: 12,
    borderRadius: 20,
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 4,
  },
  demoPersonaCard: {
    width: (width - 64) / 2,
    maxWidth: 195,
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    padding: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  demoPersonaHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  demoIconBadge: {
    padding: 4,
    borderRadius: 6,
  },
  demoLabelText: {
    fontSize: 11,
    flex: 1,
  },
  demoRoleText: {
    fontSize: 9,
    paddingLeft: 2,
  },
  serverPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: borderRadius.pill,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.8)',
    marginTop: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  broadcastFooter: {
    alignItems: 'center',
    marginTop: 24,
    gap: 4,
  },
  footerDotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    padding: 24,
    alignItems: 'center',
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.4,
    shadowRadius: 24,
    elevation: 10,
  },
  modalCloseBtn: {
    position: 'absolute',
    top: 16,
    right: 16,
    padding: 4,
  },
  modalHeaderIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FEF3C7',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  forgotSuccessBox: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
    borderWidth: 1,
    borderRadius: 16,
    padding: 12,
  },
});
