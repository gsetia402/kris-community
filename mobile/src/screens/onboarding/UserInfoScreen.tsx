import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Image,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../../theme';
import { OnboardingHeader } from '../../components/OnboardingHeader';
import { OnboardingFooter } from '../../components/OnboardingFooter';
import { useOnboarding } from '../../context/OnboardingContext';
import { pickImage } from '../../lib/images';

const BIO_LIMIT = 120;

interface Props {
  onContinue: () => void;
}

export function UserInfoScreen({ onContinue }: Props) {
  const { draft, update } = useOnboarding();
  const [name, setName] = useState(draft.name);
  const [bio, setBio] = useState(draft.bio);
  const [avatarUri, setAvatarUri] = useState<string | null>(draft.avatar?.uri ?? null);
  const [error, setError] = useState<string | null>(null);

  async function handleAddPhoto() {
    const image = await pickImage({ allowsEditing: true, aspect: [1, 1] });
    if (image) {
      setAvatarUri(image.uri);
      update({ avatar: image });
    }
  }

  function handleContinue() {
    if (!name.trim()) {
      setError('Please tell us your name');
      return;
    }
    setError(null);
    update({ name: name.trim(), bio: bio.trim() });
    onContinue();
  }

  const initial = name.trim() ? name.trim()[0].toUpperCase() : '?';

  return (
    <SafeAreaView style={styles.app} edges={['top']}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          <OnboardingHeader
            step={2}
            title="Tell us about yourself"
            subtitle="Help others recognize you in the community."
          />

          <View style={styles.body}>
            <View style={styles.avatarSection}>
              <TouchableOpacity style={styles.avatar} onPress={handleAddPhoto} activeOpacity={0.85}>
                {avatarUri ? (
                  <Image source={{ uri: avatarUri }} style={styles.avatarImage} />
                ) : (
                  <Text style={styles.avatarInitial}>{initial}</Text>
                )}
              </TouchableOpacity>
              <TouchableOpacity onPress={handleAddPhoto}>
                <Text style={styles.addPhoto}>Add photo</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Your name</Text>
              <TextInput
                style={styles.input}
                placeholder="Gaurav"
                placeholderTextColor="rgba(23, 32, 51, 0.5)"
                value={name}
                onChangeText={setName}
                autoCapitalize="words"
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>
                Short bio <Text style={styles.optional}>(optional)</Text>
              </Text>
              <TextInput
                style={[styles.input, styles.textarea]}
                placeholder="Exploring new places, meeting new people."
                placeholderTextColor="rgba(23, 32, 51, 0.5)"
                value={bio}
                onChangeText={(t) => setBio(t.slice(0, BIO_LIMIT))}
                multiline
                maxLength={BIO_LIMIT}
                textAlignVertical="top"
              />
              <Text style={styles.counter}>{bio.length}/{BIO_LIMIT}</Text>
            </View>

            {error ? <Text style={styles.error}>{error}</Text> : null}
          </View>
        </ScrollView>
        <OnboardingFooter continueLabel="Continue" onContinue={handleContinue} />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  app: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  flex: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  body: {
    paddingHorizontal: 24,
  },
  avatarSection: {
    alignItems: 'center',
    marginBottom: 32,
  },
  avatar: {
    width: 96,
    height: 96,
    borderRadius: 24,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginBottom: 12,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 6,
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  avatarInitial: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.surface,
  },
  addPhoto: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.primary,
  },
  field: {
    marginBottom: 20,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 19.5,
    color: colors.text,
    marginBottom: 6,
  },
  optional: {
    fontWeight: '400',
    color: colors.textMuted,
  },
  input: {
    height: 51.84,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 15,
    color: colors.text,
    backgroundColor: colors.surface,
  },
  textarea: {
    height: 96,
    paddingTop: 14,
  },
  counter: {
    fontSize: 11,
    lineHeight: 16.5,
    color: colors.textMuted,
    textAlign: 'right',
    marginTop: 4,
  },
  error: {
    fontSize: 13,
    color: colors.error,
    marginTop: -8,
    marginBottom: 12,
  },
});
