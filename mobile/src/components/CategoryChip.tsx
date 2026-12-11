import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { colors, borderRadius, typography, spacing } from '../theme';

const ICONS: Record<string, string> = {
  All: '🏠',
  Travel: '✈️',
  Sports: '⚽',
  Photography: '📷',
  Music: '🎵',
  Volunteering: '💚',
  Technology: '💻',
  Food: '🍔',
  Gaming: '🎮',
  Learning: '📚',
  Business: '💼',
  Social: '🎉',
};

interface CategoryChipProps {
  name: string;
  selected?: boolean;
  icon?: string | null;
  onPress?: () => void;
}

export function CategoryChip({ name, selected, icon, onPress }: CategoryChipProps) {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.7} style={styles.container}>
      <View style={[styles.circle, selected && styles.selected]}>
        <Text style={styles.icon}>{icon || ICONS[name] || '🏷️'}</Text>
      </View>
      <Text style={[styles.label, selected && styles.labelSelected]}>{name}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    marginRight: spacing.md,
    width: 64,
  },
  circle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  selected: {
    backgroundColor: colors.primaryLight,
  },
  icon: {
    fontSize: 24,
  },
  label: {
    ...typography.small,
    color: colors.textLight,
    textAlign: 'center',
  },
  labelSelected: {
    color: colors.primary,
    fontWeight: '700',
  },
});
