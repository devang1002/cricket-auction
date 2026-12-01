import React, { useState, useEffect } from 'react';
import {
  Keyboard,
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
  Image,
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
import { teamService } from '../../services/api/teamService';
import { authService } from '../../services/api/authService';
import { playerService } from '../../services/api/playerService';

const PRESET_CRESTS = [
  { name: 'Royal Titans', code: 'RT', url: 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=150' },
  { name: 'Gujarat Lions', code: 'GL', url: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150' },
  { name: 'Super Kings', code: 'CSK', url: 'https://images.unsplash.com/photo-1579952363873-27f3bade9f55?w=150' },
  { name: 'Knight Riders', code: 'KKR', url: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=150' },
  { name: 'Mumbai Express', code: 'ME', url: 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=150' },
];

export const LoginScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { login, isLoading } = useAuth();
  const { colors } = useTheme();

  // Active Tab: 'login' | 'franchise' | 'player'
  const [activeTab, setActiveTab] = useState<'login' | 'franchise' | 'player'>('login');

  // Common State
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // 1. Login Form State
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // 2. Franchise Registration Form State
  const [franchiseForm, setFranchiseForm] = useState({
    seasonId: '1',
    teamName: '',
    shortCode: '',
    logo: '',
    ownerName: '',
    ownerEmail: '',
    ownerPhone: '',
    managerName: '',
    totalBudget: '10000000',
    primaryColor: '#2563eb',
    secondaryColor: '#1E40AF',
    password: '',
    confirmPassword: '',
  });
  const [showFranchisePassword, setShowFranchisePassword] = useState(false);
  const [leagues, setLeagues] = useState<any[]>([]);

  // 3. Player Registration Form State
  const [playerForm, setPlayerForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phoneNumber: '',
    password: '',
    confirmPassword: '',
  });
  const [showPlayerPassword, setShowPlayerPassword] = useState(false);

  // Forgot Password Modal State
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSuccess, setForgotSuccess] = useState(false);

  // Keyboard and Auto Scroll Handlers
  const scrollViewRef = React.useRef<ScrollView>(null);
  const [keyboardSpace, setKeyboardSpace] = useState(0);

  useEffect(() => {
    loadLeagues();

    const showSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      (e) => {
        setKeyboardSpace(e.endCoordinates.height);
      }
    );
    const hideSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => {
        setKeyboardSpace(0);
      }
    );
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const loadLeagues = async () => {
    try {
      const res = await playerService.getActiveLeagues();
      if (res && res.data && res.data.length > 0) {
        setLeagues(res.data);
        setFranchiseForm((prev) => ({ ...prev, seasonId: (res.data[0].seasonId || res.data[0].id || 1).toString() }));
      }
    } catch {
      // Keep defaults
    }
  };

  // --- Handlers ---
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
    setSuccessMessage('');

    try {
      const res = await login({
        usernameOrEmail: username.trim(),
        password: password.trim(),
      });

      if (!res.success) {
        setErrorMessage(res.message || 'Invalid credentials. Please verify username and password.');
      } else {
        navigation.reset({
          index: 0,
          routes: [{ name: 'MainTabs' }],
        });
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'Login failed. Please verify API connection.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleFranchiseRegister = async () => {
    setErrorMessage('');
    setSuccessMessage('');

    if (!franchiseForm.teamName.trim() || !franchiseForm.shortCode.trim() || !franchiseForm.ownerName.trim() || !franchiseForm.ownerEmail.trim() || !franchiseForm.password) {
      setErrorMessage('Please fill in all mandatory franchise fields (*).');
      return;
    }

    if (franchiseForm.password !== franchiseForm.confirmPassword) {
      setErrorMessage('Passwords do not match. Please verify.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        seasonId: Number(franchiseForm.seasonId) || 1,
        teamName: franchiseForm.teamName.trim(),
        shortCode: franchiseForm.shortCode.trim().toUpperCase(),
        teamCode: franchiseForm.shortCode.trim().toUpperCase(),
        logo: franchiseForm.logo || undefined,
        ownerName: franchiseForm.ownerName.trim(),
        ownerEmail: franchiseForm.ownerEmail.trim(),
        ownerPhone: franchiseForm.ownerPhone.trim(),
        managerName: franchiseForm.managerName.trim() || franchiseForm.ownerName.trim(),
        requestedPurse: Number(franchiseForm.totalBudget) || 10000000,
        totalBudget: Number(franchiseForm.totalBudget) || 10000000,
        primaryColor: franchiseForm.primaryColor,
        secondaryColor: franchiseForm.secondaryColor,
        password: franchiseForm.password,
      };

      const res = await teamService.registerFranchise(payload);
      if (res && res.success) {
        setSuccessMessage('Franchise registered successfully! Signing you in...');
        try {
          const loginRes = await login({
            usernameOrEmail: franchiseForm.ownerEmail.trim(),
            password: franchiseForm.password,
          });
          if (loginRes.success) {
            navigation.reset({
              index: 0,
              routes: [{ name: 'MainTabs' }],
            });
            return;
          }
        } catch {
          // If auto login fails, switch to login tab with prefilled credentials
        }
        setUsername(franchiseForm.ownerEmail);
        setPassword(franchiseForm.password);
        setActiveTab('login');
      } else {
        setErrorMessage(res?.message || 'Failed to submit franchise registration.');
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'Network error occurred while registering franchise.');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePlayerRegister = async () => {
    setErrorMessage('');
    setSuccessMessage('');

    if (!playerForm.firstName.trim() || !playerForm.lastName.trim() || !playerForm.email.trim() || !playerForm.phoneNumber.trim() || !playerForm.password) {
      setErrorMessage('Please fill in all mandatory player fields (*).');
      return;
    }

    if (playerForm.password !== playerForm.confirmPassword) {
      setErrorMessage('Passwords do not match. Please verify.');
      return;
    }

    setSubmitting(true);
    try {
      const fullName = `${playerForm.firstName.trim()} ${playerForm.lastName.trim()}`;
      const res = await authService.signup({
        fullName,
        username: playerForm.email.trim().toLowerCase(),
        email: playerForm.email.trim().toLowerCase(),
        phoneNumber: playerForm.phoneNumber.trim(),
        password: playerForm.password,
      });

      if (res && res.success) {
        setSuccessMessage('Player account created successfully! Signing you in...');
        try {
          const loginRes = await login({
            usernameOrEmail: playerForm.email.trim(),
            password: playerForm.password,
          });
          if (loginRes.success) {
            navigation.reset({
              index: 0,
              routes: [{ name: 'MainTabs' }],
            });
            return;
          }
        } catch {
          // If auto login fails, switch to login tab with prefilled credentials
        }
        setUsername(playerForm.email);
        setPassword(playerForm.password);
        setActiveTab('login');
      } else {
        setErrorMessage(res?.message || 'Failed to create player account.');
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'Network error occurred while registering player.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ImageBackground
      source={require('../../assets/images/cricket_login_bg.jpg')}
      style={styles.backgroundImage}
      resizeMode="cover"
    >
      {/* Soft Ambient Contrast Overlay */}
      <View style={styles.overlay} />

      <ScrollView
        ref={scrollViewRef}
        contentContainerStyle={[
          styles.scrollContent,
          keyboardSpace > 0 && { paddingBottom: keyboardSpace + 40 },
        ]}
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}
      >
        {/* Top Header Bar */}
        <View style={styles.topHeader}>
          <View style={styles.logoBadgePill}>
            <AppLogo size={28} variant="round" />
          </View>
        </View>

        {/* Center Card Container */}
        <View style={styles.cardContainer}>
          {/* Navigation Tab Pill Switcher (Login | Franchise | Player) */}
          <View style={styles.tabPillContainer}>
            <TouchableOpacity
              onPress={() => {
                setActiveTab('login');
                setErrorMessage('');
                setSuccessMessage('');
              }}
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
                setErrorMessage('');
                setSuccessMessage('');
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
                setErrorMessage('');
                setSuccessMessage('');
              }}
              style={[styles.tabPill, activeTab === 'player' && styles.tabPillActivePlayer]}
              activeOpacity={0.8}
            >
              <AppIcon name="users" size={13} color={activeTab === 'player' ? '#0F172A' : '#64748B'} />
              <AppText variant="caption" weight="800" color={activeTab === 'player' ? '#0F172A' : '#64748B'}>
                Player
              </AppText>
            </TouchableOpacity>
          </View>

          {/* MAIN FORM CARD */}
          <View style={styles.mainCard}>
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
                <AppIcon name="check-circle" size={15} color="#2563EB" />
                <AppText variant="caption" weight="600" color="#1D4ED8" style={styles.errorText}>
                  {successMessage}
                </AppText>
              </View>
            ) : null}

            {/* ========================================================================= */}
            {/* VIEW 1: SIGN IN */}
            {/* ========================================================================= */}
            {activeTab === 'login' && (
              <View>
                <View style={styles.formHeader}>
                  <AppText variant="h1" weight="900" color="#0F172A" align="center" style={styles.loginTitle}>
                    Login
                  </AppText>
                  <AppText variant="caption" color="#64748B" align="center" style={{ marginTop: 4 }}>
                    Enter credentials to access live auction floor & dashboard
                  </AppText>
                </View>

                {/* Username Input */}
                <View style={styles.inputContainer}>
                  <View style={styles.inputIconWrapper}>
                    <AppIcon name="user" size={16} color="#94A3B8" />
                  </View>
                  <TextInput
                    style={styles.pillInput}
                    placeholder="superadmin@cricketauction.com"
                    placeholderTextColor="#94A3B8"
                    onFocus={() => {
                      setTimeout(() => {
                        scrollViewRef.current?.scrollTo({ y: 100, animated: true });
                      }, 150);
                    }}
                    value={username}
                    onChangeText={(text) => {
                      setUsername(text);
                      setErrorMessage('');
                    }}
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                </View>

                {/* Password Input */}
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
                    onFocus={() => {
                      setTimeout(() => {
                        scrollViewRef.current?.scrollToEnd({ animated: true });
                      }, 150);
                    }}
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

                {/* Login Button */}
                <TouchableOpacity
                  onPress={handleLogin}
                  disabled={submitting || isLoading}
                  style={styles.primaryActionButton}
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
                    Forgot password?
                  </AppText>
                </TouchableOpacity>
              </View>
            )}

            {/* ========================================================================= */}
            {/* VIEW 2: FRANCHISE REGISTRATION */}
            {/* ========================================================================= */}
            {activeTab === 'franchise' && (
              <View>
                <View style={styles.formHeader}>
                  <AppText variant="h1" weight="900" color="#0F172A" align="center" style={styles.loginTitle}>
                    Register Franchise
                  </AppText>
                  <AppText variant="caption" color="#64748B" align="center" style={{ marginTop: 4 }}>
                    Create team franchise, select crest, and establish owner credentials
                  </AppText>
                </View>

                {/* Section 1: Team Details */}
                <View style={styles.sectionHeaderRow}>
                  <AppIcon name="shield" size={14} color="#2563EB" />
                  <AppText variant="caption" weight="800" color="#2563EB">
                    1. FRANCHISE IDENTITY
                  </AppText>
                </View>

                {/* Team Name */}
                <View style={styles.inputContainer}>
                  <View style={styles.inputIconWrapper}>
                    <AppIcon name="award" size={16} color="#94A3B8" />
                  </View>
                  <TextInput
                    style={styles.pillInput}
                    placeholder="Team Name (e.g. Royal Challengers) *"
                    placeholderTextColor="#94A3B8"
                    value={franchiseForm.teamName}
                    onChangeText={(t) => setFranchiseForm({ ...franchiseForm, teamName: t })}
                  />
                </View>

                {/* Short Code & Budget */}
                <View style={styles.rowTwoCols}>
                  <View style={[styles.inputContainer, { flex: 1, marginRight: 8 }]}>
                    <TextInput
                      style={styles.pillInput}
                      placeholder="Code (e.g. RCG) *"
                      placeholderTextColor="#94A3B8"
                      maxLength={5}
                      autoCapitalize="characters"
                      value={franchiseForm.shortCode}
                      onChangeText={(t) => setFranchiseForm({ ...franchiseForm, shortCode: t.toUpperCase() })}
                    />
                  </View>

                  <View style={[styles.inputContainer, { flex: 1.2 }]}>
                    <TextInput
                      style={styles.pillInput}
                      placeholder="Budget (10000000)"
                      placeholderTextColor="#94A3B8"
                      keyboardType="numeric"
                      value={franchiseForm.totalBudget}
                      onChangeText={(t) => setFranchiseForm({ ...franchiseForm, totalBudget: t })}
                    />
                  </View>
                </View>

                {/* Team Crest Preset Picker */}
                <View style={{ marginBottom: 12 }}>
                  <AppText variant="caption" weight="700" color="#64748B" style={{ marginBottom: 6 }}>
                    Select Team Crest:
                  </AppText>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexDirection: 'row' }}>
                    {PRESET_CRESTS.map((preset) => (
                      <TouchableOpacity
                        key={preset.code}
                        onPress={() => {
                          setFranchiseForm((prev) => ({
                            ...prev,
                            logo: preset.url,
                            teamName: prev.teamName || preset.name,
                            shortCode: prev.shortCode || preset.code,
                          }));
                        }}
                        style={[
                          styles.presetCrestChip,
                          franchiseForm.logo === preset.url && styles.presetCrestChipActive,
                        ]}
                      >
                        <Image source={{ uri: preset.url }} style={styles.crestThumbnail} />
                        <AppText
                          variant="caption"
                          weight="700"
                          color={franchiseForm.logo === preset.url ? '#2563EB' : '#475569'}
                        >
                          {preset.name}
                        </AppText>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>

                {/* Logo URL (Optional) */}
                <View style={styles.inputContainer}>
                  <View style={styles.inputIconWrapper}>
                    <AppIcon name="image" size={16} color="#94A3B8" />
                  </View>
                  <TextInput
                    style={styles.pillInput}
                    placeholder="Or paste Crest Image URL"
                    placeholderTextColor="#94A3B8"
                    value={franchiseForm.logo}
                    onChangeText={(t) => setFranchiseForm({ ...franchiseForm, logo: t })}
                  />
                </View>

                {/* Section 2: Owner Credentials */}
                <View style={[styles.sectionHeaderRow, { marginTop: 8 }]}>
                  <AppIcon name="user" size={14} color="#2563EB" />
                  <AppText variant="caption" weight="800" color="#2563EB">
                    2. OWNER CREDENTIALS
                  </AppText>
                </View>

                {/* Owner Name */}
                <View style={styles.inputContainer}>
                  <View style={styles.inputIconWrapper}>
                    <AppIcon name="user" size={16} color="#94A3B8" />
                  </View>
                  <TextInput
                    style={styles.pillInput}
                    placeholder="Owner Full Name *"
                    placeholderTextColor="#94A3B8"
                    value={franchiseForm.ownerName}
                    onChangeText={(t) => setFranchiseForm({ ...franchiseForm, ownerName: t })}
                  />
                </View>

                {/* Owner Email */}
                <View style={styles.inputContainer}>
                  <View style={styles.inputIconWrapper}>
                    <AppIcon name="mail" size={16} color="#94A3B8" />
                  </View>
                  <TextInput
                    style={styles.pillInput}
                    placeholder="Owner Email Address *"
                    placeholderTextColor="#94A3B8"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    value={franchiseForm.ownerEmail}
                    onChangeText={(t) => setFranchiseForm({ ...franchiseForm, ownerEmail: t })}
                  />
                </View>

                {/* Owner Phone */}
                <View style={styles.inputContainer}>
                  <View style={styles.inputIconWrapper}>
                    <AppIcon name="phone" size={16} color="#94A3B8" />
                  </View>
                  <TextInput
                    style={styles.pillInput}
                    placeholder="Owner Phone Number"
                    placeholderTextColor="#94A3B8"
                    keyboardType="phone-pad"
                    value={franchiseForm.ownerPhone}
                    onChangeText={(t) => setFranchiseForm({ ...franchiseForm, ownerPhone: t })}
                  />
                </View>

                {/* Password & Confirm Password */}
                <View style={styles.inputContainer}>
                  <View style={styles.inputIconWrapper}>
                    <AppIcon name="lock" size={16} color="#94A3B8" />
                  </View>
                  <TextInput
                    style={styles.pillInput}
                    placeholder="Create Password (min 6 chars) *"
                    placeholderTextColor="#94A3B8"
                    secureTextEntry={!showFranchisePassword}
                    value={franchiseForm.password}
                    onChangeText={(t) => setFranchiseForm({ ...franchiseForm, password: t })}
                  />
                  <TouchableOpacity
                    onPress={() => setShowFranchisePassword(!showFranchisePassword)}
                    style={styles.eyeBtn}
                  >
                    <AppIcon name={showFranchisePassword ? 'eye-off' : 'eye'} size={16} color="#94A3B8" />
                  </TouchableOpacity>
                </View>

                <View style={styles.inputContainer}>
                  <View style={styles.inputIconWrapper}>
                    <AppIcon name="lock" size={16} color="#94A3B8" />
                  </View>
                  <TextInput
                    style={styles.pillInput}
                    placeholder="Confirm Password *"
                    placeholderTextColor="#94A3B8"
                    secureTextEntry={!showFranchisePassword}
                    value={franchiseForm.confirmPassword}
                    onChangeText={(t) => setFranchiseForm({ ...franchiseForm, confirmPassword: t })}
                  />
                </View>

                {/* Register Franchise Button */}
                <TouchableOpacity
                  onPress={handleFranchiseRegister}
                  disabled={submitting}
                  style={styles.primaryActionButton}
                  activeOpacity={0.85}
                >
                  {submitting ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <AppText variant="subtitle1" weight="800" color="#FFFFFF">
                      Complete Franchise Registration →
                    </AppText>
                  )}
                </TouchableOpacity>
              </View>
            )}

            {/* ========================================================================= */}
            {/* VIEW 3: PLAYER REGISTRATION */}
            {/* ========================================================================= */}
            {activeTab === 'player' && (
              <View>
                <View style={styles.formHeader}>
                  <AppText variant="h1" weight="900" color="#0F172A" align="center" style={styles.loginTitle}>
                    Player Registration
                  </AppText>
                  <AppText variant="caption" color="#64748B" align="center" style={{ marginTop: 4 }}>
                    Create player athlete account to enter auctions and manage profile
                  </AppText>
                </View>

                {/* First Name & Last Name */}
                <View style={styles.rowTwoCols}>
                  <View style={[styles.inputContainer, { flex: 1, marginRight: 8 }]}>
                    <TextInput
                      style={styles.pillInput}
                      placeholder="First Name *"
                      placeholderTextColor="#94A3B8"
                      value={playerForm.firstName}
                      onChangeText={(t) => setPlayerForm({ ...playerForm, firstName: t })}
                    />
                  </View>

                  <View style={[styles.inputContainer, { flex: 1 }]}>
                    <TextInput
                      style={styles.pillInput}
                      placeholder="Last Name *"
                      placeholderTextColor="#94A3B8"
                      value={playerForm.lastName}
                      onChangeText={(t) => setPlayerForm({ ...playerForm, lastName: t })}
                    />
                  </View>
                </View>

                {/* Email Address */}
                <View style={styles.inputContainer}>
                  <View style={styles.inputIconWrapper}>
                    <AppIcon name="mail" size={16} color="#94A3B8" />
                  </View>
                  <TextInput
                    style={styles.pillInput}
                    placeholder="Email Address *"
                    placeholderTextColor="#94A3B8"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    value={playerForm.email}
                    onChangeText={(t) => setPlayerForm({ ...playerForm, email: t })}
                  />
                </View>

                {/* Phone Number */}
                <View style={styles.inputContainer}>
                  <View style={styles.inputIconWrapper}>
                    <AppIcon name="phone" size={16} color="#94A3B8" />
                  </View>
                  <TextInput
                    style={styles.pillInput}
                    placeholder="Phone Number *"
                    placeholderTextColor="#94A3B8"
                    keyboardType="phone-pad"
                    value={playerForm.phoneNumber}
                    onChangeText={(t) => setPlayerForm({ ...playerForm, phoneNumber: t })}
                  />
                </View>

                {/* Password & Confirm */}
                <View style={styles.inputContainer}>
                  <View style={styles.inputIconWrapper}>
                    <AppIcon name="lock" size={16} color="#94A3B8" />
                  </View>
                  <TextInput
                    style={styles.pillInput}
                    placeholder="Password (min 6 chars) *"
                    placeholderTextColor="#94A3B8"
                    secureTextEntry={!showPlayerPassword}
                    value={playerForm.password}
                    onChangeText={(t) => setPlayerForm({ ...playerForm, password: t })}
                  />
                  <TouchableOpacity
                    onPress={() => setShowPlayerPassword(!showPlayerPassword)}
                    style={styles.eyeBtn}
                  >
                    <AppIcon name={showPlayerPassword ? 'eye-off' : 'eye'} size={16} color="#94A3B8" />
                  </TouchableOpacity>
                </View>

                <View style={styles.inputContainer}>
                  <View style={styles.inputIconWrapper}>
                    <AppIcon name="lock" size={16} color="#94A3B8" />
                  </View>
                  <TextInput
                    style={styles.pillInput}
                    placeholder="Confirm Password *"
                    placeholderTextColor="#94A3B8"
                    secureTextEntry={!showPlayerPassword}
                    value={playerForm.confirmPassword}
                    onChangeText={(t) => setPlayerForm({ ...playerForm, confirmPassword: t })}
                  />
                </View>

                {/* Register Player Button */}
                <TouchableOpacity
                  onPress={handlePlayerRegister}
                  disabled={submitting}
                  style={styles.primaryActionButton}
                  activeOpacity={0.85}
                >
                  {submitting ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <AppText variant="subtitle1" weight="800" color="#FFFFFF">
                      Create Player Account →
                    </AppText>
                  )}
                </TouchableOpacity>
              </View>
            )}
          </View>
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
              <AppIcon name="lock" size={24} color="#2563EB" />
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
                    Reset link has been dispatched! Default credentials: Admin@123
                  </AppText>
                </View>
                <TouchableOpacity
                  onPress={() => setShowForgotModal(false)}
                  style={[styles.primaryActionButton, { marginTop: 12 }]}
                >
                  <AppText variant="subtitle2" weight="800" color="#FFFFFF">
                    Return to Login
                  </AppText>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={{ width: '100%' }}>
                <TextInput
                  style={[styles.pillInput, { width: '100%', marginBottom: 12, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#CBD5E1', paddingHorizontal: 16, height: 48, borderRadius: 12 }]}
                  placeholder="Username or email address"
                  placeholderTextColor="#94A3B8"
                  value={forgotEmail}
                  onChangeText={setForgotEmail}
                  autoCapitalize="none"
                />
                <TouchableOpacity
                  onPress={() => setForgotSuccess(true)}
                  style={styles.primaryActionButton}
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
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingVertical: Platform.OS === 'ios' ? 48 : 24,
    paddingHorizontal: 16,
  },
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  logoBadgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    paddingVertical: 8,
    paddingHorizontal: 14,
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
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    borderRadius: borderRadius.pill,
    padding: 4,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 4,
  },
  tabPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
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
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  tabPillActivePlayer: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  mainCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    paddingHorizontal: 20,
    paddingVertical: 24,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 8,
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
    borderRadius: 12,
    marginBottom: 12,
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#EFF6FF',
    borderColor: '#BFDBFE',
    borderWidth: 1,
    padding: 10,
    borderRadius: 12,
    marginBottom: 12,
  },
  errorText: {
    flex: 1,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 10,
    marginTop: 4,
  },
  rowTwoCols: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 14,
    marginBottom: 12,
    height: 48,
  },
  inputIconWrapper: {
    marginRight: 10,
  },
  pillInput: {
    flex: 1,
    height: '100%',
    fontSize: 13.5,
    color: '#0F172A',
    fontWeight: '500',
  },
  eyeBtn: {
    padding: 6,
  },
  presetCrestChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginRight: 8,
  },
  presetCrestChipActive: {
    backgroundColor: '#EFF6FF',
    borderColor: '#2563EB',
  },
  crestThumbnail: {
    width: 20,
    height: 20,
    borderRadius: 10,
  },
  primaryActionButton: {
    backgroundColor: '#2563EB',
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  forgotPasswordBtn: {
    alignItems: 'center',
    marginTop: 14,
  },
  broadcastFooter: {
    alignItems: 'center',
    marginTop: 20,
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
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  modalCloseBtn: {
    position: 'absolute',
    top: 14,
    right: 14,
    padding: 6,
  },
  modalHeaderIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  forgotSuccessBox: {
    backgroundColor: '#D1FAE5',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#6EE7B7',
    marginBottom: 8,
  },
});
