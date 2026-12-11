import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { colors, borderRadius, typography, spacing } from '../theme';

interface TagChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: string;
  small?: boolean;
}

export function TagChip({ label, selected, onPress, icon, small }: TagChipProps) {
  const Chip = (
    <View style={[styles.chip, selected && styles.selected, small && styles.small]}>
      {icon ? <Text style={[styles.icon, small && styles.smallIcon]}>{icon}</Text> : null}
      <Text style={[styles.label, selected && styles.labelSelected, small && styles.smallLabel]}>{label}</Text>
    </View>
  );

  if (onPress) {
    return (
      <TouchableOpacity onPress={onPress} activeOpacity={0.7}>
        {Chip}
      </TouchableOpacity>
    );
  }

  return Chip;
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    marginRight: spacing.sm,
    marginBottom: spacing.sm,
  },
  selected: {
    backgroundColor: colors.primary,
  },
  small: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
  },
  icon: {
    fontSize: 14,
    marginRight: spacing.xs,
  },
  smallIcon: {
    fontSize: 12,
    marginRight: 2,
  },
  label: {
    ...typography.caption,
    color: colors.text,
    fontWeight: '600',
  },
  smallLabel: {
    ...typography.small,
    color: colors.text,
  },
  labelSelected: {
    color: '#fff',
  },
});
