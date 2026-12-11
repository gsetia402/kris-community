import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { communitiesApi } from '../api/communities';
import { eventsApi } from '../api/events';
import { Loading } from '../components/Loading';
import { EmptyState } from '../components/EmptyState';
import { colors, typography, spacing, borderRadius, shadows } from '../theme';

const DUMMY_COVERS = [
  'https://picsum.photos/seed/comm1/400/200',
  'https://picsum.photos/seed/comm2/400/200',
  'https://picsum.photos/seed/comm3/400/200',
  'https://picsum.photos/seed/comm4/400/200',
  'https://picsum.photos/seed/comm5/400/200',
  'https://picsum.photos/seed/comm6/400/200',
];

interface AllCommunitiesScreenProps {
  onBack: () => void;
  onCommunityPress: (id: string) => void;
  showAll?: boolean;
}

function CommunityListCard({ community, index, onPress }: { community: any; index: number; onPress: () => void }) {
  const members = community._count?.memberships || 0;
  const coverUrl = community.coverImageUrl || community.logoUrl || DUMMY_COVERS[index % DUMMY_COVERS.length];
  const role = community.membership?.role || (community.isMember ? 'MEMBER' : null);
  const upcomingEvents = (community.upcomingEvents || []).filter((event: any) => event.startTime && new Date(event.startTime) > new Date());
  const nextEvent = upcomingEvents[0];
  const nextEventDate = nextEvent?.startTime
    ? new Date(nextEvent.startTime).toLocaleDateString('default', { weekday: 'short', day: 'numeric', month: 'short' })
    : null;

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.88} style={listStyles.cardWrap}>
      <View style={[listStyles.card, shadows.card]}>
        <Image source={{ uri: coverUrl }} style={listStyles.cover} />
        <View style={listStyles.content}>
          <View style={listStyles.row}>
            {community.logoUrl ? (
              <Image source={{ uri: community.logoUrl }} style={listStyles.logo} />
            ) : (
              <View style={[listStyles.logo, listStyles.logoPlaceholder]}>
                <Text style={listStyles.logoText}>{(community.name || '?')[0]}</Text>
              </View>
            )}
            <View style={listStyles.info}>
              <Text style={listStyles.name} numberOfLines={1}>{community.name}</Text>
              <Text style={listStyles.meta}>{members} members{community.city ? ` • ${community.city}` : ''}</Text>
            </View>
            {role && (
              <View style={[listStyles.badge, role === 'OWNER' ? listStyles.ownerBadge : listStyles.memberBadge]}>
                <Text style={[listStyles.badgeText, role === 'OWNER' ? listStyles.ownerText : listStyles.memberText]}>
                  {role === 'OWNER' ? 'Owner' : 'Member'}
                </Text>
              </View>
            )}
          </View>
          <View style={listStyles.eventSummary}>
            <Text style={listStyles.nextEventLabel}>Next event</Text>
            <Text style={listStyles.nextEventTitle} numberOfLines={1}>{nextEvent?.title || 'No upcoming event'}</Text>
            {nextEventDate ? <Text style={listStyles.nextEventDate}>{nextEventDate}{nextEvent.startTime ? ` • ${new Date(nextEvent.startTime).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}` : ''}</Text> : null}
            <Text style={listStyles.upcomingCount}>{upcomingEvents.length} upcoming {upcomingEvents.length === 1 ? 'event' : 'events'}</Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

export function AllCommunitiesScreen({ onBack, onCommunityPress, showAll = false }: AllCommunitiesScreenProps) {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [communities, setCommunities] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const res = await communitiesApi.list({ city: user?.city || '', limit: '200' });
      const all = res.data.communities || [];
      const visible = showAll ? all : all.filter((c: any) => c.isMember || !!c.membership);
      const withEvents = await Promise.all(visible.map(async (community: any) => {
        try {
          const eventResponse = await eventsApi.communityEvents(community.id, { limit: '50' });
          return { ...community, upcomingEvents: eventResponse.data.events || [] };
        } catch {
          return { ...community, upcomingEvents: [] };
        }
      }));
      setCommunities(withEvents);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [showAll, user?.city]);

  useEffect(() => { loadData(); }, [loadData]);

  if (loading) return <Loading message="Loading communities..." />;

  return (
    <View style={[listStyles.screen, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={listStyles.header}>
        <TouchableOpacity onPress={onBack} style={listStyles.backBtn} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={listStyles.headerTitle}>{showAll ? 'Trending Communities' : 'My Communities'}</Text>
        <View style={listStyles.backBtn} />
      </View>

      {communities.length === 0 ? (
        <EmptyState
          title="No communities yet"
          message="Join or create a community to get started."
        />
      ) : (
        <FlatList
          data={communities}
          keyExtractor={(item) => item.id}
          renderItem={({ item, index }) => (
            <CommunityListCard
              community={item}
              index={index}
              onPress={() => onCommunityPress(item.id)}
            />
          )}
          contentContainerStyle={listStyles.list}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => { setRefreshing(true); loadData(); }}
              colors={[colors.primary]}
            />
          }
        />
      )}
    </View>
  );
}

const listStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.page,
    paddingVertical: 14,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    ...typography.h4,
    color: colors.text,
  },
  list: {
    padding: spacing.page,
  },
  cardWrap: {
    marginBottom: spacing.md,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
  },
  cover: {
    width: '100%',
    height: 120,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.md,
    flexDirection: 'column',
    alignItems: 'stretch',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  logo: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: spacing.md,
    backgroundColor: colors.background,
  },
  logoPlaceholder: {
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },
  info: {
    flex: 1,
  },
  name: {
    ...typography.h4,
    color: colors.text,
    marginBottom: 2,
  },
  meta: {
    ...typography.caption,
    color: colors.textLight,
  },
  eventSummary: {
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  nextEventLabel: { ...typography.caption, color: colors.textMuted },
  nextEventTitle: { ...typography.body, color: colors.text, fontWeight: '600', marginTop: 2 },
  nextEventDate: { ...typography.caption, color: colors.textLight, marginTop: 2 },
  upcomingCount: { ...typography.caption, color: colors.primary, fontWeight: '600', marginTop: 6 },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: borderRadius.full,
    marginLeft: spacing.sm,
  },
  ownerBadge: {
    backgroundColor: '#FEF2F2',
  },
  memberBadge: {
    backgroundColor: '#F0FDF4',
  },
  badgeText: {
    ...typography.small,
    fontWeight: '600',
  },
  ownerText: {
    color: colors.error,
  },
  memberText: {
    color: colors.success,
  },
});
