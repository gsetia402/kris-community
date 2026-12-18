import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { colors } from '../theme';

interface Props {
  onBack: () => void;
  onGetStarted?: () => void;
  onSuccess?: () => void;
}

export function SignInScreen({ onBack, onSuccess }: Props) {
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { signInWithGoogle } = useAuth();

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

  return (
    <SafeAreaView style={styles.app} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backRow} onPress={onBack} activeOpacity={0.7}>
          <Ionicons name="chevron-back" size={20} color={colors.textLight} />
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        <View style={styles.iconBadge}>
          <Text style={styles.iconEmoji}>🌍</Text>
        </View>

        <Text style={styles.heading}>Sign in to continue</Text>
        <Text style={styles.subtext}>
          Continue with your Google account to join communities, register for events, and host tournaments.
        </Text>

        {error ? <Text style={styles.error}>{error}</Text> : null}
      </View>

      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.googleButton}
          onPress={handleGoogleSignIn}
          disabled={googleLoading}
          activeOpacity={0.85}
        >
          {googleLoading ? (
            <ActivityIndicator size="small" color={colors.surface} />
          ) : (
            <Ionicons name="logo-google" size={20} color={colors.surface} />
          )}
          <Text style={styles.googleText}>Continue with Google</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  app: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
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
  content: {
    flex: 1,
    paddingHorizontal: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconBadge: {
    width: 72,
    height: 72,
    borderRadius: 22,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  iconEmoji: {
    fontSize: 34,
    lineHeight: 40,
  },
  heading: {
    fontSize: 28,
    fontWeight: '700',
    lineHeight: 35,
    color: colors.text,
    textAlign: 'center',
  },
  subtext: {
    fontSize: 15,
    lineHeight: 23,
    color: colors.textLight,
    textAlign: 'center',
    marginTop: 12,
    maxWidth: 320,
  },
  error: {
    fontSize: 13,
    color: colors.error,
    textAlign: 'center',
    marginTop: 16,
  },
  footer: {
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  googleButton: {
    height: 56,
    borderRadius: 16,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  googleText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.surface,
  },
});
