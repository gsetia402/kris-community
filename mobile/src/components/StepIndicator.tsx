import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, borderRadius, typography, spacing } from '../theme';

interface StepIndicatorProps {
  steps: string[];
  current: number;
}

export function StepIndicator({ steps, current }: StepIndicatorProps) {
  return (
    <View style={styles.container}>
      {steps.map((step, index) => {
        const completed = index < current;
        const active = index === current;
        return (
          <View key={step} style={styles.step}>
            <View style={[styles.circle, completed && styles.completed, active && styles.active]}>
              {completed ? (
                <Text style={styles.check}>✓</Text>
              ) : (
                <Text style={[styles.number, active && styles.activeNumber]}>{index + 1}</Text>
              )}
            </View>
            <Text style={[styles.label, active && styles.activeLabel]} numberOfLines={1}>{step}</Text>
            {index < steps.length - 1 ? <View style={styles.line} /> : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: spacing.md,
  },
  step: {
    alignItems: 'center',
    flex: 1,
  },
  circle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.background,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  completed: {
    backgroundColor: colors.success,
    borderColor: colors.success,
  },
  active: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  number: {
    ...typography.caption,
    color: colors.textLight,
    fontWeight: '700',
  },
  activeNumber: {
    color: '#fff',
  },
  check: {
    color: '#fff',
    ...typography.caption,
    fontWeight: '800',
  },
  label: {
    ...typography.small,
    color: colors.textLight,
    marginTop: spacing.xs,
  },
  activeLabel: {
    color: colors.primary,
    fontWeight: '700',
  },
  line: {
    position: 'absolute',
    top: 15,
    right: '50%',
    width: '100%',
    height: 2,
    backgroundColor: colors.border,
    zIndex: -1,
  },
});
