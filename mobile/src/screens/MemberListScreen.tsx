import React from 'react';
import { Alert, Linking, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar } from '../components/Avatar';
import { colors, borderRadius, shadows, spacing, typography } from '../theme';

interface Props {
  title: string;
  members: any[];
  onBack: () => void;
  canRemove?: boolean;
  onRemove?: (userId: string) => void;
  canToggleCoHost?: boolean;
  currentUserId?: string;
  onToggleCoHost?: (userId: string, nextIsCoHost: boolean) => void;
}

export function MemberListScreen({
  title,
  members,
  onBack,
  canRemove,
  onRemove,
  canToggleCoHost,
  currentUserId,
  onToggleCoHost,
}: Props) {
  const insets = useSafeAreaInsets();

  function callMember(phone?: string) {
    if (!phone) {
      Alert.alert('Phone unavailable', 'This member has not added a phone number.');
      return;
    }
    Linking.openURL(`tel:${phone}`).catch(() => Alert.alert('Unable to call', 'Calling is not available on this device.'));
  }

  const roleRank = (entry: any) => {
    const r = (entry.role || '').toUpperCase();
    if (r === 'OWNER') return 0;
    if (r === 'ADMIN' || r === 'ORGANIZER') return 1;
    if (entry.isCoHost) return 1;
    return 2;
  };
  const sortedMembers = [...members].sort((a: any, b: any) => roleRank(a) - roleRank(b));

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <TouchableOpacity onPress={onBack} style={styles.backButton}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.title}>{title}</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
        {sortedMembers.length === 0 ? (
          <Text style={styles.empty}>No members yet.</Text>
        ) : sortedMembers.map((entry: any) => {
          const member = entry.user || entry;
          const membershipRole = entry.role;
          const isCoHost = Boolean(entry.isCoHost);
          const isSelf = Boolean(currentUserId && member.id === currentUserId);
          return (
            <View key={entry.id || member.id} style={styles.card}>
              <Avatar url={member.avatarUrl} name={member.name} size={52} />
              <View style={styles.info}>
                <View style={styles.nameRow}>
                  <Text style={styles.name} numberOfLines={1}>{member.name}</Text>
                  {membershipRole ? <Text style={styles.role}>{membershipRole}</Text> : null}
                  {isCoHost ? <Text style={styles.coHostBadge}>CO-HOST</Text> : null}
                </View>
                {member.handle ? <Text style={styles.handle}>@{member.handle}</Text> : null}
                <Text style={styles.meta}>{[member.gender, member.city].filter(Boolean).join(' • ') || 'Community member'}</Text>
                {member.bio ? <Text style={styles.bio} numberOfLines={2}>{member.bio}</Text> : null}
                {member.phone ? <Text style={styles.phone}>{member.phone}</Text> : null}
                {canToggleCoHost && onToggleCoHost && member.id && !isSelf ? (
                  <TouchableOpacity
                    onPress={() => onToggleCoHost(member.id, !isCoHost)}
                    style={[styles.coHostToggle, isCoHost && styles.coHostToggleActive]}
                    activeOpacity={0.8}
                  >
                    <Ionicons
                      name={isCoHost ? 'shield-checkmark' : 'shield-outline'}
                      size={14}
                      color={isCoHost ? '#FFFFFF' : colors.primary}
                    />
                    <Text style={[styles.coHostToggleText, isCoHost && styles.coHostToggleTextActive]}>
                      {isCoHost ? 'Remove Co-Host' : 'Make Co-Host'}
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>
              <View style={styles.actions}>
                <TouchableOpacity onPress={() => callMember(member.phone)} style={styles.callButton}>
                  <Ionicons name="call-outline" size={18} color={colors.primary} />
                </TouchableOpacity>
                {canRemove && onRemove && member.id ? (
                  <TouchableOpacity
                    onPress={() => onRemove(member.id)}
                    style={styles.removeButton}
                  >
                    <Ionicons name="person-remove-outline" size={18} color={colors.error} />
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.page,
    paddingBottom: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backButton: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  title: { ...typography.h3, flex: 1, textAlign: 'center', color: colors.text },
  headerSpacer: { width: 36 },
  list: { padding: spacing.page, paddingBottom: 40 },
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: spacing.md,
    marginBottom: spacing.sm,
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    ...shadows.card,
  },
  info: { flex: 1, marginLeft: spacing.md, marginRight: spacing.sm },
  nameRow: { flexDirection: 'row', alignItems: 'center' },
  name: { ...typography.h4, flexShrink: 1, color: colors.text },
  role: {
    marginLeft: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primaryLight,
    color: colors.primary,
    fontSize: 10,
    fontWeight: '700',
  },
  handle: { ...typography.caption, color: colors.primary, marginTop: 2 },
  meta: { ...typography.caption, color: colors.textLight, marginTop: 4 },
  bio: { ...typography.caption, color: colors.textLight, marginTop: 4, lineHeight: 16 },
  phone: { ...typography.caption, color: colors.text, marginTop: 4 },
  actions: { alignItems: 'center', gap: spacing.sm },
  callButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primaryLight,
  },
  removeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF0F0',
  },
  coHostBadge: {
    marginLeft: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.full,
    backgroundColor: '#EEF2FF',
    color: colors.primary,
    fontSize: 10,
    fontWeight: '700',
  },
  coHostToggle: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  coHostToggleActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  coHostToggleText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  coHostToggleTextActive: {
    color: '#FFFFFF',
  },
  empty: { ...typography.body, color: colors.textLight, textAlign: 'center', paddingTop: 40 },
});
