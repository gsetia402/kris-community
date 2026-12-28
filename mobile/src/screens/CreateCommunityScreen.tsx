import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  TextInput,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Input } from '../components/Input';
import { Button } from '../components/Button';

import { Card } from '../components/Card';
import { Loading } from '../components/Loading';
import { pickImage, toDataUri } from '../lib/images';
import { tagsApi } from '../api/tags';
import { categoriesApi, Category } from '../api/categories';
import { communitiesApi } from '../api/communities';
import { useAuth } from '../context/AuthContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, typography, spacing, borderRadius } from '../theme';

const STEPS = ['Basic', 'Interests', 'Settings', 'Review'];

const JOIN_OPTIONS: { value: 'OPEN' | 'APPROVAL_REQUIRED' | 'INVITE_ONLY'; label: string; sub: string }[] = [
  { value: 'OPEN', label: 'Anyone can join', sub: 'Open to everyone' },
  { value: 'APPROVAL_REQUIRED', label: 'Approval required', sub: 'People can request to join' },
  { value: 'INVITE_ONLY', label: 'Invite only', sub: 'Only invited people can join' },
];

interface Props {
  onCreated: () => void;
  onBack: () => void;
}

export function CreateCommunityScreen({ onCreated, onBack }: Props) {
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [city, setCity] = useState(user?.city || 'Pune');
  const [photo, setPhoto] = useState<string | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [tags, setTags] = useState<any[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [joinType, setJoinType] = useState<'OPEN' | 'APPROVAL_REQUIRED' | 'INVITE_ONLY'>('OPEN');
  const [membershipType, setMembershipType] = useState<'FREE' | 'PAID'>('FREE');
  const [membershipFee, setMembershipFee] = useState('');
  const [guidelines, setGuidelines] = useState('');
  const [loading, setLoading] = useState(false);
  const [checkingName, setCheckingName] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);
  const [nameAvailable, setNameAvailable] = useState(false);
  const [tagsLoading, setTagsLoading] = useState(true);

  useEffect(() => {
    const trimmedName = name.trim();
    const trimmedCity = city.trim();
    setNameError(null);
    setNameAvailable(false);
    if (!trimmedName || !trimmedCity) return;

    let cancelled = false;
    const timer = setTimeout(async () => {
      setCheckingName(true);
      try {
        const { data } = await communitiesApi.checkName(trimmedName, trimmedCity);
        if (cancelled) return;
        if (data?.exists) {
          setNameError(
            data.message || `A community named "${trimmedName}" already exists in ${trimmedCity}.`
          );
          setNameAvailable(false);
        } else {
          setNameError(null);
          setNameAvailable(true);
        }
      } catch {
        // ignore transient errors; final check runs on Continue
      } finally {
        if (!cancelled) setCheckingName(false);
      }
    }, 400);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [name, city]);

  useEffect(() => {
    Promise.all([categoriesApi.list(), tagsApi.list()]).then(([categoryResponse, tagResponse]) => {
      setCategories(categoryResponse.data.categories || []);
      setTags(tagResponse.data.tags || []);
      setTagsLoading(false);
    }).catch(() => setTagsLoading(false));
  }, []);

  async function pickPhoto() {
    const picked = await pickImage({ allowsEditing: true, aspect: [16, 9], quality: 0.7 });
    if (!picked) return;
    setPhoto(toDataUri(picked));
  }

  function toggleTag(t: string) {
    setSelectedTags((prev) => {
      if (prev.includes(t)) return prev.filter((x) => x !== t);
      if (prev.length >= 5) return prev;
      return [...prev, t];
    });
  }

  function canNext() {
    if (step === 0) return Boolean(name.trim() && description.trim() && city.trim() && !nameError && !checkingName);
    if (step === 1) return !!selectedCategory;
    if (step === 2) return true;
    return true;
  }

  async function handleContinue() {
    if (step === 0) {
      const trimmedName = name.trim();
      const trimmedCity = city.trim();
      if (!trimmedName || !trimmedCity) return;
      setCheckingName(true);
      try {
        const { data } = await communitiesApi.checkName(trimmedName, trimmedCity);
        if (data?.exists) {
          setNameError(
            data.message || `A community named "${trimmedName}" already exists in ${trimmedCity}.`
          );
          setNameAvailable(false);
          return;
        }
        setNameError(null);
        setNameAvailable(true);
      } catch {
        // fall through to backend validation on submit if check endpoint is unreachable
      } finally {
        setCheckingName(false);
      }
    }
    setStep(step + 1);
  }

  async function submit() {
    setLoading(true);
    try {
      await communitiesApi.create({
        name,
        description,
        logoUrl: photo || undefined,
        coverImageUrl: photo || undefined,
        city,
        tags: [selectedCategory?.name, ...selectedTags].filter(Boolean) as string[],
        joinType,
        membershipType,
        membershipFee: membershipType === 'PAID' && membershipFee ? parseFloat(membershipFee) : undefined,
        guidelines: guidelines || undefined,
      });
      Alert.alert('Success', 'Community created!');
      onCreated();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.error || 'Could not create community');
    } finally {
      setLoading(false);
    }
  }

  function RadioOption({
    selected,
    label,
    sub,
    onPress,
  }: {
    selected: boolean;
    label: string;
    sub: string;
    onPress: () => void;
  }) {
    return (
      <TouchableOpacity onPress={onPress} activeOpacity={0.8} style={[styles.radio, selected && styles.radioSelected]}>
        <View style={[styles.radioCircle, selected && styles.radioCircleSelected]}>
          {selected && <View style={styles.radioDot} />}
        </View>
        <View style={styles.radioText}>
          <Text style={styles.radioLabel}>{label}</Text>
          <Text style={styles.radioSub}>{sub}</Text>
        </View>
      </TouchableOpacity>
    );
  }

  const renderStep = () => {
    if (step === 0) {
      return (
        <Card noPadding>
          <View style={styles.photoBlock}>
            <TouchableOpacity onPress={pickPhoto} activeOpacity={0.8} style={styles.photoBox}>
              {photo ? (
                <Image source={{ uri: photo }} style={styles.photoPreview} />
              ) : (
                <>
                  <Ionicons name="camera" size={24} color={colors.textMuted} />
                  <Text style={styles.photoText}>Add photo</Text>
                </>
              )}
            </TouchableOpacity>
            <Text style={styles.photoSub}>Choose from library or take a photo</Text>
          </View>
          <View style={styles.form}>
            <Input
              label="Community name"
              placeholder="Pune Travel Lovers"
              value={name}
              onChangeText={(text) => {
                setName(text);
                if (nameError) setNameError(null);
              }}
              error={nameError || undefined}
            />
            {!nameError && nameAvailable && name.trim() && city.trim() ? (
              <Text style={styles.availableText}>
                ✓ "{name.trim()}" is available in {city.trim()}
              </Text>
            ) : null}
            <Input
              label="Description"
              placeholder="What is this community about?"
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={3}
              style={{ height: 80, textAlignVertical: 'top' }}
            />
            <Input
              label="City"
              placeholder="Pune"
              value={city}
              onChangeText={(text) => {
                setCity(text);
                if (nameError) setNameError(null);
              }}
            />
          </View>
        </Card>
      );
    }

    if (step === 1) {
      if (tagsLoading) return <Loading message="Loading interests..." />;
      return (
        <Card noPadding>
          <View style={styles.interestForm}>
            <Text style={styles.label}>Main category</Text>
            <View style={styles.interestGrid}>
              {categories.map((category) => (
                <TouchableOpacity
                  key={category.id}
                  onPress={() => { setSelectedCategory(category); setSelectedTags([]); }}
                  activeOpacity={0.8}
                  style={[styles.interestCard, selectedCategory?.id === category.id && styles.interestCardSelected]}
                >
                  <Text style={styles.interestIcon}>{category.icon || '•'}</Text>
                  <Text style={[styles.interestText, selectedCategory?.id === category.id && styles.interestTextSelected]}>{category.name}</Text>
                </TouchableOpacity>
              ))}
            </View>
            {selectedCategory ? (
              <>
                <Text style={[styles.label, { marginTop: spacing.lg }]}>What are you interested in? <Text style={styles.optional}>Optional</Text></Text>
                <View style={styles.tags}>
                  {tags.filter((tag: any) => tag.category?.slug === selectedCategory.slug).map((tag: any) => (
                    <TouchableOpacity key={tag.id} onPress={() => toggleTag(tag.name)} style={[styles.subcategoryTag, selectedTags.includes(tag.name) && styles.subcategoryTagSelected]}>
                      <Text style={[styles.subcategoryText, selectedTags.includes(tag.name) && styles.subcategoryTextSelected]}>{tag.name}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </>
            ) : null}
          </View>
        </Card>
      );
    }

    if (step === 2) {
      return (
        <Card noPadding>
          <View style={styles.form}>
            <Text style={styles.label}>Who can join?</Text>
            {JOIN_OPTIONS.map((opt) => (
              <RadioOption
                key={opt.value}
                selected={joinType === opt.value}
                label={opt.label}
                sub={opt.sub}
                onPress={() => setJoinType(opt.value)}
              />
            ))}

            <Text style={[styles.label, { marginTop: spacing.lg }]}>Community type</Text>
            <View style={styles.typeRow}>
              {(['FREE', 'PAID'] as const).map((t) => (
                <TouchableOpacity
                  key={t}
                  onPress={() => setMembershipType(t)}
                  style={[styles.typeBtn, membershipType === t && styles.typeBtnSelected]}
                >
                  <Text style={[styles.typeText, membershipType === t && styles.typeTextSelected]}>{t}</Text>
                </TouchableOpacity>
              ))}
            </View>
            {membershipType === 'PAID' && (
              <Input
                label="Membership fee"
                placeholder="0"
                value={membershipFee}
                onChangeText={setMembershipFee}
                keyboardType="numeric"
              />
            )}

            <Text style={[styles.label, { marginTop: spacing.md }]}>Guidelines (optional)</Text>
            <TextInput
              style={[styles.textArea, { height: 80 }]}
              placeholder="e.g. Be respectful, no spam..."
              placeholderTextColor={colors.textMuted}
              value={guidelines}
              onChangeText={setGuidelines}
              multiline
              numberOfLines={3}
            />
          </View>
        </Card>
      );
    }

    return (
      <Card noPadding>
        <View style={styles.review}>
          <Image source={{ uri: photo || undefined }} style={styles.reviewCover} />
          <View style={styles.reviewHead}>
            <Text style={styles.reviewName}>{name}</Text>
            <Text style={styles.reviewMeta}>📍 {city} • {selectedCategory?.name || 'Category'}{selectedTags.length ? ` • ${selectedTags.join(', ')}` : ''}</Text>
          </View>
          <Text style={styles.reviewDescription}>{description}</Text>
          <View style={styles.reviewRow}>
            <Text style={styles.reviewKey}>Join setting</Text>
            <Text style={styles.reviewValue}>{JOIN_OPTIONS.find((o) => o.value === joinType)?.label}</Text>
          </View>
          <View style={styles.reviewRow}>
            <Text style={styles.reviewKey}>Type</Text>
            <Text style={styles.reviewValue}>
              {membershipType}{membershipType === 'PAID' && membershipFee ? ` - ₹${membershipFee}` : ''}
            </Text>
          </View>
          {guidelines ? (
            <View style={styles.reviewRow}>
              <Text style={styles.reviewKey}>Guidelines</Text>
              <Text style={styles.reviewValue}>{guidelines}</Text>
            </View>
          ) : null}
        </View>
      </Card>
    );
  };

  const stepTitles = [
    ['Let’s start with the basics', 'Tell us about your community.'],
    ['What is your community about?', 'Choose up to 5 interests.'],
    ['How do you want to manage it?', 'Choose how people can join and participate.'],
    ['Review your community', 'This is how it will appear to others.'],
  ];

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + 16 }]}>
        <TouchableOpacity onPress={onBack} style={styles.backLink}>
          <Ionicons name="arrow-back" size={18} color={colors.textLight} />
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>
        <View style={styles.progressRow}>
          {STEPS.map((label, index) => (
            <View key={label} style={styles.progressItem}>
              <View style={[styles.progressBar, index <= step && styles.progressBarActive]} />
              <Text style={[styles.progressLabel, index === step && styles.progressLabelActive]}>{label}</Text>
            </View>
          ))}
        </View>
      </View>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.screenTitle}>{stepTitles[step][0]}</Text>
        <Text style={styles.screenSubtitle}>{stepTitles[step][1]}</Text>
        {renderStep()}
        <View style={styles.buttons}>
          {step > 0 && (
            <Button title="Back" variant="ghost" onPress={() => setStep(step - 1)} style={styles.flex} />
          )}
          {step < STEPS.length - 1 ? (
            <Button
              title={checkingName ? 'Checking name...' : 'Continue'}
              onPress={handleContinue}
              disabled={!canNext()}
              loading={checkingName}
              style={styles.flex}
            />
          ) : (
            <Button title="Create Community" onPress={submit} loading={loading} style={styles.flex} />
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    paddingHorizontal: spacing.page,
    paddingBottom: spacing.md,
    backgroundColor: colors.surface,
  },
  backLink: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start' },
  backText: { ...typography.body, color: colors.textLight, marginLeft: 4 },
  progressRow: { flexDirection: 'row', gap: 6, marginTop: spacing.lg },
  progressItem: { flex: 1, gap: 4 },
  progressBar: { height: 4, borderRadius: 2, backgroundColor: colors.border },
  progressBarActive: { backgroundColor: colors.primary },
  progressLabel: { fontSize: 10, lineHeight: 15, color: colors.textMuted },
  progressLabelActive: { color: colors.primary, fontWeight: '600' },
  screenTitle: { ...typography.h2, color: colors.text, marginTop: spacing.md },
  screenSubtitle: { ...typography.body, color: colors.textLight, marginTop: 4, marginBottom: spacing.md },
  scroll: { paddingHorizontal: spacing.page, paddingBottom: spacing.xl },

  form: {
    padding: spacing.md,
  },
  availableText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.success,
    marginTop: -6,
    marginBottom: spacing.sm,
  },
  label: {
    ...typography.h4,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  hint: {
    ...typography.caption,
    color: colors.textLight,
    marginBottom: spacing.md,
  },
  photoBlock: {
    paddingTop: spacing.md,
    alignItems: 'center',
  },
  photoBox: {
    width: 96,
    height: 96,
    borderRadius: borderRadius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderStyle: 'dashed',
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  photoPreview: {
    width: '100%',
    height: '100%',
  },
  photoText: {
    ...typography.body,
    color: colors.primary,
    fontWeight: '700',
    marginTop: spacing.sm,
  },
  photoSub: {
    ...typography.caption,
    color: colors.textLight,
    marginTop: spacing.xs,
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  interestForm: { padding: 0 },
  interestGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  interestCard: {
    width: '31%',
    minHeight: 84,
    padding: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.lg,
  },
  interestCardSelected: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primary,
  },
  interestIcon: { fontSize: 24, lineHeight: 32, marginBottom: 4 },
  interestText: { ...typography.caption, color: colors.text, textAlign: 'center' },
  interestTextSelected: { color: colors.primary, fontWeight: '700' },
  optional: { color: colors.textMuted, fontSize: 11, fontWeight: '400' },
  subcategoryTag: { backgroundColor: colors.background, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 6, marginRight: 6, marginBottom: 6 },
  subcategoryTagSelected: { backgroundColor: colors.primaryLight },
  subcategoryText: { ...typography.caption, color: colors.textLight },
  subcategoryTextSelected: { color: colors.primary, fontWeight: '700' },

  radio: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
    backgroundColor: colors.card,
  },
  radioSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  radioCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  radioCircleSelected: {
    borderColor: colors.primary,
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.primary,
  },
  radioText: {
    flex: 1,
  },
  radioLabel: {
    ...typography.body,
    color: colors.text,
    fontWeight: '700',
  },
  radioSub: {
    ...typography.caption,
    color: colors.textLight,
  },
  typeRow: {
    flexDirection: 'row',
    marginBottom: spacing.md,
  },
  typeBtn: {
    flex: 1,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    backgroundColor: colors.background,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    marginRight: spacing.sm,
  },
  typeBtnSelected: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primary,
  },
  typeText: {
    ...typography.body,
    color: colors.text,
    fontWeight: '700',
  },
  typeTextSelected: {
    color: colors.primary,
  },
  textArea: {
    backgroundColor: colors.background,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    color: colors.text,
    ...typography.body,
    borderWidth: 1,
    borderColor: colors.border,
    textAlignVertical: 'top',
  },
  review: {
    padding: spacing.md,
  },
  reviewCover: {
    width: '100%',
    height: 160,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.primary,
    marginBottom: spacing.md,
  },
  reviewHead: {
    marginBottom: spacing.md,
  },
  reviewName: {
    ...typography.h2,
    color: colors.text,
  },
  reviewMeta: {
    ...typography.caption,
    color: colors.textLight,
    marginTop: spacing.xs,
  },
  reviewDescription: {
    ...typography.body,
    color: colors.textLight,
    marginBottom: spacing.md,
    lineHeight: 22,
  },
  reviewRow: {
    marginBottom: spacing.md,
  },
  reviewKey: {
    ...typography.small,
    color: colors.textLight,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  reviewValue: {
    ...typography.body,
    color: colors.text,
  },
  buttons: {
    flexDirection: 'row',
    marginTop: spacing.lg,
    gap: spacing.md,
  },
  flex: {
    flex: 1,
  },
});
