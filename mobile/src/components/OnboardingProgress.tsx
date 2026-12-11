import React from 'react';
import { View, StyleSheet } from 'react-native';
import { colors, borderRadius } from '../theme';

const TOTAL_STEPS = 4;

interface OnboardingProgressProps {
  step: number; // 1-based, e.g. 1 of 4
}

export function OnboardingProgress({ step }: OnboardingProgressProps) {
  return (
    <View style={styles.row}>
      {Array.from({ length: TOTAL_STEPS }).map((_, index) => (
        <View
          key={index}
          style={[styles.segment, index < step ? styles.active : styles.inactive]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 6,
  },
  segment: {
    flex: 1,
    height: 4,
    borderRadius: borderRadius.full,
  },
  active: {
    backgroundColor: colors.primary,
  },
  inactive: {
    backgroundColor: colors.border,
  },
});
