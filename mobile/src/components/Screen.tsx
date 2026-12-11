import React from 'react';
import { View, StyleSheet, ScrollView, ScrollViewProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing } from '../theme';

interface ScreenProps extends ScrollViewProps {
  children: React.ReactNode;
  scroll?: boolean;
  noPadding?: boolean;
}

export function Screen({ children, scroll = true, noPadding, ...props }: ScreenProps) {
  const contentStyle = [styles.content, noPadding ? null : styles.padded];

  if (scroll) {
    return (
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={contentStyle} showsVerticalScrollIndicator={false} {...props}>
          {children}
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={contentStyle}>{children}</View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flexGrow: 1,
  },
  padded: {
    padding: spacing.md,
  },
});
