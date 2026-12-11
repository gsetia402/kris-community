import React from 'react';
import { View, StyleSheet, ViewProps } from 'react-native';
import { colors, borderRadius, shadows, spacing } from '../theme';

interface CardProps extends ViewProps {
  children: React.ReactNode;
  noPadding?: boolean;
  noShadow?: boolean;
}

export function Card({ children, noPadding, noShadow, style, ...props }: CardProps) {
  return (
    <View
      style={[
        styles.card,
        !noShadow && shadows.small,
        noPadding ? null : styles.padded,
        style,
      ]}
      {...props}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  padded: {
    padding: spacing.md,
  },
});
