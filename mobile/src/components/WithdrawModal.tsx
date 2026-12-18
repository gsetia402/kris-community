import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography, spacing, borderRadius } from '../theme';

const QUICK_REASONS = [
  'Schedule conflict',
  'Not feeling well',
  'Travel plans',
  'Personal emergency',
  'Other',
];

interface Props {
  visible: boolean;
  title?: string;
  eventTitle: string;
  loading?: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}

export function WithdrawModal({
  visible,
  title = 'Withdraw Entry',
  eventTitle,
  loading = false,
  onClose,
  onConfirm,
}: Props) {
  const [selectedChip, setSelectedChip] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (visible) {
      setSelectedChip(null);
      setReason('');
      setError('');
    }
  }, [visible]);

  function handleChipPress(chip: string) {
    setSelectedChip(chip);
    setError('');
    if (chip !== 'Other') {
      setReason(chip);
    } else if (QUICK_REASONS.includes(reason)) {
      setReason('');
    }
  }

  function handleConfirm() {
    const trimmed = reason.trim();
    if (!trimmed) {
      setError('Please share a brief reason for leaving this event.');
      return;
    }
    setError('');
    onConfirm(trimmed);
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.sheet}>
          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            <View style={styles.headerRow}>
              <View style={styles.iconCircle}>
                <Ionicons name="exit-outline" size={24} color="#DC2626" />
              </View>
              <TouchableOpacity onPress={onClose} style={styles.closeBtn} disabled={loading}>
                <Ionicons name="close" size={20} color={colors.textLight} />
              </TouchableOpacity>
            </View>

            <Text style={styles.title}>{title}</Text>
            <Text style={styles.subtitle}>
              We're sorry to see you go from{' '}
              <Text style={styles.eventName}>{eventTitle}</Text>. Let the host know why you're
              leaving so they can open your spot for others.
            </Text>

            <Text style={styles.label}>Quick reasons</Text>
            <View style={styles.chipsWrap}>
              {QUICK_REASONS.map((chip) => {
                const active = selectedChip === chip;
                return (
                  <TouchableOpacity
                    key={chip}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => handleChipPress(chip)}
                    activeOpacity={0.8}
                    disabled={loading}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {chip}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.labelRow}>
              <Text style={styles.label}>Reason for leaving *</Text>
              <Text style={styles.counter}>{reason.length}/300</Text>
            </View>
            <TextInput
              style={[styles.input, error ? styles.inputError : null]}
              placeholder="Write a short note to the event host..."
              placeholderTextColor={colors.textLight}
              value={reason}
              onChangeText={(text) => {
                setReason(text.slice(0, 300));
                if (error) setError('');
              }}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              editable={!loading}
            />
            {error ? <Text style={styles.errorText}>{error}</Text> : null}

            <View style={styles.actions}>
              <TouchableOpacity
                style={styles.keepBtn}
                onPress={onClose}
                disabled={loading}
                activeOpacity={0.85}
              >
                <Text style={styles.keepBtnText}>Keep My Spot</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.confirmBtn, loading && styles.confirmBtnDisabled]}
                onPress={handleConfirm}
                disabled={loading}
                activeOpacity={0.85}
              >
                {loading ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.confirmBtnText}>Confirm Withdraw</Text>
                )}
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    paddingHorizontal: spacing.page,
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 22,
    maxHeight: '88%',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.2,
    shadowRadius: 24,
    elevation: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    ...typography.h3,
    fontSize: 20,
    color: colors.text,
  },
  subtitle: {
    fontSize: 13.5,
    color: colors.textLight,
    lineHeight: 20,
    marginTop: 6,
    marginBottom: 16,
  },
  eventName: {
    fontWeight: '700',
    color: colors.text,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    marginBottom: 8,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 8,
  },
  counter: {
    fontSize: 11,
    color: colors.textLight,
    marginBottom: 8,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: '#F8FAFC',
  },
  chipActive: {
    borderColor: '#DC2626',
    backgroundColor: '#FEF2F2',
  },
  chipText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#475569',
  },
  chipTextActive: {
    color: '#DC2626',
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    padding: 12,
    minHeight: 96,
    fontSize: 14,
    color: colors.text,
    backgroundColor: '#F8FAFC',
  },
  inputError: {
    borderColor: '#DC2626',
  },
  errorText: {
    fontSize: 12,
    color: '#DC2626',
    marginTop: 6,
    fontWeight: '500',
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 20,
  },
  keepBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  keepBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  confirmBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 14,
    backgroundColor: '#DC2626',
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmBtnDisabled: {
    opacity: 0.7,
  },
  confirmBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
