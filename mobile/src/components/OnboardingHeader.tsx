import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors } from '../theme';
import { OnboardingProgress } from './OnboardingProgress';

interface OnboardingHeaderProps {
  step: number;
  title: string;
  subtitle: string;
}

export function OnboardingHeader({ step, title, subtitle }: OnboardingHeaderProps) {
  return (
    <View style={styles.container}>
      <OnboardingProgress step={step} />
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.subtitle}>{subtitle}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 24,
    paddingTop: 56,
    paddingBottom: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    lineHeight: 32,
    color: colors.text,
    marginTop: 32,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.textLight,
    marginTop: 4,
  },
});
