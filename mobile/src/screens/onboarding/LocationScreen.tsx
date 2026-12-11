import React, { useMemo, useState } from 'react';
import { View, Text, TextInput, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme';
import { OnboardingHeader } from '../../components/OnboardingHeader';
import { OnboardingFooter } from '../../components/OnboardingFooter';
import { useOnboarding } from '../../context/OnboardingContext';

const CITIES = ['Pune', 'Mumbai', 'Delhi', 'Bangalore', 'Chennai', 'Hyderabad', 'Kolkata', 'Jaipur'];

interface Props {
  onContinue: (city: string) => void;
  onBack: () => void;
  loading?: boolean;
}

export function LocationScreen({ onContinue, onBack, loading }: Props) {
  const { draft, update } = useOnboarding();
  const [search, setSearch] = useState('');
  const [city, setCity] = useState(draft.city || 'Pune');

  const filteredCities = useMemo(
    () => CITIES.filter((c) => c.toLowerCase().includes(search.trim().toLowerCase())),
    [search]
  );

  function handleContinue() {
    update({ city });
    onContinue(city);
  }

  return (
    <SafeAreaView style={styles.app} edges={['top']}>
      <OnboardingHeader
        step={4}
        title="Where are you based?"
        subtitle="We'll show you nearby communities and events."
      />

      <View style={styles.body}>
        <View style={styles.searchWrap}>
          <Ionicons name="search" size={16} color={colors.textMuted} style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search your city..."
            placeholderTextColor="rgba(23, 32, 51, 0.5)"
            value={search}
            onChangeText={setSearch}
          />
        </View>

        <ScrollView style={styles.list} contentContainerStyle={styles.listContent}>
          {filteredCities.map((c) => {
            const isSelected = c === city;
            return (
              <TouchableOpacity
                key={c}
                style={[styles.cityRow, isSelected ? styles.cityRowSelected : styles.cityRowDefault]}
                onPress={() => setCity(c)}
                activeOpacity={0.8}
              >
                <View style={styles.citySide}>
                  <Text style={styles.cityPin}>📍</Text>
                  <Text style={[styles.cityLabel, isSelected && styles.cityLabelSelected]}>{c}</Text>
                </View>
                {isSelected ? (
                  <View style={styles.checkCircle}>
                    <Ionicons name="checkmark" size={10} color={colors.surface} />
                  </View>
                ) : null}
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <OnboardingFooter
        continueLabel="Explore Mee ✨"
        onContinue={handleContinue}
        onBack={onBack}
        disabled={!city}
        loading={loading}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  app: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  body: {
    flex: 1,
    paddingHorizontal: 24,
  },
  searchWrap: {
    position: 'relative',
    justifyContent: 'center',
  },
  searchIcon: {
    position: 'absolute',
    left: 14,
    zIndex: 1,
  },
  searchInput: {
    height: 51.84,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingLeft: 40,
    paddingRight: 16,
    fontSize: 15,
    color: colors.text,
    backgroundColor: colors.surface,
  },
  list: {
    marginTop: 20,
  },
  listContent: {
    gap: 8,
    paddingBottom: 16,
  },
  cityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1,
  },
  cityRowDefault: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
  },
  cityRowSelected: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primary,
  },
  citySide: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  cityPin: {
    fontSize: 18,
    lineHeight: 28,
  },
  cityLabel: {
    fontSize: 15,
    fontWeight: '500',
    lineHeight: 22.5,
    color: colors.text,
  },
  cityLabelSelected: {
    color: colors.primary,
  },
  checkCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
