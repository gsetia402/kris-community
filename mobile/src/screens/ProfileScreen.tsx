import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, TextInput, Image } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../api/auth';
import { communitiesApi } from '../api/communities';
import { eventsApi } from '../api/events';
import { categoriesApi, Category } from '../api/categories';
import { Button } from '../components/Button';
import { Avatar } from '../components/Avatar';
import { pickImage, toDataUri } from '../lib/images';
import { AGE_GROUPS, GENDER_OPTIONS } from './CompleteProfileScreen';
import { colors, typography, spacing, borderRadius, shadows } from '../theme';

interface ProfileScreenProps {
  onLogout: () => void;
  onCreate: () => void;
  onMyCommunities?: () => void;
  onMyEvents?: () => void;
  onSaved?: () => void;
  onSettings?: () => void;
  onHelp?: () => void;
}

export function ProfileScreen({
  onLogout,
  onCreate,
  onMyCommunities,
  onMyEvents,
  onSaved,
  onSettings,
  onHelp,
}: ProfileScreenProps) {
  const insets = useSafeAreaInsets();
  const { user, logout, refresh } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [ageGroup, setAgeGroup] = useState(user?.ageGroup || '');
  const [gender, setGender] = useState(user?.gender || '');
  const [city, setCity] = useState(user?.city || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [stats, setStats] = useState({ communities: 0, events: 0, connections: 0 });
  const [loadingStats, setLoadingStats] = useState(true);
  const [interestPickerOpen, setInterestPickerOpen] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [draftInterests, setDraftInterests] = useState<string[]>([]);

  useEffect(() => {
    setName(user?.name || '');
    setPhone(user?.phone || '');
    setAgeGroup(user?.ageGroup || '');
    setGender(user?.gender || '');
    setCity(user?.city || '');
    setBio(user?.bio || '');
    loadStats();
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      loadStats();
    }, [])
  );

  async function loadStats() {
    try {
      const { data } = await authApi.getMe();
      if (data?.user?.stats) {
        setStats({
          communities: data.user.stats.communities ?? 0,
          events: data.user.stats.events ?? 0,
          connections: data.user.stats.connections ?? 0,
        });
        return;
      }
      const [myCommRes, cRes, eRes] = await Promise.all([
        authApi.myCommunities().catch(() => ({ data: { communities: [] } })),
        communitiesApi.list({ limit: '100' }).catch(() => ({ data: { communities: [] } })),
        eventsApi.list({ limit: '100' }).catch(() => ({ data: { events: [] } })),
      ]);
      const ownedOrJoined = myCommRes.data?.communities || [];
      const allCommunities = cRes.data?.communities || [];
      const allEvents = eRes.data?.events || [];
      const myCommMap = new Map<string, any>();
      for (const c of ownedOrJoined) myCommMap.set(c.id, c);
      for (const c of allCommunities) {
        if (c.isMember || !!c.membership || (user?.id && c.ownerId === user.id)) {
          myCommMap.set(c.id, c);
        }
      }
      const myCommunities = Array.from(myCommMap.values());
      const myCommunityIds = new Set(myCommunities.map((c: any) => c.id));
      const myEvents = allEvents.filter(
        (e: any) => e.isRegistered || (user?.id && e.createdById === user.id) || myCommunityIds.has(e.community?.id)
      );
      const countObj = data?.user?._count || {};
      const communitiesCount = Math.max(
        myCommunities.length,
        countObj.memberships || 0,
        countObj.ownedCommunities || 0
      );
      const eventsCount = Math.max(myEvents.length, countObj.eventRegistrations || 0);
      const connections = myCommunities.reduce(
        (sum: number, c: any) => sum + Math.max((c._count?.memberships || 0) - 1, 0),
        0
      );
      setStats({
        communities: communitiesCount,
        events: eventsCount,
        connections,
      });
    } catch {
      // keep existing stats on transient error
    } finally {
      setLoadingStats(false);
    }
  }

  async function handleUpdatePhoto() {
    const picked = await pickImage({ allowsEditing: true, aspect: [1, 1], quality: 0.6 });
    if (!picked) return;
    setUploadingPhoto(true);
    try {
      await authApi.updateMe({ avatarUrl: toDataUri(picked) });
      await refresh();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.error || 'Could not update profile photo');
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function save() {
    setSaving(true);
    try {
      await authApi.updateMe({
        name: name.trim() || user?.name,
        phone: phone.trim() || undefined,
        ageGroup: ageGroup || undefined,
        gender: gender || undefined,
        city,
        bio,
      });
      await refresh();
      setEditing(false);
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.error || 'Could not save');
    } finally {
      setSaving(false);
    }
  }

  async function handleLogout() {
    await logout();
    onLogout();
  }

  async function openInterestPicker() {
    if (!categories.length) {
      const response = await categoriesApi.list();
      setCategories(response.data.categories || []);
    }
    setDraftInterests((user?.interests || []).map((interest: any) => interest.tag?.name).filter(Boolean));
    setInterestPickerOpen(true);
  }

  function toggleInterest(category: Category) {
    setDraftInterests((current) => current.includes(category.name)
      ? current.filter((name) => name !== category.name)
      : [...current, category.name]);
  }

  async function saveInterests() {
    try {
      await authApi.updateMe({ interests: draftInterests });
      await refresh();
      setInterestPickerOpen(false);
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.error || 'Could not update interests');
    }
  }

  const interestNames = (user?.interests || []).map((interest: any) => ({
    name: interest.tag?.name,
    icon: interest.tag?.icon,
  })).filter((interest: any) => interest.name);

  const menuItems = [
    { icon: 'people-outline' as const, label: 'My Communities', color: colors.primary, onPress: onMyCommunities },
    { icon: 'calendar-outline' as const, label: 'My Events', color: colors.secondary, onPress: onMyEvents },
    { icon: 'bookmark-outline' as const, label: 'Saved', color: colors.warning, onPress: onSaved },
    { icon: 'add-circle-outline' as const, label: 'Create Community', color: colors.success, onPress: onCreate },
    { icon: 'create-outline' as const, label: 'Create Event', color: colors.secondary, onPress: onCreate },
    { icon: 'settings-outline' as const, label: 'Settings', color: colors.textLight, onPress: onSettings },
    { icon: 'help-circle-outline' as const, label: 'Help & Support', color: colors.textLight, onPress: onHelp },
  ];

  return (
    <ScrollView style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + 16 }]}>
        <View style={styles.headerTop}>
          <Text style={styles.heading}>Profile</Text>
          <TouchableOpacity onPress={() => setEditing((v) => !v)}>
            <Text style={styles.editLink}>{editing ? 'Cancel' : 'Edit Profile'}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.hero}>
          <TouchableOpacity
            style={styles.avatarButton}
            onPress={handleUpdatePhoto}
            disabled={uploadingPhoto}
            activeOpacity={0.8}
          >
            <Avatar url={user?.avatarUrl} name={user?.name || '?'} size={80} style={styles.avatar} />
            <View style={styles.avatarCameraBadge}>
              <Ionicons name="camera" size={14} color={colors.surface} />
            </View>
          </TouchableOpacity>
          <View style={styles.heroText}>
            <Text style={styles.name}>{user?.name}</Text>
            {user?.city ? (
              <View style={styles.locationRow}>
                <Ionicons name="location-outline" size={12} color={colors.textMuted} />
                <Text style={styles.locationText}>{user.city}</Text>
              </View>
            ) : null}
            <Text style={styles.bio} numberOfLines={2}>
              {user?.bio || 'Exploring new places, meeting new people.'}
            </Text>
          </View>
        </View>

        <View style={styles.stats}>
          <View style={[styles.stat, styles.statBorder]}>
            <Text style={styles.statValue}>{stats.communities}</Text>
            <Text style={styles.statLabel}>Communities</Text>
          </View>
          <View style={[styles.stat, styles.statBorder]}>
            <Text style={styles.statValue}>{stats.events}</Text>
            <Text style={styles.statLabel}>Events</Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statValue}>{stats.connections}</Text>
            <Text style={styles.statLabel}>Connections</Text>
          </View>
        </View>
      </View>

      <View style={styles.content}>
        {editing ? (
          <View style={[styles.card, styles.formCard]}>
            <View style={styles.editHeaderRow}>
              <Text style={styles.sectionTitle}>Edit Profile</Text>
              <TouchableOpacity onPress={handleUpdatePhoto} disabled={uploadingPhoto}>
                <Text style={styles.editLink}>{uploadingPhoto ? 'Updating...' : 'Change photo'}</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.label}>Full name</Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="Your name"
              placeholderTextColor={colors.textMuted}
            />

            <Text style={styles.label}>Phone number</Text>
            <TextInput
              style={styles.input}
              value={phone}
              onChangeText={setPhone}
              placeholder="+91 98765 43210"
              placeholderTextColor={colors.textMuted}
              keyboardType="phone-pad"
            />

            <Text style={styles.label}>Age group</Text>
            <View style={styles.capsuleRow}>
              {AGE_GROUPS.map((group) => {
                const selected = ageGroup === group;
                return (
                  <TouchableOpacity
                    key={group}
                    style={[styles.capsule, selected && styles.capsuleSelected]}
                    onPress={() => setAgeGroup(group)}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.capsuleText, selected && styles.capsuleTextSelected]}>{group}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.label}>Gender</Text>
            <View style={styles.capsuleRow}>
              {GENDER_OPTIONS.map((option) => {
                const selected = gender === option;
                return (
                  <TouchableOpacity
                    key={option}
                    style={[styles.capsule, selected && styles.capsuleSelected]}
                    onPress={() => setGender(option)}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.capsuleText, selected && styles.capsuleTextSelected]}>{option}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.label}>Exploration city</Text>
            <TextInput
              style={styles.input}
              value={city}
              onChangeText={setCity}
              placeholder="Your city"
              placeholderTextColor={colors.textMuted}
            />

            <Text style={styles.label}>Bio (optional)</Text>
            <TextInput
              style={[styles.input, { height: 80, textAlignVertical: 'top' }]}
              value={bio}
              onChangeText={setBio}
              placeholder="Tell others about you"
              placeholderTextColor={colors.textMuted}
              multiline
              numberOfLines={3}
            />
            <Button title="Save Profile" onPress={save} loading={saving} />
          </View>
        ) : (
          <View style={[styles.card, styles.menuCard]}>
            {menuItems.map((item, i) => (
              <TouchableOpacity
                key={item.label}
                style={[styles.menuItem, i < menuItems.length - 1 && styles.menuItemBorder]}
                onPress={item.onPress || (() => Alert.alert('Coming soon'))}
                activeOpacity={0.7}
              >
                <View style={[styles.menuIcon, { backgroundColor: item.color + '15' }]}>
                  <Ionicons name={item.icon} size={20} color={item.color} />
                </View>
                <Text style={styles.menuLabel}>{item.label}</Text>
                <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
              </TouchableOpacity>
            ))}
          </View>
        )}

        <View style={[styles.card, styles.interestsCard]}>
          <View style={styles.interestsHeader}>
            <Text style={styles.sectionTitle}>Interests</Text>
            <TouchableOpacity onPress={openInterestPicker}>
              <Text style={styles.addInterest}>+ Add</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.interestTags}>
            {interestNames.length ? interestNames.map((interest: any) => (
              <View key={interest.name} style={styles.interestTag}>
                <Text style={styles.interestTagText}>{interest.icon || '•'} {interest.name}</Text>
              </View>
            )) : <Text style={styles.noInterests}>Add categories to personalize discovery.</Text>}
          </View>
          {interestPickerOpen ? (
            <View style={styles.interestPicker}>
              {categories.map((category) => {
                const selected = draftInterests.includes(category.name);
                return (
                  <TouchableOpacity key={category.id} onPress={() => toggleInterest(category)} style={[styles.pickerOption, selected && styles.pickerOptionSelected]}>
                    <Text style={styles.pickerOptionText}>{category.icon || '•'} {category.name}</Text>
                    {selected ? <Ionicons name="checkmark" size={18} color={colors.success} /> : null}
                  </TouchableOpacity>
                );
              })}
              <TouchableOpacity onPress={saveInterests} style={styles.closePicker}><Text style={styles.closePickerText}>Save interests</Text></TouchableOpacity>
            </View>
          ) : null}
        </View>

        <Button title="Log out" variant="outline" onPress={handleLogout} style={styles.logout} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 20,
    backgroundColor: colors.surface,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heading: {
    fontSize: 22,
    fontWeight: '700',
    lineHeight: 33,
    color: colors.text,
  },
  editLink: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: '600',
  },
  hero: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 20,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    ...shadows.card,
  },
  avatar: {
    borderWidth: 0,
  },
  heroText: {
    flex: 1,
    paddingTop: 4,
  },
  name: {
    fontSize: 20,
    fontWeight: '700',
    lineHeight: 30,
    color: colors.text,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  locationText: {
    ...typography.caption,
    color: colors.textMuted,
  },
  bio: {
    ...typography.caption,
    color: colors.textLight,
    marginTop: 8,
  },
  stats: {
    flexDirection: 'row',
    backgroundColor: colors.background,
    borderRadius: borderRadius.lg,
    marginTop: 20,
    overflow: 'hidden',
  },
  stat: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
  },
  statBorder: {
    borderRightWidth: 1,
    borderRightColor: colors.border,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700',
    lineHeight: 30,
    color: colors.text,
  },
  statLabel: {
    fontSize: 11,
    lineHeight: 16.5,
    color: colors.textLight,
    marginTop: 2,
  },
  content: {
    padding: spacing.page,
    paddingTop: spacing.md,
  },
  menuCard: {
    marginBottom: spacing.md,
    overflow: 'hidden',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
  },
  menuItemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  menuIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  menuLabel: {
    ...typography.body,
    color: colors.text,
    fontWeight: '600',
    flex: 1,
  },
  formCard: {
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.text,
    marginBottom: spacing.md,
  },
  label: {
    ...typography.h4,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  input: {
    backgroundColor: colors.background,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    color: colors.text,
    ...typography.body,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
  },
  interestsCard: { padding: spacing.md, marginBottom: spacing.md },
  interestsHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  addInterest: { ...typography.caption, color: colors.primary, fontWeight: '700' },
  interestTags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  interestTag: { backgroundColor: colors.background, borderRadius: borderRadius.full, paddingHorizontal: 10, paddingVertical: 6 },
  interestTagText: { ...typography.caption, color: colors.text, fontWeight: '600' },
  noInterests: { ...typography.caption, color: colors.textLight },
  interestPicker: { marginTop: spacing.md, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.sm },
  pickerOption: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10 },
  pickerOptionSelected: { opacity: 0.5 },
  pickerOptionText: { ...typography.body, color: colors.text },
  closePicker: { alignItems: 'center', paddingVertical: 10, backgroundColor: colors.primaryLight, borderRadius: borderRadius.md, marginTop: spacing.sm },
  closePickerText: { ...typography.body, color: colors.primary, fontWeight: '700' },
  logout: {
    marginTop: spacing.md,
  },
  avatarButton: {
    position: 'relative',
  },
  avatarCameraBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.surface,
  },
  editHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  capsuleRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: spacing.md,
  },
  capsule: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  capsuleSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  capsuleText: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.text,
  },
  capsuleTextSelected: {
    color: colors.primary,
    fontWeight: '600',
  },
});
