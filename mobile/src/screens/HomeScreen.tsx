import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  RefreshControl,
  TouchableOpacity,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../api/auth';
import { communitiesApi } from '../api/communities';
import { eventsApi } from '../api/events';
import { categoriesApi, Category } from '../api/categories';
import { CategoryChip } from '../components/CategoryChip';
import { Loading } from '../components/Loading';
import { Avatar } from '../components/Avatar';
import { getEventAvailability } from '../lib/availability';
import { colors, typography, spacing, borderRadius, shadows } from '../theme';

/* ─── constants ──────────────────────────────────────────────────── */

const DUMMY_COVERS = [
  'https://picsum.photos/seed/c1/400/200',
  'https://picsum.photos/seed/c2/400/200',
  'https://picsum.photos/seed/c3/400/200',
  'https://picsum.photos/seed/c4/400/200',
  'https://picsum.photos/seed/c5/400/200',
  'https://picsum.photos/seed/c6/400/200',
  'https://picsum.photos/seed/c7/400/200',
  'https://picsum.photos/seed/c8/400/200',
];

const DUMMY_EVENT_COVERS = [
  'https://picsum.photos/seed/ev1/600/300',
  'https://picsum.photos/seed/ev2/600/300',
  'https://picsum.photos/seed/ev3/600/300',
  'https://picsum.photos/seed/ev4/600/300',
  'https://picsum.photos/seed/ev5/600/300',
];

/* ─── props ──────────────────────────────────────────────────────── */

interface HomeScreenProps {
  onCommunityPress: (id: string) => void;
  onEventPress: (id: string) => void;
  onProfile: () => void;
  onCreate: () => void;
  onViewAllCommunities: () => void;
  onViewDiscover: () => void;
  onViewAllEvents: () => void;
}

/* ─── section header ─────────────────────────────────────────────── */

function SectionHeader({ title, subtitle, actionLabel, onAction }: { title: string; subtitle?: string; actionLabel?: string; onAction?: () => void }) {
  return (
    <View style={s.sectionHeader}>
      <View style={s.sectionHeadingBlock}>
        <Text style={s.sectionTitle}>{title}</Text>
        {subtitle ? <Text style={s.sectionSubtitle}>{subtitle}</Text> : null}
      </View>
      {onAction && actionLabel ? (
        <TouchableOpacity onPress={onAction} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Text style={s.sectionAction}>{actionLabel}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

/* ─── your communities card (compact) ────────────────────────────── */

function MyCommunityCard({ community, nextEvent, index, onPress }: { community: any; nextEvent?: any; index: number; onPress: () => void }) {
  const members = community._count?.memberships || 0;
  const coverUrl = community.coverImageUrl || community.logoUrl || DUMMY_COVERS[index % DUMMY_COVERS.length];
  const start = nextEvent?.startTime ? new Date(nextEvent.startTime) : null;
  const eventDate = start
    ? `${start.toLocaleDateString('default', { weekday: 'short', day: 'numeric', month: 'short' })} • ${start.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`
    : 'No upcoming event';

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.88} style={s.myCard}>
      <View style={s.myCardInner}>
        <View style={s.myCardCoverWrap}>
          <Image source={{ uri: coverUrl }} style={s.myCardCover} />
          {community.membership?.role === 'OWNER' ? (
            <View style={s.myCardOwnerBadge}><Text style={s.myCardOwnerText}>OWNER</Text></View>
          ) : null}
        </View>
        <View style={s.myCardBody}>
          <Text style={s.myCardName} numberOfLines={1}>{community.name}</Text>
          <Text style={s.myCardMeta}>{members} members</Text>
          <View style={s.myCardEvent}>
            <Text style={s.myCardEventLabel}>Next event</Text>
            <Text style={s.myCardEventName} numberOfLines={1}>{nextEvent?.title || 'No upcoming event'}</Text>
            {nextEvent ? <Text style={s.myCardEventDate} numberOfLines={1}>{eventDate}</Text> : null}
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

/* ─── upcoming from your communities (compact row) ───────────────── */

function UpcomingEventRow({ event, index, onPress }: { event: any; index: number; onPress: () => void }) {
  const start = event.startTime ? new Date(event.startTime) : null;
  const displayDate = start
    ? start.toLocaleDateString('default', { weekday: 'short', day: 'numeric', month: 'short' })
    : 'TBA';
  const availability = getEventAvailability(event);
  const coverUrl = event.coverImageUrl || DUMMY_EVENT_COVERS[index % DUMMY_EVENT_COVERS.length];
  const availabilityColor =
    availability.tone === 'soldOut'
      ? '#DC2626'
      : availability.tone === 'fillingFast'
        ? '#B45309'
        : colors.textLight;

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.88} style={s.upcomingRow}>
      <View style={s.upcomingRowInner}>
        <Image source={{ uri: coverUrl }} style={s.upcomingImg} />
        <View style={s.upcomingContent}>
          <Text style={s.upcomingTitle} numberOfLines={1}>{event.title}</Text>
          <View style={s.upcomingMeta}>
            <Ionicons name="calendar-outline" size={12} color={colors.textLight} />
            <Text style={s.upcomingMetaText}>{displayDate}</Text>
          </View>
          <View style={s.upcomingMeta}>
            <Ionicons name="location-outline" size={12} color={colors.textLight} />
            <Text style={s.upcomingMetaText} numberOfLines={1}>{event.location || 'TBD'}</Text>
          </View>
          <View style={s.upcomingFooter}>
            <Text style={[s.upcomingGoing, { color: availabilityColor, fontWeight: availability.tone === 'normal' ? '500' : '700' }]}>
              {availability.label}
            </Text>
            {event.type === 'PAID' ? (
              <Text style={s.priceBadge}>{'\u20B9'}{event.price}</Text>
            ) : (
              <Text style={s.freeBadge}>Free</Text>
            )}
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

/* ─── discover card (horizontal scroll) ──────────────────────────── */

function DiscoverCard({ community, index, onPress }: { community: any; index: number; onPress: () => void }) {
  const members = community._count?.memberships || 0;
  const coverUrl = community.coverImageUrl || community.logoUrl || DUMMY_COVERS[index % DUMMY_COVERS.length];
  const tags = community.tags?.map((t: any) => t.tag?.name).filter(Boolean).slice(0, 3) || [];
  const role = community.membership?.role;

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.88} style={s.discoverCard}>
      <View style={s.discoverCardInner}>
        <View style={s.discoverCoverWrap}>
          <Image source={{ uri: coverUrl }} style={s.discoverCover} />
          <View style={s.discoverCoverGradient} />
          <View style={s.discoverCategoryBadge}><Text style={s.discoverCategoryIcon}>✈️</Text></View>
          <View style={role ? s.discoverStatusBadge : s.discoverJoinBadge}>
            <Text style={role ? s.discoverStatusText : s.discoverJoinText}>{role ? (role === 'OWNER' ? 'Owner' : 'Member') : 'Join'}</Text>
          </View>
        </View>
        <View style={s.discoverBody}>
          <Text style={s.discoverName} numberOfLines={1}>{community.name}</Text>
          <View style={s.discoverMetaRow}>
            <Ionicons name="location-outline" size={13} color={colors.textMuted} />
            <Text style={s.discoverMetaText}>{community.city || 'Global'}</Text>
            <Text style={s.discoverMetaDot}>·</Text>
            <Text style={s.discoverMetaText}>{members} members</Text>
          </View>
          <View style={s.discoverTags}>
            {tags.map((tag: string) => (
              <View key={tag} style={s.discoverTag}>
                <Text style={s.discoverTagText}>{tag}</Text>
              </View>
            ))}
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

/* ─── happening near you event card (vertical, full width) ───────── */

function NearbyEventCard({ event, index, onPress }: { event: any; index: number; onPress: () => void }) {
  const start = event.startTime ? new Date(event.startTime) : null;
  const day = start ? start.getDate() : null;
  const month = start ? start.toLocaleString('default', { month: 'short' }).toUpperCase() : null;
  const displayDate = start
    ? start.toLocaleDateString('default', { weekday: 'short', day: 'numeric', month: 'short' })
    : 'TBA';
  const availability = getEventAvailability(event);
  const coverUrl = event.coverImageUrl || DUMMY_EVENT_COVERS[index % DUMMY_EVENT_COVERS.length];
  const availabilityColor =
    availability.tone === 'soldOut'
      ? '#DC2626'
      : availability.tone === 'fillingFast'
        ? '#B45309'
        : colors.textLight;

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.88} style={s.nearbyCard}>
      <View style={s.nearbyCardInner}>
        {/* Cover image with date badge */}
        <View style={s.nearbyCoverWrap}>
          <Image source={{ uri: coverUrl }} style={s.nearbyCover} />
          {day && month ? (
            <View style={s.nearbyDateBadge}>
              <Text style={s.nearbyMonth}>{month}</Text>
              <Text style={s.nearbyDay}>{day}</Text>
            </View>
          ) : null}
        </View>

        {/* Content */}
        <View style={s.nearbyContent}>
          <Text style={s.nearbyTitle} numberOfLines={2}>{event.title}</Text>

          {/* Host */}
          <View style={s.nearbyHost}>
            {event.community?.logoUrl ? (
              <Image source={{ uri: event.community.logoUrl }} style={s.nearbyHostLogo} />
            ) : (
              <View style={[s.nearbyHostLogo, { backgroundColor: colors.primary }]} />
            )}
            <Text style={s.nearbyHostName} numberOfLines={1}>
              {event.community?.name || 'Community'}
            </Text>
          </View>

          {/* Date & location row */}
          <View style={s.nearbyMetaRow}>
            <View style={s.nearbyMeta}>
              <Ionicons name="calendar-outline" size={13} color={colors.textLight} />
              <Text style={s.nearbyMetaText}>{displayDate}</Text>
            </View>
            <View style={s.nearbyMeta}>
              <Ionicons name="location-outline" size={13} color={colors.textLight} />
              <Text style={s.nearbyMetaText} numberOfLines={1}>{event.location || 'TBD'}</Text>
            </View>
          </View>

          {/* Footer: availability + price */}
          <View style={s.nearbyFooter}>
            <View style={s.nearbyGoingWrap}>
              <Ionicons name="ticket-outline" size={13} color={availabilityColor} />
              <Text style={[s.nearbyGoingText, { color: availabilityColor, fontWeight: availability.tone === 'normal' ? '600' : '700' }]}>
                {availability.shortLabel}
              </Text>
            </View>
            {event.type === 'PAID' ? (
              <View style={s.nearbyPriceBadge}>
                <Text style={s.nearbyPriceText}>{'\u20B9'}{event.price}</Text>
              </View>
            ) : (
              <View style={s.nearbyFreeBadge}>
                <Text style={s.nearbyFreeText}>Free</Text>
              </View>
            )}
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

/* ─── main screen ────────────────────────────────────────────────── */

export function HomeScreen({ onCommunityPress, onEventPress, onProfile, onCreate, onViewAllCommunities, onViewDiscover, onViewAllEvents }: HomeScreenProps) {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [communities, setCommunities] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [city, setCity] = useState(user?.city || 'Pune');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  useEffect(() => {
    if (user?.city) setCity(user.city);
  }, [user?.city]);

  useEffect(() => {
    categoriesApi.list().then((response) => setCategories(response.data.categories || [])).catch(() => setCategories([]));
  }, []);

  const loadData = useCallback(async () => {
    try {
      const params: Record<string, string> = { city, limit: '100' };
      if (search.trim()) params.search = search.trim();
      if (selectedCategory) params.category = selectedCategory;

      const [myResponse, discoveryResponse, nearbyResponse] = await Promise.all([
        authApi.myCommunities(),
        communitiesApi.list(params),
        eventsApi.list({ city, limit: '100' }),
      ]);
      const myCommunities = (myResponse.data.memberships || []).map((membership: any) => ({
        ...membership.community,
        isMember: true,
        membership: { role: membership.role, status: membership.status },
      }));
      const communityMap = new Map<string, any>();
      [...(discoveryResponse.data.communities || []), ...myCommunities]
        .forEach((community: any) => communityMap.set(community.id, community));
      const joinedIds = myCommunities.map((community: any) => community.id);
      const ownedCommunityResponses = await Promise.all(
        joinedIds.map((id: string) => eventsApi.communityEvents(id, { limit: '50' }))
      );
      const eventMap = new Map<string, any>();
      [...(nearbyResponse.data.events || []), ...ownedCommunityResponses.flatMap((response: any) => response.data.events || [])]
        .forEach((event: any) => eventMap.set(event.id, event));
      setCommunities(Array.from(communityMap.values()));
      setEvents(Array.from(eventMap.values()));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [search, city, selectedCategory]);

  useEffect(() => { loadData(); }, [loadData]);

  /* ── derived data ── */

  const myCommunities = communities.filter((c: any) => c.isMember || !!c.membership);
  const myCommunityIds = new Set(myCommunities.map((c: any) => c.id));
  const interestCategorySlugs = new Set(
    (user?.interests || []).map((interest: any) => interest.tag?.category?.slug).filter(Boolean)
  );
  const interestCategories = categories.filter((category) => interestCategorySlugs.has(category.slug));

  const upcomingFromMy = events
    .filter((e: any) => myCommunityIds.has(e.community?.id) && e.startTime && new Date(e.startTime) > new Date())
    .sort((a: any, b: any) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())
    .slice(0, 5);

  const discover = communities
    .filter((c: any) => !myCommunityIds.has(c.id) && !selectedCategory)
    .slice(0, 10);

  const nextEventByCommunity = new Map<string, any>();
  upcomingFromMy.forEach((event: any) => {
    if (event.community?.id && !nextEventByCommunity.has(event.community.id)) {
      nextEventByCommunity.set(event.community.id, event);
    }
  });

  const happeningNearYou = events
    .filter((e: any) => e.startTime && new Date(e.startTime) > new Date())
    .sort((a: any, b: any) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())
    .slice(0, 6);

  if (loading && communities.length === 0) return <Loading message="Loading your communities..." />;

  return (
    <View style={s.screen}>
      <ScrollView
        style={s.container}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => { setRefreshing(true); loadData(); }}
            colors={[colors.primary]}
          />
        }
      >
        {/* ── header ── */}
        <View style={[s.header, { paddingTop: insets.top + 12 }]}>
          <View style={s.topBar}>
            <View style={s.location}>
              <Ionicons name="location-sharp" size={16} color={colors.primary} />
              <Text style={s.locationText}>{city}</Text>
              <Ionicons name="chevron-down" size={14} color={colors.textLight} />
            </View>
            <View style={s.topIcons}>
              <TouchableOpacity style={s.iconBtn}>
                <Ionicons name="notifications-outline" size={22} color={colors.text} />
              </TouchableOpacity>
              <TouchableOpacity onPress={onProfile} style={s.iconBtn}>
                <Avatar url={user?.avatarUrl} name={user?.name || '?'} size={34} />
              </TouchableOpacity>
            </View>
          </View>

          <Text style={s.greeting}>Hey {user?.name?.split(' ')[0] || 'there'} {'\uD83D\uDC4B'}</Text>
          <Text style={s.sub}>Your people, your interests, your next adventure.</Text>

          <View style={s.searchBar}>
            <Ionicons name="search" size={16} color={colors.textMuted} />
            <TextInput
              style={s.searchInput}
              placeholder="Search communities, events..."
              placeholderTextColor={colors.textMuted}
              value={search}
              onChangeText={setSearch}
            />
          </View>
        </View>

        {/* ── category chips ── */}
        {interestCategories.length > 0 ? (
          <View style={s.categories}>
            <View style={s.categoryGrid}>
              {interestCategories.map((category) => (
                <View key={category.id} style={s.categoryGridItem}>
                  <CategoryChip
                    name={category.name}
                    icon={category.icon}
                    selected={selectedCategory === category.slug}
                    onPress={() => setSelectedCategory(selectedCategory === category.slug ? null : category.slug)}
                  />
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {/* ── 1. your communities ── */}
        {myCommunities.length > 0 && (
          <View style={s.section}>
            <SectionHeader title="My Communities" actionLabel="See All" onAction={onViewAllCommunities} />
            <View style={s.communityGrid}>
              {myCommunities.slice(0, 4).map((c: any, i: number) => (
                <MyCommunityCard
                  key={c.id}
                  community={c}
                  nextEvent={nextEventByCommunity.get(c.id)}
                  index={i}
                  onPress={() => onCommunityPress(c.id)}
                />
              ))}
            </View>
          </View>
        )}

        {/* ── 2. upcoming from your communities ── */}
        {upcomingFromMy.length > 0 && (
          <View style={s.section}>
            <SectionHeader title="Upcoming from My Communities" />
            <View style={s.verticalList}>
              {upcomingFromMy.map((e: any, i: number) => (
                <UpcomingEventRow key={e.id} event={e} index={i} onPress={() => onEventPress(e.id)} />
              ))}
            </View>
          </View>
        )}

        {/* ── 3. discover something new ── */}
        {discover.length > 0 && (
          <View style={s.section}>
            <SectionHeader
              title="Discover Something New"
              subtitle="Communities you might like"
              actionLabel="See all"
              onAction={onViewDiscover}
            />
            <View style={s.verticalList}>
              {discover.map((c: any, i: number) => (
                <DiscoverCard key={c.id} community={c} index={i} onPress={() => onCommunityPress(c.id)} />
              ))}
            </View>
          </View>
        )}

        {/* ── 4. happening near you ── */}
        {happeningNearYou.length > 0 && (
          <View style={s.section}>
            <SectionHeader title="Happening Near You" actionLabel="See all" onAction={onViewAllEvents} />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.hList}>
              {happeningNearYou.map((e: any, i: number) => (
                <NearbyEventCard key={e.id} event={e} index={i} onPress={() => onEventPress(e.id)} />
              ))}
            </ScrollView>
          </View>
        )}

        <View style={s.bottom} />
      </ScrollView>

      {/* FAB */}
      <TouchableOpacity style={[s.fab, { bottom: 24 }]} onPress={onCreate} activeOpacity={0.85}>
        <Ionicons name="add" size={26} color="#fff" />
      </TouchableOpacity>
    </View>
  );
}

/* ─── styles ─────────────────────────────────────────────────────── */

const s = StyleSheet.create({
  /* layout */
  screen: { flex: 1, backgroundColor: colors.background },
  container: { flex: 1 },
  bottom: { height: 100 },

  /* fab */
  fab: {
    position: 'absolute',
    right: 20,
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.medium,
  },

  /* header */
  header: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    backgroundColor: colors.surface,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  location: { flexDirection: 'row', alignItems: 'center' },
  locationText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
    marginHorizontal: 4,
  },
  topIcons: { flexDirection: 'row', alignItems: 'center' },
  iconBtn: { marginLeft: 14 },
  greeting: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.text,
    marginTop: 4,
    lineHeight: 28,
  },
  sub: {
    fontSize: 14,
    color: colors.textLight,
    marginTop: 2,
    marginBottom: 12,
    lineHeight: 20,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderRadius: 24,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: colors.text,
    marginLeft: 8,
    padding: 0,
  },

  /* categories */
  categories: { paddingVertical: 12, paddingHorizontal: 16 },
  categoryGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  categoryGridItem: { width: '48%', alignItems: 'center' },
  communityGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', paddingHorizontal: 16 },
  hList: { paddingHorizontal: 16 },

  /* sections */
  section: { marginBottom: 24 },
  verticalList: { paddingHorizontal: 16 },

  /* section header */
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  sectionHeadingBlock: { flex: 1, minWidth: 0 },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
    lineHeight: 24,
  },
  sectionSubtitle: {
    fontSize: 12,
    color: colors.textMuted,
    lineHeight: 18,
    marginTop: 2,
  },
  sectionAction: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.primary,
  },

  /* ── your communities card ── */
  myCard: {
    width: '48%',
    marginBottom: 12,
  },
  myCardInner: {
    backgroundColor: colors.card,
    borderRadius: 16,
    overflow: 'hidden',
    ...shadows.card,
  },
  myCardCoverWrap: { position: 'relative' },
  myCardCover: {
    width: '100%',
    height: 96,
    backgroundColor: colors.background,
  },
  myCardOwnerBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  myCardOwnerText: { fontSize: 9, fontWeight: '700', color: '#fff' },
  myCardBody: {
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 12,
  },
  myCardName: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    lineHeight: 18,
  },
  myCardMeta: {
    fontSize: 12,
    color: colors.textLight,
    lineHeight: 18,
  },
  myCardEvent: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    marginTop: 10,
    paddingTop: 8,
  },
  myCardEventLabel: { fontSize: 11, color: colors.textMuted, lineHeight: 16 },
  myCardEventName: { fontSize: 13, color: colors.text, fontWeight: '500', lineHeight: 18 },
  myCardEventDate: { fontSize: 11, color: colors.textLight, lineHeight: 16 },

  /* ── upcoming from communities (compact row) ── */
  upcomingRow: {
    marginBottom: 12,
  },
  upcomingRowInner: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderRadius: 16,
    overflow: 'hidden',
    ...shadows.card,
  },
  upcomingImg: {
    width: 112,
    height: 112,
    backgroundColor: colors.background,
  },
  upcomingContent: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 14,
    justifyContent: 'center',
  },
  upcomingTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
    lineHeight: 20,
    marginBottom: 4,
  },
  upcomingMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  upcomingMetaText: {
    fontSize: 13,
    color: colors.textLight,
    marginLeft: 4,
    lineHeight: 16,
  },
  upcomingFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  upcomingGoing: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.primary,
  },
  priceBadge: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
  },
  freeBadge: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.success,
  },

  /* ── discover card (full-width vertical) ── */
  discoverCard: { marginBottom: 12 },
  discoverCardInner: {
    backgroundColor: colors.card,
    borderRadius: 16,
    overflow: 'hidden',
    ...shadows.card,
  },
  discoverCoverWrap: { position: 'relative' },
  discoverCover: {
    width: '100%',
    height: 160,
    backgroundColor: colors.background,
  },
  discoverCoverGradient: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 70,
    backgroundColor: 'rgba(0,0,0,0.25)',
  },
  discoverCategoryBadge: {
    position: 'absolute',
    left: 12,
    bottom: 12,
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: 'rgba(74, 144, 226, 0.2)',
    borderWidth: 1,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  discoverCategoryIcon: { fontSize: 18 },
  discoverStatusBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    backgroundColor: colors.primaryLight,
  },
  discoverStatusText: { fontSize: 10, fontWeight: '700', color: colors.primary },
  discoverJoinBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    backgroundColor: colors.background,
  },
  discoverJoinText: { fontSize: 10, fontWeight: '600', color: colors.textLight },
  discoverBody: { padding: 12 },
  discoverName: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
    lineHeight: 22,
  },
  discoverMetaRow: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  discoverMetaText: { fontSize: 12, color: colors.textMuted, marginLeft: 4 },
  discoverMetaDot: { fontSize: 16, color: colors.border, marginHorizontal: 5 },
  discoverTags: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 10 },
  discoverTag: {
    backgroundColor: colors.background,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginRight: 6,
    marginBottom: 4,
  },
  discoverTagText: { fontSize: 10, color: colors.textLight, fontWeight: '500' },

  /* ── nearby event card (horizontal scroll) ── */
  nearbyCard: {
    width: 224,
    marginRight: 12,
  },
  nearbyCardInner: {
    backgroundColor: colors.card,
    borderRadius: 16,
    overflow: 'hidden',
    ...shadows.card,
  },
  nearbyCoverWrap: {
    position: 'relative',
  },
  nearbyCover: {
    width: '100%',
    height: 112,
    backgroundColor: colors.background,
  },
  nearbyDateBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.small,
  },
  nearbyMonth: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.primary,
    textTransform: 'uppercase',
    lineHeight: 12,
  },
  nearbyDay: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    lineHeight: 20,
  },
  nearbyContent: {
    padding: 14,
  },
  nearbyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    lineHeight: 22,
    marginBottom: 6,
  },
  nearbyHost: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  nearbyHostLogo: {
    width: 18,
    height: 18,
    borderRadius: 9,
    marginRight: 6,
    backgroundColor: colors.background,
  },
  nearbyHostName: {
    fontSize: 12,
    color: colors.textLight,
    fontWeight: '500',
    flex: 1,
  },
  nearbyMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  nearbyMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 16,
  },
  nearbyMetaText: {
    fontSize: 12,
    color: colors.textLight,
    marginLeft: 4,
  },
  nearbyFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  nearbyGoingWrap: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  nearbyGoingText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primary,
    marginLeft: 4,
  },
  nearbyPriceBadge: {
    backgroundColor: colors.primaryLight,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  nearbyPriceText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  nearbyFreeBadge: {
    backgroundColor: '#F0FDF4',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  nearbyFreeText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.success,
  },
});
