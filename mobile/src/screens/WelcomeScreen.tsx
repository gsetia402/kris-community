import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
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
          <TouchableOpacity style={styles.button} onPress={onGetStarted} activeOpacity={0.85}>
            <Text style={styles.buttonText}>Get Started</Text>
          </TouchableOpacity>
          <Text style={styles.signInRow}>
            Already have an account?{' '}
            <Text style={styles.signInLink} onPress={onSignIn}>
              Sign in
            </Text>
          </Text>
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
  button: {
    height: 56,
    borderRadius: 16,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    lineHeight: 24,
    color: colors.surface,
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
