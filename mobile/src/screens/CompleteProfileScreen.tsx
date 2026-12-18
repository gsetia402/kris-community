import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../api/auth';
import { Avatar } from '../components/Avatar';
import { pickImage, toDataUri } from '../lib/images';
import { colors, borderRadius } from '../theme';

export const AGE_GROUPS = [
  'Under 18',
  '18–24',
  '25–34',
  '35–44',
  '45–54',
  '55+',
];

export const GENDER_OPTIONS = [
  'Male',
  'Female',
  'Prefer not to say',
];

export function CompleteProfileScreen() {
  const { user, refresh, logout } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [ageGroup, setAgeGroup] = useState(user?.ageGroup || '');
  const [gender, setGender] = useState(user?.gender || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(user?.avatarUrl || null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handlePickPhoto() {
    const picked = await pickImage({ allowsEditing: true, aspect: [1, 1], quality: 0.6 });
    if (picked) {
      setAvatarUrl(toDataUri(picked));
    }
  }

  async function handleSubmit() {
    setError(null);
    const trimmedName = name.trim();
    const trimmedPhone = phone.trim();

    if (!trimmedName) {
      setError('Please enter your name.');
      return;
    }
    if (!trimmedPhone || trimmedPhone.replace(/\D/g, '').length < 7) {
      setError('Please enter a valid phone number.');
      return;
    }
    if (!ageGroup) {
      setError('Please select your age group.');
      return;
    }
    if (!gender) {
      setError('Please select your gender.');
      return;
    }

    setSaving(true);
    try {
      await authApi.updateMe({
        name: trimmedName,
        phone: trimmedPhone,
        ageGroup,
        gender,
        bio: bio.trim() || undefined,
        avatarUrl: avatarUrl || undefined,
      });
      await refresh();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Could not save profile. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <SafeAreaView style={styles.app} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.topRow}>
            <Text style={styles.stepBadge}>Almost there</Text>
            <TouchableOpacity onPress={logout} activeOpacity={0.7}>
              <Text style={styles.signOutLink}>Sign out</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.heading}>Complete your profile</Text>
          <Text style={styles.subtext}>
            Add a few quick details so communities and event hosts know who you are.
          </Text>

          <View style={styles.avatarSection}>
            <TouchableOpacity style={styles.avatarWrap} onPress={handlePickPhoto} activeOpacity={0.8}>
              <Avatar url={avatarUrl} name={name || user?.name || '?'} size={92} />
              <View style={styles.cameraBadge}>
                <Ionicons name="camera" size={16} color={colors.surface} />
              </View>
            </TouchableOpacity>
            <TouchableOpacity onPress={handlePickPhoto} activeOpacity={0.7}>
              <Text style={styles.changePhotoText}>Change profile photo</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Full name *</Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="Your name"
              placeholderTextColor={colors.textMuted}
              autoCapitalize="words"
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Phone number *</Text>
            <TextInput
              style={styles.input}
              value={phone}
              onChangeText={setPhone}
              placeholder="+91 98765 43210"
              placeholderTextColor={colors.textMuted}
              keyboardType="phone-pad"
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Age group *</Text>
            <View style={styles.capsuleGrid}>
              {AGE_GROUPS.map((group) => {
                const selected = ageGroup === group;
                return (
                  <TouchableOpacity
                    key={group}
                    style={[styles.capsule, selected && styles.capsuleSelected]}
                    onPress={() => setAgeGroup(group)}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.capsuleText, selected && styles.capsuleTextSelected]}>
                      {group}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Gender *</Text>
            <View style={styles.capsuleGrid}>
              {GENDER_OPTIONS.map((option) => {
                const selected = gender === option;
                return (
                  <TouchableOpacity
                    key={option}
                    style={[styles.capsule, selected && styles.capsuleSelected]}
                    onPress={() => setGender(option)}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.capsuleText, selected && styles.capsuleTextSelected]}>
                      {option}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Bio <Text style={styles.optional}>(optional)</Text></Text>
            <TextInput
              style={[styles.input, styles.bioInput]}
              value={bio}
              onChangeText={setBio}
              placeholder="Tell others a little about yourself..."
              placeholderTextColor={colors.textMuted}
              multiline
              numberOfLines={3}
              maxLength={500}
            />
          </View>

          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <TouchableOpacity
            style={[styles.submitButton, saving && styles.submitButtonDisabled]}
            onPress={handleSubmit}
            disabled={saving}
            activeOpacity={0.85}
          >
            {saving ? (
              <ActivityIndicator color={colors.surface} />
            ) : (
              <Text style={styles.submitText}>Save & Continue</Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  app: {
    flex: 1,
    minHeight: 0,
    backgroundColor: colors.surface,
  },
  flex: {
    flex: 1,
    minHeight: 0,
  },
  scroll: {
    flex: 1,
    minHeight: 0,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 40,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  stepBadge: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primary,
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: borderRadius.full,
    overflow: 'hidden',
  },
  signOutLink: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.textMuted,
  },
  heading: {
    fontSize: 26,
    fontWeight: '700',
    color: colors.text,
  },
  subtext: {
    fontSize: 14,
    lineHeight: 21,
    color: colors.textLight,
    marginTop: 6,
  },
  avatarSection: {
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 8,
  },
  avatarWrap: {
    position: 'relative',
  },
  cameraBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.surface,
  },
  changePhotoText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.primary,
    marginTop: 10,
  },
  field: {
    marginTop: 20,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 8,
  },
  optional: {
    fontWeight: '400',
    color: colors.textMuted,
  },
  input: {
    height: 50,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 15,
    color: colors.text,
    backgroundColor: colors.surface,
  },
  bioInput: {
    height: 92,
    paddingTop: 12,
    textAlignVertical: 'top',
  },
  capsuleGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  capsule: {
    paddingHorizontal: 16,
    paddingVertical: 10,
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
    fontSize: 14,
    fontWeight: '500',
    color: colors.text,
  },
  capsuleTextSelected: {
    color: colors.primary,
    fontWeight: '600',
  },
  errorBox: {
    marginTop: 18,
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#FEE2E2',
  },
  errorText: {
    fontSize: 13,
    color: colors.error,
    fontWeight: '500',
  },
  submitButton: {
    marginTop: 24,
    height: 54,
    borderRadius: 16,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitButtonDisabled: {
    opacity: 0.7,
  },
  submitText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.surface,
  },
});
