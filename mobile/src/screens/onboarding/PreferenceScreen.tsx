import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../../theme';
import { OnboardingHeader } from '../../components/OnboardingHeader';
import { OnboardingFooter } from '../../components/OnboardingFooter';
import { useOnboarding } from '../../context/OnboardingContext';
import { categoriesApi, Category } from '../../api/categories';

const MAX_SELECTED = 5;

interface Props {
  onContinue: () => void;
  onBack: () => void;
}

export function PreferenceScreen({ onContinue, onBack }: Props) {
  const { draft, update } = useOnboarding();
  const [categories, setCategories] = useState<Category[]>([]);
  const [selected, setSelected] = useState<string[]>(draft.interests);

  useEffect(() => {
    categoriesApi.list().then((response) => setCategories(response.data.categories || [])).catch(() => setCategories([]));
  }, []);

  function toggle(label: string) {
    setSelected((prev) => {
      if (prev.includes(label)) return prev.filter((l) => l !== label);
      if (prev.length >= MAX_SELECTED) return prev;
      return [...prev, label];
    });
  }

  function handleContinue() {
    update({ interests: selected });
    onContinue();
  }

  return (
    <SafeAreaView style={styles.app} edges={['top']}>
      <OnboardingHeader
        step={3}
        title="What are you into?"
        subtitle="Choose up to 5 interests to personalize your experience."
      />

      <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
        <View style={styles.grid}>
          {categories.map((item) => {
            const isSelected = selected.includes(item.name);
            return (
              <TouchableOpacity
                key={item.id}
                style={[styles.tile, isSelected ? styles.tileSelected : styles.tileDefault]}
                onPress={() => toggle(item.name)}
                activeOpacity={0.8}
              >
                <Text style={styles.tileEmoji}>{item.icon || '•'}</Text>
                <Text style={[styles.tileLabel, isSelected ? styles.tileLabelSelected : styles.tileLabelDefault]}>
                  {item.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>

      <Text style={styles.count}>{selected.length}/{MAX_SELECTED} selected</Text>
      <OnboardingFooter continueLabel="Continue" onContinue={handleContinue} onBack={onBack} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  app: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  tile: {
    width: '31%',
    aspectRatio: 110 / 84.68,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  tileDefault: {
    backgroundColor: colors.background,
    borderColor: colors.border,
  },
  tileSelected: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primary,
  },
  tileEmoji: {
    fontSize: 24,
    lineHeight: 32,
  },
  tileLabel: {
    fontSize: 12,
    fontWeight: '500',
    lineHeight: 18,
    textAlign: 'center',
  },
  tileLabelDefault: {
    color: colors.text,
  },
  tileLabelSelected: {
    color: colors.primary,
  },
  count: {
    fontSize: 12,
    lineHeight: 18,
    color: colors.textMuted,
    textAlign: 'center',
    paddingTop: 16,
  },
});
