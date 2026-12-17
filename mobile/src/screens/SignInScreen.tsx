import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { colors } from '../theme';

interface Props {
  onBack: () => void;
  onGetStarted: () => void;
  onSuccess?: () => void;
}

export function SignInScreen({ onBack, onGetStarted, onSuccess }: Props) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { login, signInWithGoogle } = useAuth();

  async function handleSignIn() {
    setError(null);
    setLoading(true);
    try {
      await login(email, password);
      onSuccess?.();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleSignIn() {
    setError(null);
    setGoogleLoading(true);
    try {
      const ok = await signInWithGoogle();
      if (ok) {
        onSuccess?.();
      }
    } catch (err: any) {
      setError(err?.message || 'Google sign-in failed');
    } finally {
      setGoogleLoading(false);
    }
  }

  function comingSoon(provider: string) {
    Alert.alert(`Sign in with ${provider}`, 'Coming soon.');
  }

  return (
    <SafeAreaView style={styles.app} edges={['top']}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <TouchableOpacity style={styles.backRow} onPress={onBack} activeOpacity={0.7}>
              <Ionicons name="chevron-back" size={20} color={colors.textLight} />
              <Text style={styles.backText}>Back</Text>
            </TouchableOpacity>

            <View style={styles.iconBadge}>
              <Text style={styles.iconEmoji}>🌍</Text>
            </View>

            <Text style={styles.heading}>Welcome back</Text>
            <Text style={styles.subtext}>Sign in to continue to Mee Community.</Text>
          </View>

          <View style={styles.body}>
            <TouchableOpacity style={styles.oauthButton} onPress={handleGoogleSignIn} disabled={googleLoading} activeOpacity={0.8}>
              {googleLoading ? (
                <ActivityIndicator size="small" color={colors.text} />
              ) : (
                <Ionicons name="logo-google" size={20} color={colors.text} />
              )}
              <Text style={styles.oauthText}>Continue with Google</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.oauthButton, styles.oauthSpacing]} onPress={() => comingSoon('Apple')} activeOpacity={0.8}>
              <Ionicons name="logo-apple" size={20} color={colors.text} />
              <Text style={styles.oauthText}>Continue with Apple</Text>
            </TouchableOpacity>

            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>or sign in with email</Text>
              <View style={styles.dividerLine} />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Email address</Text>
              <View style={styles.inputWrap}>
                <Ionicons name="mail-outline" size={16} color={colors.textMuted} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="gaurav@example.com"
                  placeholderTextColor="rgba(23, 32, 51, 0.5)"
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                />
              </View>
            </View>

            <View style={styles.field}>
              <View style={styles.passwordLabelRow}>
                <Text style={styles.label}>Password</Text>
                <TouchableOpacity onPress={() => comingSoon('Password reset')}>
                  <Text style={styles.forgotText}>Forgot password?</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.inputWrap}>
                <Ionicons name="lock-closed-outline" size={16} color={colors.textMuted} style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, styles.passwordInput]}
                  placeholder="Enter your password"
                  placeholderTextColor="rgba(23, 32, 51, 0.5)"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                />
                <TouchableOpacity style={styles.eyeButton} onPress={() => setShowPassword((v) => !v)}>
                  <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={18} color={colors.textMuted} />
                </TouchableOpacity>
              </View>
            </View>

            {error ? <Text style={styles.error}>{error}</Text> : null}
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <TouchableOpacity style={styles.signInButton} onPress={handleSignIn} disabled={loading} activeOpacity={0.85}>
            {loading ? <ActivityIndicator color={colors.surface} /> : <Text style={styles.signInText}>Sign In</Text>}
          </TouchableOpacity>
          <Text style={styles.signUpRow}>
            Don't have an account?{' '}
            <Text style={styles.signUpLink} onPress={onGetStarted}>
              Get started
            </Text>
          </Text>
        </View>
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
  header: {
    paddingHorizontal: 20,
    paddingTop: 56,
    paddingBottom: 8,
  },
  backRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backText: {
    fontSize: 14,
    lineHeight: 21,
    color: colors.textLight,
  },
  iconBadge: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 32,
  },
  iconEmoji: {
    fontSize: 24,
    lineHeight: 32,
  },
  heading: {
    fontSize: 28,
    fontWeight: '700',
    lineHeight: 35,
    color: colors.text,
    marginTop: 20,
  },
  subtext: {
    fontSize: 15,
    lineHeight: 22.5,
    color: colors.textLight,
    marginTop: 6,
  },
  body: {
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  oauthButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  oauthSpacing: {
    marginTop: 12,
  },
  oauthText: {
    fontSize: 15,
    fontWeight: '600',
    lineHeight: 22.5,
    color: colors.text,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 24,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border,
  },
  dividerText: {
    fontSize: 12,
    fontWeight: '500',
    lineHeight: 18,
    color: colors.textMuted,
  },
  field: {
    marginTop: 24,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 19.5,
    color: colors.text,
  },
  passwordLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  forgotText: {
    fontSize: 13,
    fontWeight: '500',
    lineHeight: 19.5,
    color: colors.primary,
  },
  inputWrap: {
    position: 'relative',
    justifyContent: 'center',
    marginTop: 6,
  },
  inputIcon: {
    position: 'absolute',
    left: 14,
    zIndex: 1,
  },
  input: {
    height: 51.84,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingLeft: 40,
    paddingRight: 16,
    fontSize: 15,
    color: colors.text,
    backgroundColor: colors.surface,
  },
  passwordInput: {
    paddingRight: 48,
  },
  eyeButton: {
    position: 'absolute',
    right: 16,
  },
  error: {
    fontSize: 13,
    color: colors.error,
    marginTop: 12,
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 40,
  },
  signInButton: {
    height: 56,
    borderRadius: 16,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  signInText: {
    fontSize: 16,
    fontWeight: '600',
    lineHeight: 24,
    color: colors.surface,
  },
  signUpRow: {
    fontSize: 13,
    lineHeight: 19.5,
    color: colors.textLight,
    textAlign: 'center',
    marginTop: 16,
  },
  signUpLink: {
    color: colors.primary,
    fontWeight: '600',
  },
});
