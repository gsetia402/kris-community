import React, { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { wishlistApi } from '../api/wishlist';
import { CommunityCard } from '../components/CommunityCard';
import { EventCard } from '../components/EventCard';
import { Loading } from '../components/Loading';
import { EmptyState } from '../components/EmptyState';
import { colors, spacing, typography } from '../theme';

interface Props {
  onBack: () => void;
  onCommunityPress: (id: string) => void;
  onEventPress: (id: string) => void;
}

export function WishlistScreen({ onBack, onCommunityPress, onEventPress }: Props) {
  const insets = useSafeAreaInsets();
  const [communities, setCommunities] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const { data } = await wishlistApi.list();
      setCommunities(data.communities || []);
      setEvents(data.events || []);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  if (loading) return <Loading message="Loading wishlist..." />;

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <TouchableOpacity onPress={onBack} style={styles.backButton}><Ionicons name="arrow-back" size={22} color={colors.text} /></TouchableOpacity>
        <Text style={styles.title}>Wishlist</Text>
        <View style={styles.headerSpacer} />
      </View>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} colors={[colors.primary]} />}
      >
        <Text style={styles.sectionTitle}>Communities</Text>
        {communities.length ? communities.map((community) => (
          <CommunityCard key={community.id} community={community} onPress={() => onCommunityPress(community.id)} />
        )) : <Text style={styles.emptyInline}>No communities saved yet.</Text>}
        <Text style={[styles.sectionTitle, styles.eventsHeading]}>Events</Text>
        {events.length ? events.map((event) => (
          <EventCard key={event.id} event={event} onPress={() => onEventPress(event.id)} compact />
        )) : <Text style={styles.emptyInline}>No events saved yet.</Text>}
        {!communities.length && !events.length ? <EmptyState title="Your wishlist is empty" message="Save communities and events to find them quickly." /> : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.page, paddingBottom: spacing.md, backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.border },
  backButton: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  title: { ...typography.h3, flex: 1, textAlign: 'center', color: colors.text },
  headerSpacer: { width: 36 },
  content: { padding: spacing.page, paddingBottom: 40 },
  sectionTitle: { ...typography.h3, color: colors.text, marginBottom: spacing.sm },
  eventsHeading: { marginTop: spacing.lg },
  emptyInline: { ...typography.caption, color: colors.textLight, marginBottom: spacing.sm },
});
