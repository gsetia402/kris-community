import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, TouchableOpacity, ImageBackground } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { eventsApi } from '../api/events';
import { EventCard } from '../components/EventCard';
import { Loading } from '../components/Loading';
import { EmptyState } from '../components/EmptyState';
import { colors, typography, spacing, borderRadius, shadows } from '../theme';

interface Props {
  communityId?: string;
  onEventPress: (id: string) => void;
}

const FILTERS = ['All Events', 'My Events', 'Free'] as const;
type Filter = (typeof FILTERS)[number];

export function EventsScreen({ communityId, onEventPress }: Props) {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<Filter>('All Events');
  const [city, setCity] = useState(user?.city || 'Pune');

  useEffect(() => {
    if (user?.city) setCity(user.city);
  }, [user?.city]);

  useEffect(() => {
    load();
  }, [city, communityId, user?.id]);

  async function load() {
    try {
      const params: Record<string, string> = { city };
      if (communityId) params.communityId = communityId;

      const { data } = communityId
        ? await eventsApi.communityEvents(communityId, params)
        : await eventsApi.list(params);
      setEvents(data.events);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  const filtered = events.filter((e: any) => {
    if (filter === 'My Events') return e.isRegistered;
    if (filter === 'Free') return e.type === 'FREE';
    return true;
  });
  const now = Date.now();
  const upcoming = filtered
    .filter((event: any) => event.startTime && new Date(event.startTime).getTime() >= now)
    .sort((a: any, b: any) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
  const past = filtered
    .filter(
      (event: any) =>
        Boolean(user) &&
        event.isRegistered &&
        (!event.startTime || new Date(event.startTime).getTime() < now)
    )
    .sort((a: any, b: any) => new Date(b.startTime || 0).getTime() - new Date(a.startTime || 0).getTime());
  const featured = upcoming.find((e: any) => e.coverImageUrl) || upcoming[0];

  if (loading) return <Loading message="Finding events..." />;

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + 16 }]}>
        <View style={styles.headerTop}>
          <Text style={styles.heading}>Events</Text>
          <View style={styles.location}>
            <Ionicons name="location-sharp" size={14} color={colors.primary} />
            <Text style={styles.locationText}>{city}</Text>
            <Ionicons name="chevron-down" size={12} color={colors.textLight} />
          </View>
        </View>
        <Text style={styles.sub}>Things worth showing up for</Text>

        <View style={styles.filters}>
          {FILTERS.map((f) => (
            <TouchableOpacity
              key={f}
              onPress={() => setFilter(f)}
              activeOpacity={0.8}
              style={[styles.filterPill, filter === f && styles.filterPillActive]}
            >
              <Text style={[styles.filterText, filter === f && styles.filterTextActive]}>{f}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} colors={[colors.primary]} />
        }
      >
        {featured?.coverImageUrl && filter === 'All Events' ? (
          <ImageBackground
            source={{ uri: featured.coverImageUrl }}
            style={styles.banner}
            imageStyle={styles.bannerImage}
          >
            <View style={styles.bannerOverlay}>
              <Text style={styles.bannerLabel}>Events this week</Text>
              <Text style={styles.bannerTitle} numberOfLines={1}>{featured.title}</Text>
            </View>
          </ImageBackground>
        ) : null}

        {filtered.length === 0 ? (
          <EmptyState title="No events found" message="Try a different filter or check back later." />
        ) : (
          <>
            <Text style={styles.sectionTitle}>Upcoming Events</Text>
            {upcoming.length === 0 ? (
              <Text style={styles.emptySection}>No upcoming events.</Text>
            ) : upcoming.map((event: any) => (
              <EventCard key={event.id} event={event} onPress={() => onEventPress(event.id)} compact />
            ))}
            <Text style={[styles.sectionTitle, styles.pastHeading]}>Past Events</Text>
            {past.length === 0 ? (
              <Text style={styles.emptySection}>
                {user ? "You haven't participated in any past events yet." : 'Sign in to view past events you took part in.'}
              </Text>
            ) : past.map((event: any) => (
              <View key={event.id} style={styles.pastEvent}>
                <EventCard event={event} onPress={() => onEventPress(event.id)} compact />
              </View>
            ))}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    minHeight: 0,
    backgroundColor: colors.background,
  },
  scroll: {
    flex: 1,
    minHeight: 0,
  },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    backgroundColor: colors.surface,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heading: {
    fontSize: 26,
    fontWeight: '700',
    lineHeight: 32,
    color: colors.text,
  },
  location: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  locationText: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: '600',
  },
  sub: {
    ...typography.caption,
    color: colors.textLight,
    marginTop: 2,
  },
  filters: {
    flexDirection: 'row',
    gap: 8,
    marginTop: spacing.md,
  },
  filterPill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: borderRadius.full,
    backgroundColor: colors.background,
  },
  filterPillActive: {
    backgroundColor: colors.primary,
  },
  filterText: {
    ...typography.caption,
    color: colors.textLight,
    fontWeight: '600',
  },
  filterTextActive: {
    color: colors.surface,
  },
  list: {
    padding: spacing.page,
    paddingBottom: 24,
  },
  sectionTitle: { ...typography.h3, color: colors.text, marginBottom: spacing.sm },
  pastHeading: { marginTop: spacing.xl },
  pastEvent: { opacity: 0.55 },
  emptySection: { ...typography.caption, color: colors.textLight, marginBottom: spacing.md },
  banner: {
    height: 144,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    marginBottom: spacing.lg,
    justifyContent: 'center',
  },
  bannerImage: {
    borderRadius: borderRadius.lg,
  },
  bannerOverlay: {
    paddingHorizontal: 20,
    backgroundColor: 'rgba(23,32,51,0.4)',
    height: '100%',
    justifyContent: 'center',
  },
  bannerLabel: {
    ...typography.caption,
    color: 'rgba(255,255,255,0.85)',
    fontWeight: '600',
  },
  bannerTitle: {
    ...typography.h3,
    color: colors.surface,
    marginTop: 4,
  },
});
