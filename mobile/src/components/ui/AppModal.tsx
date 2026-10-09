import React from 'react';
import {
  Modal,
  View,
  TouchableOpacity,
  StyleSheet,
  TouchableWithoutFeedback,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from './AppText';
import { AppIcon } from './AppIcon';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';
import { shadows } from '../../theme/shadows';

export interface AppModalProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  type?: 'bottomSheet' | 'center';
  scrollable?: boolean;
}

export const AppModal: React.FC<AppModalProps> = ({
  visible,
  onClose,
  title,
  subtitle,
  children,
  footer,
  type = 'bottomSheet',
  scrollable = false,
}) => {
  const insets = useSafeAreaInsets();
  const isBottomSheet = type === 'bottomSheet';

  return (
    <Modal
      visible={visible}
      transparent
      animationType={isBottomSheet ? 'slide' : 'fade'}
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={[styles.backdrop, isBottomSheet ? styles.bottomBackdrop : styles.centerBackdrop]}>
          <TouchableWithoutFeedback>
            <KeyboardAvoidingView
              behavior={Platform.OS === 'ios' ? 'padding' : undefined}
              style={[
                styles.modalContainer,
                isBottomSheet
                  ? [styles.bottomSheet, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]
                  : styles.centerDialog,
              ]}
            >
              {isBottomSheet && <View style={styles.grabHandle} />}

              {(title || Boolean(onClose)) && (
                <View style={styles.header}>
                  <View style={styles.titleContainer}>
                    {title && (
                      <AppText variant="h3" color={colors.textPrimary} weight="700">
                        {title}
                      </AppText>
                    )}
                    {subtitle && (
                      <AppText variant="caption" color={colors.textSecondary}>
                        {subtitle}
                      </AppText>
                    )}
                  </View>
                  <TouchableOpacity
                    onPress={onClose}
                    hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                    style={styles.closeButton}
                  >
                    <AppIcon name="x" size={20} color={colors.textSecondary} />
                  </TouchableOpacity>
                </View>
              )}

              {scrollable ? (
                <ScrollView
                  style={styles.scrollArea}
                  contentContainerStyle={styles.scrollContent}
                  showsVerticalScrollIndicator={false}
                >
                  {children}
                </ScrollView>
              ) : (
                <View style={styles.body}>{children}</View>
              )}

              {footer && <View style={styles.footer}>{footer}</View>}
            </KeyboardAvoidingView>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: colors.backdrop,
  },
  bottomBackdrop: {
    justifyContent: 'flex-end',
  },
  centerBackdrop: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  modalContainer: {
    backgroundColor: colors.surface,
    ...shadows.xl,
  },
  bottomSheet: {
    borderTopLeftRadius: borderRadius.xxl,
    borderTopRightRadius: borderRadius.xxl,
    paddingTop: spacing.md,
    paddingHorizontal: spacing.xl,
    maxHeight: '85%',
  },
  centerDialog: {
    borderRadius: borderRadius.lg,
    padding: spacing.xl,
    width: '100%',
    maxWidth: 400,
  },
  grabHandle: {
    width: 40,
    height: 4,
    borderRadius: borderRadius.pill,
    backgroundColor: colors.borderDark,
    alignSelf: 'center',
    marginBottom: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  titleContainer: {
    flex: 1,
  },
  closeButton: {
    padding: spacing.xs,
    marginLeft: spacing.sm,
  },
  body: {
    marginVertical: spacing.xs,
  },
  scrollArea: {
    maxHeight: 400,
  },
  scrollContent: {
    paddingVertical: spacing.xs,
  },
  footer: {
    marginTop: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
});
