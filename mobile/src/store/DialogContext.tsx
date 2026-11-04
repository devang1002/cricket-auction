import React, { createContext, useContext, useState, useCallback, useMemo, useRef } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Animated,
  Dimensions,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '../components/ui/AppText';
import { AppIcon, IconName } from '../components/ui/AppIcon';
import { shadows } from '../theme/shadows';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface ToastOptions {
  title?: string;
  message: string;
  type?: ToastType;
  duration?: number;
}

export interface ConfirmDialogOptions {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  type?: 'destructive' | 'primary' | 'warning';
  icon?: IconName;
  onConfirm: () => void | Promise<void>;
  onCancel?: () => void;
}

interface DialogContextType {
  showToast: (messageOrOptions: string | ToastOptions, type?: ToastType) => void;
  showSuccess: (message: string, title?: string) => void;
  showError: (message: string, title?: string) => void;
  showInfo: (message: string, title?: string) => void;
  showWarning: (message: string, title?: string) => void;
  alert: (title: string, message?: string, onOk?: () => void) => void;
  confirm: (options: ConfirmDialogOptions) => void;
  closeConfirm: () => void;
}

const DialogContext = createContext<DialogContextType | undefined>(undefined);

const THEME = {
  bg: '#FFFFFF',
  textPrimary: '#0F172A',
  textSecondary: '#64748B',
  border: '#E2E8F0',
  navy: '#0F172A',
  primary: '#2563EB',
  primaryDark: '#1D4ED8',
  primaryLight: '#EFF6FF',
  danger: '#EF4444',
  dangerDark: '#DC2626',
  dangerLight: '#FEF2F2',
  dangerBorder: '#FECACA',
  success: '#10B981',
  successDark: '#059669',
  successLight: '#ECFDF5',
  successBorder: '#A7F3D0',
  warning: '#F59E0B',
  warningDark: '#D97706',
  warningLight: '#FFFBEB',
  warningBorder: '#FDE68A',
  info: '#3B82F6',
  infoLight: '#EFF6FF',
  infoBorder: '#BFDBFE',
};

export const DialogProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const insets = useSafeAreaInsets();

  // Toast State
  const [toast, setToast] = useState<{
    id: number;
    title?: string;
    message: string;
    type: ToastType;
  } | null>(null);

  const toastAnim = useRef(new Animated.Value(-100)).current;
  const toastTimeoutRef = useRef<any>(null);

  // Confirm Modal State
  const [confirmState, setConfirmState] = useState<ConfirmDialogOptions | null>(null);
  const [confirmVisible, setConfirmVisible] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);

  const showToast = useCallback(
    (messageOrOptions: string | ToastOptions, explicitType: ToastType = 'info') => {
      let opts: ToastOptions;
      if (typeof messageOrOptions === 'string') {
        opts = { message: messageOrOptions, type: explicitType };
      } else {
        opts = messageOrOptions;
      }

      if (toastTimeoutRef.current) {
        clearTimeout(toastTimeoutRef.current);
      }

      const id = Date.now();
      setToast({
        id,
        title: opts.title,
        message: opts.message,
        type: opts.type || 'info',
      });

      Animated.spring(toastAnim, {
        toValue: 0,
        friction: 8,
        tension: 40,
        useNativeDriver: true,
      }).start();

      toastTimeoutRef.current = setTimeout(() => {
        Animated.timing(toastAnim, {
          toValue: -120,
          duration: 250,
          useNativeDriver: true,
        }).start(() => {
          setToast((curr) => (curr?.id === id ? null : curr));
        });
      }, opts.duration || 3200);
    },
    [toastAnim]
  );

  const showSuccess = useCallback(
    (message: string, title?: string) => {
      showToast({ message, title: title || 'Success', type: 'success' });
    },
    [showToast]
  );

  const showError = useCallback(
    (message: string, title?: string) => {
      showToast({ message, title: title || 'Error', type: 'error' });
    },
    [showToast]
  );

  const showInfo = useCallback(
    (message: string, title?: string) => {
      showToast({ message, title, type: 'info' });
    },
    [showToast]
  );

  const showWarning = useCallback(
    (message: string, title?: string) => {
      showToast({ message, title: title || 'Warning', type: 'warning' });
    },
    [showToast]
  );


  const confirm = useCallback((options: ConfirmDialogOptions) => {
    setConfirmState(options);
    setConfirmVisible(true);
    setIsConfirming(false);
  }, []);

  const alert = useCallback(
    (title: string, message?: string, onOk?: () => void) => {
      confirm({
        title,
        message: message || '',
        confirmText: 'OK',
        cancelText: '',
        type: 'primary',
        icon: 'info',
        onConfirm: () => {
          if (onOk) onOk();
        },
      });
    },
    [confirm]
  );


  const closeConfirm = useCallback(() => {
    if (confirmState?.onCancel) {
      confirmState.onCancel();
    }
    setConfirmVisible(false);
    setConfirmState(null);
    setIsConfirming(false);
  }, [confirmState]);

  const handleConfirmPress = async () => {
    if (!confirmState) return;
    setIsConfirming(true);
    try {
      await confirmState.onConfirm();
    } catch (err) {
      console.warn('Confirm execution error:', err);
    } finally {
      setIsConfirming(false);
      setConfirmVisible(false);
      setConfirmState(null);
    }
  };

  const getToastColors = (type: ToastType) => {
    switch (type) {
      case 'success':
        return {
          bg: THEME.successLight,
          border: THEME.successBorder,
          iconColor: THEME.successDark,
          iconName: 'check-circle' as IconName,
        };
      case 'error':
        return {
          bg: THEME.dangerLight,
          border: THEME.dangerBorder,
          iconColor: THEME.dangerDark,
          iconName: 'alert-triangle' as IconName,
        };
      case 'warning':
        return {
          bg: THEME.warningLight,
          border: THEME.warningBorder,
          iconColor: THEME.warningDark,
          iconName: 'alert-triangle' as IconName,
        };
      case 'info':
      default:
        return {
          bg: THEME.infoLight,
          border: THEME.infoBorder,
          iconColor: THEME.info,
          iconName: 'info' as IconName,
        };
    }
  };

  const contextValue = useMemo(
    () => ({
      showToast,
      showSuccess,
      showError,
      showInfo,
      showWarning,
      alert,
      confirm,
      closeConfirm,
    }),
    [showToast, showSuccess, showError, showInfo, showWarning, alert, confirm, closeConfirm]
  );

  return (
    <DialogContext.Provider value={contextValue}>
      {children}

      {/* ============================================================== */}
      {/* 1. TOP BRANDED TOAST NOTIFICATION                              */}
      {/* ============================================================== */}
      {toast && (
        <Animated.View
          style={[
            styles.toastContainer,
            {
              top: Math.max(insets.top, 14) + 6,
              transform: [{ translateY: toastAnim }],
            },
          ]}
          pointerEvents="box-none"
        >
          {(() => {
            const colors = getToastColors(toast.type);
            return (
              <View
                style={[
                  styles.toastCard,
                  { backgroundColor: colors.bg, borderColor: colors.border },
                ]}
              >
                <View
                  style={[
                    styles.toastIconBox,
                    { backgroundColor: '#FFFFFF', borderColor: colors.border },
                  ]}
                >
                  <AppIcon name={colors.iconName} size={18} color={colors.iconColor} />
                </View>

                <View style={styles.toastTextCol}>
                  {toast.title && (
                    <AppText
                      variant="body2"
                      weight="900"
                      color={THEME.textPrimary}
                      numberOfLines={1}
                    >
                      {toast.title}
                    </AppText>
                  )}
                  <AppText
                    variant="caption"
                    weight="700"
                    color={THEME.textPrimary}
                    numberOfLines={2}
                  >
                    {toast.message}
                  </AppText>
                </View>

                <TouchableOpacity
                  onPress={() => {
                    Animated.timing(toastAnim, {
                      toValue: -120,
                      duration: 200,
                      useNativeDriver: true,
                    }).start(() => setToast(null));
                  }}
                  style={styles.toastCloseBtn}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <AppIcon name="x" size={14} color={THEME.textSecondary} />
                </TouchableOpacity>
              </View>
            );
          })()}
        </Animated.View>
      )}

      {/* ============================================================== */}
      {/* 2. CUSTOM THEMED CONFIRMATION MODAL (Sign Out, Delete, Yes/No)  */}
      {/* ============================================================== */}
      <Modal
        visible={confirmVisible}
        transparent
        animationType="fade"
        onRequestClose={closeConfirm}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.dialogCard}>
            {/* Top Accent Icon Badge */}
            {confirmState && (
              <>
                <View
                  style={[
                    styles.dialogIconCircle,
                    confirmState.type === 'destructive'
                      ? { backgroundColor: THEME.dangerLight, borderColor: THEME.dangerBorder }
                      : { backgroundColor: THEME.infoLight, borderColor: THEME.infoBorder },
                  ]}
                >
                  <AppIcon
                    name={
                      confirmState.icon ||
                      (confirmState.type === 'destructive' ? 'trash-2' : 'info')
                    }
                    size={26}
                    color={
                      confirmState.type === 'destructive' ? THEME.dangerDark : THEME.primaryDark
                    }
                  />
                </View>

                {/* Title */}
                <AppText
                  variant="h3"
                  weight="900"
                  color={THEME.textPrimary}
                  align="center"
                  style={styles.dialogTitle}
                >
                  {confirmState.title}
                </AppText>

                {/* Subtitle / Message */}
                <AppText
                  variant="body2"
                  weight="600"
                  color={THEME.textSecondary}
                  align="center"
                  style={styles.dialogMessage}
                >
                  {confirmState.message}
                </AppText>

                {/* Actions Row */}
                <View style={styles.dialogActionsRow}>
                  {/* Cancel (No) Button (Hidden for simple alerts) */}
                  {confirmState.cancelText !== '' && (
                    <TouchableOpacity
                      onPress={closeConfirm}
                      disabled={isConfirming}
                      style={styles.dialogCancelBtn}
                      activeOpacity={0.75}
                    >
                      <AppText variant="body2" weight="800" color={THEME.textSecondary}>
                        {confirmState.cancelText || 'Cancel'}
                      </AppText>
                    </TouchableOpacity>
                  )}

                  {/* Confirm (Yes / Delete / Sign Out) Button */}
                  <TouchableOpacity
                    onPress={handleConfirmPress}
                    disabled={isConfirming}
                    style={[
                      styles.dialogConfirmBtn,
                      confirmState.type === 'destructive'
                        ? { backgroundColor: THEME.dangerDark }
                        : { backgroundColor: THEME.primaryDark },
                    ]}
                    activeOpacity={0.85}
                  >
                    <AppText variant="body2" weight="900" color="#FFFFFF">
                      {isConfirming ? 'Please wait...' : confirmState.confirmText || 'Confirm'}
                    </AppText>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>
    </DialogContext.Provider>
  );
};

export const useDialog = (): DialogContextType => {
  const context = useContext(DialogContext);
  if (!context) {
    throw new Error('useDialog must be used within a DialogProvider');
  }
  return context;
};

const styles = StyleSheet.create({
  // Toast
  toastContainer: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 99999,
    alignItems: 'center',
    elevation: 10,
  },
  toastCard: {
    width: '100%',
    maxWidth: 480,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: 1.5,
    ...shadows.lg,
  },
  toastIconBox: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  toastTextCol: {
    flex: 1,
    gap: 2,
  },
  toastCloseBtn: {
    padding: 6,
    marginLeft: 6,
  },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  dialogCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    ...shadows.xl,
  },
  dialogIconCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  dialogTitle: {
    fontSize: 18,
    lineHeight: 24,
    marginBottom: 8,
  },
  dialogMessage: {
    fontSize: 13.5,
    lineHeight: 20,
    marginBottom: 24,
    paddingHorizontal: 8,
  },
  dialogActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    width: '100%',
  },
  dialogCancelBtn: {
    flex: 1,
    height: 46,
    borderRadius: 14,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  dialogConfirmBtn: {
    flex: 1,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.sm,
  },
});
