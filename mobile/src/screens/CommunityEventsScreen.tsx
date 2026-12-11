import React, { useEffect, useMemo, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { eventsApi } from '../api/events';
import { EventCard } from '../components/EventCard';
import { EmptyState } from '../components/EmptyState';
import { Loading } from '../components/Loading';
import { colors, spacing, typography } from '../theme';

interface Props {
  communityId: string;
  onBack: () => void;
  onEventPress: (id: string) => void;
}

export function CommunityEventsScreen({ communityId, onBack, onEventPress }: Props) {
  const insets = useSafeAreaInsets();
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  async function load() {
    try {
      const { data } = await eventsApi.communityEvents(communityId, { limit: '50' });
      setEvents(data.events || []);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => { load(); }, [communityId]);

  const { upcoming, past } = useMemo(() => {
    const now = Date.now();
    const upcomingEvents = events
      .filter((event) => event.startTime && new Date(event.startTime).getTime() >= now)
      .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
    const pastEvents = events
      .filter((event) => !event.startTime || new Date(event.startTime).getTime() < now)
      .sort((a, b) => new Date(b.startTime || 0).getTime() - new Date(a.startTime || 0).getTime());
    return { upcoming: upcomingEvents, past: pastEvents };
  }, [events]);

  if (loading) return <Loading message="Loading events..." />;

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <TouchableOpacity onPress={onBack} style={styles.backButton}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Events</Text>
        <View style={styles.headerSpacer} />
      </View>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} colors={[colors.primary]} />}
      >
        <Text style={styles.sectionTitle}>Upcoming Events</Text>
        {upcoming.length === 0 ? (
          <EmptyState title="No upcoming events" message="Check back soon for new events." />
        ) : upcoming.map((event) => (
          <EventCard key={event.id} event={event} onPress={() => onEventPress(event.id)} compact />
        ))}

        <Text style={[styles.sectionTitle, styles.pastHeading]}>Past Events</Text>
        {past.length === 0 ? (
          <Text style={styles.emptyPast}>No past events.</Text>
        ) : past.map((event) => (
          <View key={event.id} style={styles.pastCard}>
            <EventCard event={event} onPress={() => onEventPress(event.id)} compact />
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.page,
    paddingBottom: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backButton: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  title: { ...typography.h3, flex: 1, textAlign: 'center', color: colors.text },
  headerSpacer: { width: 36 },
  content: { padding: spacing.page, paddingBottom: 40 },
  sectionTitle: { ...typography.h3, color: colors.text, marginBottom: spacing.sm },
  pastHeading: { marginTop: spacing.xl },
  pastCard: { opacity: 0.58 },
  emptyPast: { ...typography.caption, color: colors.textLight, marginBottom: spacing.md },
});
