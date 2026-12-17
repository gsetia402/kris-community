import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography, spacing, borderRadius, shadows } from '../theme';

interface CreateOptionsScreenProps {
  onClose: () => void;
  onCreateCommunity: () => void;
  onCreateEvent: () => void;
  onCreateTournament: () => void;
}

export function CreateOptionsScreen({
  onClose,
  onCreateCommunity,
  onCreateEvent,
  onCreateTournament,
}: CreateOptionsScreenProps) {
  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.backdrop} onPress={onClose} activeOpacity={1} />
      <View style={styles.sheet}>
        <View style={styles.handle} />
        <Text style={styles.title}>What do you want to create?</Text>

        <TouchableOpacity style={styles.option} onPress={onCreateCommunity} activeOpacity={0.8}>
          <View style={[styles.iconCircle, { backgroundColor: colors.primaryLight }]}>
            <Text style={styles.iconEmoji}>👥</Text>
          </View>
          <View style={styles.optionText}>
            <Text style={styles.optionTitle}>Community</Text>
            <Text style={styles.optionSub}>Bring people together around a shared interest.</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
        </TouchableOpacity>

        <TouchableOpacity style={styles.option} onPress={onCreateEvent} activeOpacity={0.8}>
          <View style={[styles.iconCircle, { backgroundColor: colors.secondaryLight }]}>
            <Text style={styles.iconEmoji}>📅</Text>
          </View>
          <View style={styles.optionText}>
            <Text style={styles.optionTitle}>Event</Text>
            <Text style={styles.optionSub}>Create an event for your community or the community.</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
        </TouchableOpacity>

        <TouchableOpacity style={styles.option} onPress={onCreateTournament} activeOpacity={0.8}>
          <View style={[styles.iconCircle, { backgroundColor: '#FEF3C7' }]}>
            <Text style={styles.iconEmoji}>🏆</Text>
          </View>
          <View style={styles.optionText}>
            <Text style={styles.optionTitle}>Tournament</Text>
            <Text style={styles.optionSub}>Run a knockout or round-robin sports tournament with brackets & scores.</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
        </TouchableOpacity>

        <TouchableOpacity style={styles.option} onPress={onCreateCommunity} activeOpacity={0.8}>
          <View style={[styles.iconCircle, { backgroundColor: '#FEE2E2' }]}>
            <Text style={styles.iconEmoji}>❤️</Text>
          </View>
          <View style={styles.optionText}>
            <Text style={styles.optionTitle}>Cause</Text>
            <Text style={styles.optionSub}>Organize a social cause or volunteer activity.</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
        </TouchableOpacity>

        <TouchableOpacity style={styles.cancel} onPress={onClose} activeOpacity={0.8}>
          <Text style={styles.cancelText}>Cancel</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  sheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: borderRadius.xxl,
    borderTopRightRadius: borderRadius.xxl,
    padding: spacing.page,
    paddingBottom: spacing.xxxl,
    ...shadows.large,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    alignSelf: 'center',
    marginBottom: spacing.md,
  },
  title: {
    ...typography.h3,
    color: colors.text,
    marginBottom: spacing.md,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  iconEmoji: {
    fontSize: 24,
  },
  optionText: {
    flex: 1,
  },
  optionTitle: {
    ...typography.body,
    color: colors.text,
    fontWeight: '700',
    marginBottom: 2,
  },
  optionSub: {
    ...typography.caption,
    color: colors.textLight,
  },
  cancel: {
    padding: spacing.md,
    alignItems: 'center',
    borderRadius: borderRadius.lg,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cancelText: {
    ...typography.body,
    color: colors.text,
    fontWeight: '700',
  },
});
