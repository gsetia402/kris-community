import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../../theme';
import { OnboardingHeader } from '../../components/OnboardingHeader';
import { OnboardingFooter } from '../../components/OnboardingFooter';
import { useOnboarding } from '../../context/OnboardingContext';

interface Props {
  onContinue: () => void;
}

export function AccountScreen({ onContinue }: Props) {
  const { draft, update } = useOnboarding();
  const [email, setEmail] = useState(draft.email);
  const [password, setPassword] = useState(draft.password);
  const [error, setError] = useState<string | null>(null);

  function handleContinue() {
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setError('Enter a valid email address');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }
    setError(null);
    update({ email, password });
    onContinue();
  }

  return (
    <SafeAreaView style={styles.app} edges={['top']}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          <OnboardingHeader
            step={1}
            title="Create your account"
            subtitle="Let's get you set up with Mee Community."
          />
          <View style={styles.body}>
            <View style={styles.field}>
              <Text style={styles.label}>Email address</Text>
              <TextInput
                style={styles.input}
                placeholder="you@example.com"
                placeholderTextColor="rgba(23, 32, 51, 0.5)"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
              />
            </View>
            <View style={styles.field}>
              <Text style={styles.label}>Password</Text>
              <TextInput
                style={styles.input}
                placeholder="At least 6 characters"
                placeholderTextColor="rgba(23, 32, 51, 0.5)"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
              />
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
  error: {
    fontSize: 13,
    color: colors.error,
    marginTop: -8,
    marginBottom: 12,
  },
});
