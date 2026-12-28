import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { colors } from '../theme';

interface Props {
  onGetStarted: () => void;
  onSignIn: () => void;
}

const FEATURES = [
  { icon: '🤝', title: 'Find your tribe', desc: 'Join communities around your interests' },
  { icon: '📅', title: 'Attend events', desc: 'Never miss something worth showing up for' },
  { icon: '✨', title: 'Create & lead', desc: 'Start your own community and grow it' },
];

export function WelcomeScreen({ onGetStarted, onSignIn }: Props) {
  const { signInWithGoogle } = useAuth();
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleGoogle() {
    setError(null);
    setGoogleLoading(true);
    try {
      await signInWithGoogle();
    } catch (err: any) {
      setError(err?.message || 'Google sign-in failed');
    } finally {
      setGoogleLoading(false);
    }
  }
  return (
    <SafeAreaView style={styles.app}>
      <View style={styles.container}>
        <View style={styles.content}>
          <View style={styles.iconBadge}>
            <Text style={styles.iconEmoji}>🌍</Text>
          </View>

          <Text style={styles.heading}>Welcome to{'\n'}Mee Community</Text>

          <Text style={styles.subtext}>
            Discover communities, attend events, and meet people who share your passions.
          </Text>

          <View style={styles.features}>
            {FEATURES.map((f, index) => (
              <View key={f.title} style={[styles.featureRow, index > 0 && styles.featureRowSpacing]}>
                <View style={styles.featureIcon}>
                  <Text style={styles.featureEmoji}>{f.icon}</Text>
                </View>
                <View style={styles.featureText}>
                  <Text style={styles.featureTitle}>{f.title}</Text>
                  <Text style={styles.featureDesc}>{f.desc}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.footer}>
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <TouchableOpacity style={styles.button} onPress={handleGoogle} disabled={googleLoading} activeOpacity={0.85}>
            {googleLoading ? (
              <ActivityIndicator size="small" color={colors.surface} />
            ) : (
              <Ionicons name="logo-google" size={20} color={colors.surface} />
            )}
            <Text style={styles.buttonText}>Continue with Google</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.emailButton}
            onPress={onSignIn}
            disabled={googleLoading}
            activeOpacity={0.85}
          >
            <Ionicons name="mail-outline" size={18} color={colors.text} />
            <Text style={styles.emailButtonText}>Sign in with Email & Password</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  app: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  content: {
    flex: 1,
    paddingHorizontal: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconBadge: {
    width: 80,
    height: 80,
    borderRadius: 24,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 32,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 6,
  },
  iconEmoji: {
    fontSize: 36,
    lineHeight: 40,
  },
  heading: {
    fontSize: 30,
    fontWeight: '700',
    lineHeight: 37.5,
    color: colors.text,
    textAlign: 'center',
  },
  subtext: {
    fontSize: 16,
    lineHeight: 26,
    color: colors.textLight,
    textAlign: 'center',
    marginTop: 16,
    maxWidth: 339,
  },
  features: {
    width: '100%',
    maxWidth: 340,
    marginTop: 40,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  featureRowSpacing: {
    marginTop: 16,
  },
  featureIcon: {
    width: 44,
    height: 44,
    borderRadius: 16,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureEmoji: {
    fontSize: 20,
    lineHeight: 28,
  },
  featureText: {
    flex: 1,
  },
  featureTitle: {
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 21,
    color: colors.text,
  },
  featureDesc: {
    fontSize: 13,
    lineHeight: 19.5,
    color: colors.textLight,
    marginTop: 2,
  },
  footer: {
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  googleButton: {
    height: 54,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginBottom: 12,
  },
  googleButtonText: {
    fontSize: 15,
    fontWeight: '600',
    lineHeight: 22,
    color: colors.text,
  },
  error: {
    fontSize: 13,
    color: colors.error,
    textAlign: 'center',
    marginBottom: 10,
  },
  button: {
    height: 56,
    borderRadius: 16,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    lineHeight: 24,
    color: colors.surface,
  },
  emailButton: {
    height: 52,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 12,
  },
  emailButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  signInRow: {
    fontSize: 12,
    lineHeight: 18,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: 12,
  },
  signInLink: {
    color: colors.primary,
    fontWeight: '500',
  },
});
