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
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { communitiesApi } from '../api/communities';
import { eventsApi } from '../api/events';
import { categoriesApi, Category } from '../api/categories';
import { Loading } from '../components/Loading';
import { getEventAvailability } from '../lib/availability';
import { colors, typography, spacing, borderRadius, shadows } from '../theme';

/* ─── constants ──────────────────────────────────────────────────── */

const { width: SCREEN_W } = Dimensions.get('window');

const CATEGORY_COLORS = ['#FFF0EF', '#E6F7F7', '#FEF3C7', '#EDE9FE', '#F0FDF4', '#FFF7ED', '#EFF6FF'];

const CATEGORY_ICONS: Record<string, string> = {
  Travel: '✈️',
  Sports: '⚽',
  Photography: '📷',
  Music: '🎵',
  Volunteering: '🤝',
  Food: '🍜',
  Gaming: '🎮',
  Technology: '💻',
  Motorcycles: '🏍️',
  Social: '👥',
  Nature: '🌿',
  Fitness: '💪',
  Learning: '📚',
  Business: '💼',
};

const CATEGORY_BADGE_BG: Record<string, string> = {
  Travel: 'rgba(74, 144, 226, 0.13)',
  Sports: 'rgba(39, 174, 96, 0.13)',
  Photography: 'rgba(142, 68, 173, 0.13)',
  Music: 'rgba(155, 89, 182, 0.13)',
  Volunteering: 'rgba(39, 174, 96, 0.13)',
  Food: 'rgba(230, 126, 34, 0.13)',
  Gaming: 'rgba(52, 73, 94, 0.13)',
  Technology: 'rgba(41, 128, 185, 0.13)',
  Motorcycles: 'rgba(230, 126, 34, 0.13)',
  Social: 'rgba(44, 62, 80, 0.13)',
  Nature: 'rgba(39, 174, 96, 0.13)',
  Fitness: 'rgba(26, 188, 156, 0.13)',
};

const DUMMY_COVERS = [
  'https://picsum.photos/seed/exp1/400/200',
  'https://picsum.photos/seed/exp2/400/200',
  'https://picsum.photos/seed/exp3/400/200',
  'https://picsum.photos/seed/exp4/400/200',
  'https://picsum.photos/seed/exp5/400/200',
  'https://picsum.photos/seed/exp6/400/200',
];

const DUMMY_EVENT_COVERS = [
  'https://picsum.photos/seed/exev1/600/300',
  'https://picsum.photos/seed/exev2/600/300',
  'https://picsum.photos/seed/exev3/600/300',
  'https://picsum.photos/seed/exev4/600/300',
];

/* ─── props ──────────────────────────────────────────────────────── */

interface ExploreScreenProps {
  onCommunityPress: (id: string) => void;
  onEventPress: (id: string) => void;
  onCreate: () => void;
  onViewAllCommunities: () => void;
  onViewAllEvents: () => void;
}

/* ─── section header ─────────────────────────────────────────────── */

function SectionHeader({ title, actionLabel, onAction }: { title: string; actionLabel?: string; onAction?: () => void }) {
  return (
    <View style={s.sectionHeader}>
      <Text style={s.sectionTitle}>{title}</Text>
      {onAction && actionLabel ? (
        <TouchableOpacity onPress={onAction} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Text style={s.sectionAction}>{actionLabel}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

/* ─── hero banner ────────────────────────────────────────────────── */

function HeroBanner() {
  return (
    <View style={s.banner}>
      <Image
        source={{ uri: 'https://picsum.photos/seed/explore-hero/800/400' }}
        style={s.bannerImg}
      />
      <View style={s.bannerGradient} />
      <View style={s.bannerContent}>
        <View style={s.bannerBadge}>
          <Text style={s.bannerBadgeText}>Explore</Text>
        </View>
        <Text style={s.bannerTitle}>Find Your Next{'\n'}Community</Text>
        <Text style={s.bannerSub}>Join groups, attend events and meet{'\n'}like-minded people near you.</Text>
      </View>
    </View>
  );
}

/* ─── popular category item (circular icon) ──────────────────────── */

function CategoryItem({ item, index, onPress }: { item: Category; index: number; onPress: () => void }) {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.7} style={s.catItem}>
      <View style={[s.catCircle, { backgroundColor: CATEGORY_COLORS[index % CATEGORY_COLORS.length] }]}>
        <Text style={s.catIcon}>{item.icon || '•'}</Text>
      </View>
      <Text style={s.catLabel}>{item.name}</Text>
    </TouchableOpacity>
  );
}

/* ─── trending community card (vertical, full-width) ─────────────── */

function TrendingCard({ community, index, onPress }: { community: any; index: number; onPress: () => void }) {
  const members = community._count?.memberships || 0;
  const coverUrl = community.coverImageUrl || community.logoUrl || DUMMY_COVERS[index % DUMMY_COVERS.length];
  const tags = (community.tags || []).map((item: any) => item.tag || item).filter((tag: any) => tag?.name).slice(0, 3);
  const category = tags[0]?.name || 'Social';
  const role = community.membership?.role;
  const isOwner = role === 'OWNER' || !!community.isOwner || community.ownerId === community.currentUserId;
  const joined = isOwner || role === 'MEMBER' || role === 'ORGANIZER' || !!community.isMember;

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.9} style={s.trendCard}>
      <View style={s.trendCardInner}>
        <View style={s.trendCoverWrap}>
          <Image source={{ uri: coverUrl }} style={s.trendCover} />
          <View style={s.trendCoverGradient} />
          <View style={[s.trendCatBadge, { backgroundColor: CATEGORY_BADGE_BG[category] || 'rgba(255,255,255,0.2)' }]}>
            <Text style={s.trendCatIcon}>{CATEGORY_ICONS[category] || '👥'}</Text>
          </View>
          {(isOwner || joined) && (
            <View style={s.trendStatusBadge}>
              <Text style={s.trendStatusText}>{isOwner ? 'Owner' : 'Member'}</Text>
            </View>
          )}
          {!isOwner && !joined && (
            <View style={s.trendJoinBadge}>
              <Text style={s.trendJoinText}>Join</Text>
            </View>
          )}
        </View>
        <View style={s.trendBody}>
          <Text style={s.trendName} numberOfLines={1}>{community.name}</Text>
          <View style={s.trendMetaRow}>
            <Ionicons name="location-outline" size={13} color={colors.textMuted} />
            <Text style={s.trendMetaText} numberOfLines={1}>{community.city || 'Global'}</Text>
            <Text style={s.trendMetaDot}>·</Text>
            <Text style={s.trendMetaText}>{members} members</Text>
          </View>
          <View style={s.trendTags}>
            {tags.map((tag: any) => (
              <View key={tag.id || tag.name} style={s.trendTag}>
                <Text style={s.trendTagText}>{tag.name}</Text>
              </View>
            ))}
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

/* ─── upcoming event card (compact, horizontal scroll) ───────────── */

function UpcomingEventCard({ event, index, onPress }: { event: any; index: number; onPress: () => void }) {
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
    <TouchableOpacity onPress={onPress} activeOpacity={0.88} style={s.eventCard}>
      <View style={s.eventCardInner}>
        {/* Cover with date badge */}
        <View style={s.eventCoverWrap}>
          <Image source={{ uri: coverUrl }} style={s.eventCover} />
          {day && month ? (
            <View style={s.eventDateBadge}>
              <Text style={s.eventMonth}>{month}</Text>
              <Text style={s.eventDay}>{day}</Text>
            </View>
          ) : null}
        </View>
        {/* Content */}
        <View style={s.eventContent}>
          <Text style={s.eventTitle} numberOfLines={1}>{event.title}</Text>
          <View style={s.eventMeta}>
            <Ionicons name="calendar-outline" size={11} color={colors.textLight} />
            <Text style={s.eventMetaText}>{displayDate}</Text>
          </View>
          <View style={s.eventMeta}>
            <Ionicons name="location-outline" size={11} color={colors.textLight} />
            <Text style={s.eventMetaText} numberOfLines={1}>{event.location || 'TBD'}</Text>
          </View>
          <View style={s.eventFooter}>
            <Text style={[s.eventGoingText, { color: availabilityColor, fontWeight: availability.tone === 'normal' ? '500' : '700' }]} numberOfLines={1}>
              {availability.shortLabel}
            </Text>
            {event.type === 'PAID' ? (
              <Text style={s.eventPriceText}>{'\u20B9'}{event.price}</Text>
            ) : (
              <Text style={s.eventFreeText}>Free</Text>
            )}
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

/* ─── filtered community card (when category selected) ───────────── */

function FilteredCommunityCard({ community, index, onPress }: { community: any; index: number; onPress: () => void }) {
  return <TrendingCard community={community} index={index} onPress={onPress} />;
}

/* ─── start a new community card ─────────────────────────────────── */

function StartCommunityCard({ onPress }: { onPress: () => void }) {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.9} style={s.startCard}>
      <Image
        source={{ uri: 'https://picsum.photos/seed/start-community/800/300' }}
        style={s.startBg}
      />
      <View style={s.startOverlay} />
      <View style={s.startContent}>
        <View style={s.startIconCircle}>
          <Ionicons name="people" size={20} color={colors.primary} />
        </View>
        <Text style={s.startTitle}>Start a New Community</Text>
        <Text style={s.startSub}>Bring people together around what you love. Create events, share moments.</Text>
        <View style={s.startBtn}>
          <Ionicons name="add" size={16} color="#fff" />
          <Text style={s.startBtnText}>Create Community</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

/* ─── main screen ────────────────────────────────────────────────── */

export function ExploreScreen({
  onCommunityPress,
  onEventPress,
  onCreate,
  onViewAllCommunities,
  onViewAllEvents,
}: ExploreScreenProps) {
  const insets = useSafeAreaInsets();
  const [communities, setCommunities] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  useEffect(() => {
    categoriesApi.list().then((response) => setCategories(response.data.categories || [])).catch(() => setCategories([]));
  }, []);

  const loadData = useCallback(async () => {
    try {
      const params: Record<string, string> = { limit: '100' };
      if (search.trim()) params.search = search.trim();
      if (selectedCategory !== 'All') params.category = selectedCategory;

      const [cRes, eRes] = await Promise.all([
        communitiesApi.list(params),
        eventsApi.list({ limit: '50' }),
      ]);
      setCommunities(cRes.data.communities);
      setEvents(eRes.data.events);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [search, selectedCategory]);

  useEffect(() => { loadData(); }, [loadData]);

  /* ── derived data ── */

  const myCommunityIds = new Set(
    communities.filter((c: any) => c.isMember || !!c.membership).map((c: any) => c.id)
  );

  const trending = [...communities]
    .sort((a: any, b: any) => (b._count?.memberships || 0) - (a._count?.memberships || 0))
    .slice(0, 8);

  const filteredCommunities = selectedCategory !== 'All'
    ? communities
    : [];

  const upcoming = events
    .filter((e: any) => e.startTime && new Date(e.startTime) > new Date())
    .sort((a: any, b: any) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())
    .slice(0, 5);

  const isFiltered = selectedCategory !== 'All';
  const selectedCategoryName = categories.find((category) => category.slug === selectedCategory)?.name || selectedCategory;

  if (loading && communities.length === 0) return <Loading message="Exploring..." />;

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
          <Text style={s.heading}>Explore</Text>
          <Text style={s.sub}>Discover communities, events and people near you.</Text>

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

        {/* ── filter pills ── */}
        <View style={s.pillRow}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.hList}>
            {[{ name: 'All', slug: 'All' }, ...categories].map((category) => {
              const active = selectedCategory === category.slug;
              return (
                <TouchableOpacity
                  key={category.slug}
                  onPress={() => setSelectedCategory(category.slug)}
                  activeOpacity={0.8}
                  style={[s.pill, active && s.pillActive]}
                >
                  {'icon' in category && category.icon ? <Text style={s.pillIcon}>{category.icon}</Text> : null}
                  <Text style={[s.pillText, active && s.pillTextActive]}>{category.name}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* ── FILTERED VIEW (when category selected) ── */}
        {isFiltered ? (
          <>
            {/* Filtered communities */}
            {filteredCommunities.length > 0 ? (
              <View style={s.section}>
                <SectionHeader title={`${selectedCategoryName} Communities`} />
                <View style={s.verticalList}>
                  {filteredCommunities.map((c: any, i: number) => (
                    <FilteredCommunityCard
                      key={c.id}
                      community={c}
                      index={i}
                      onPress={() => onCommunityPress(c.id)}
                    />
                  ))}
                </View>
              </View>
            ) : (
              <View style={s.emptySection}>
                <Text style={s.emptyText}>No communities found for "{selectedCategory}"</Text>
              </View>
            )}

            {/* Filtered events */}
            {upcoming.length > 0 && (
              <View style={s.section}>
                <SectionHeader title="Upcoming Events" />
                <View style={s.verticalList}>
                  {upcoming.map((e: any, i: number) => (
                    <UpcomingEventCard key={e.id} event={e} index={i} onPress={() => onEventPress(e.id)} />
                  ))}
                </View>
              </View>
            )}
          </>
        ) : (
          <>
            {/* ── FULL EXPLORE VIEW ── */}

            {/* Hero banner */}
            <View style={s.section}>
              <HeroBanner />
            </View>

            {/* Popular Categories */}
            <View style={s.section}>
              <SectionHeader title="Popular Categories" />
              <View style={s.catGrid}>
                {categories.map((item, index) => (
                  <CategoryItem
                    key={item.id}
                    item={item}
                    index={index}
                    onPress={() => setSelectedCategory(item.slug)}
                  />
                ))}
              </View>
            </View>

            {/* Trending Communities (vertical list) */}
            {trending.length > 0 && (
              <View style={s.section}>
                <SectionHeader title="Trending Communities" actionLabel="See all" onAction={onViewAllCommunities} />
                <View style={s.verticalList}>
                  {trending.map((c: any, i: number) => (
                    <TrendingCard key={c.id} community={c} index={i} onPress={() => onCommunityPress(c.id)} />
                  ))}
                </View>
              </View>
            )}

            {/* Upcoming Events (horizontal scroll) */}
            {upcoming.length > 0 && (
              <View style={s.section}>
                <SectionHeader title="Upcoming Events" actionLabel="See all" onAction={onViewAllEvents} />
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.hList}>
                  {upcoming.map((e: any, i: number) => (
                    <UpcomingEventCard key={e.id} event={e} index={i} onPress={() => onEventPress(e.id)} />
                  ))}
                </ScrollView>
              </View>
            )}

            {/* Start a new community */}
            <View style={s.section}>
              <StartCommunityCard onPress={onCreate} />
            </View>
          </>
        )}

        <View style={s.bottom} />
      </ScrollView>
    </View>
  );
}

/* ─── styles ─────────────────────────────────────────────────────── */

const s = StyleSheet.create({
  /* layout */
  screen: { flex: 1, backgroundColor: colors.background },
  container: { flex: 1 },
  bottom: { height: 100 },

  /* header */
  header: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    backgroundColor: colors.surface,
  },
  heading: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.text,
    lineHeight: 32,
  },
  sub: {
    fontSize: 14,
    color: colors.textLight,
    marginTop: 4,
    marginBottom: 14,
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

  /* filter pills */
  pillRow: { paddingVertical: 12 },
  hList: { paddingHorizontal: 16 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: colors.card,
    marginRight: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pillActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  pillIcon: { fontSize: 13, marginRight: 4 },
  pillText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
  },
  pillTextActive: {
    color: '#fff',
  },

  /* sections */
  section: { marginBottom: 24 },
  verticalList: { paddingHorizontal: 16 },

  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
    lineHeight: 24,
  },
  sectionAction: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.primary,
  },

  /* hero banner */
  banner: {
    marginHorizontal: 16,
    height: 180,
    borderRadius: 20,
    overflow: 'hidden',
    position: 'relative',
  },
  bannerImg: {
    width: '100%',
    height: '100%',
    backgroundColor: colors.background,
  },
  bannerGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  bannerContent: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 18,
  },
  bannerBadge: {
    backgroundColor: colors.primary,
    alignSelf: 'flex-start',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 3,
    marginBottom: 8,
  },
  bannerBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#fff',
  },
  bannerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#fff',
    lineHeight: 28,
    marginBottom: 4,
  },
  bannerSub: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.9)',
    lineHeight: 18,
  },

  /* popular categories grid */
  catGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    justifyContent: 'space-between',
  },
  catItem: {
    width: (SCREEN_W - 32 - 24) / 4,
    alignItems: 'center',
    marginBottom: 16,
  },
  catCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  catIcon: {
    fontSize: 24,
  },
  catLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textLight,
    textAlign: 'center',
  },

  /* trending community card (vertical, full-width) */
  trendCard: {
    marginBottom: 12,
  },
  trendCardInner: {
    backgroundColor: colors.card,
    borderRadius: 14,
    overflow: 'hidden',
    ...shadows.card,
  },
  trendCoverWrap: {
    position: 'relative',
  },
  trendCover: {
    width: '100%',
    height: 160,
    backgroundColor: colors.background,
  },
  trendCoverGradient: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 80,
    backgroundColor: 'rgba(0,0,0,0.28)',
  },
  trendCatBadge: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.small,
  },
  trendCatIcon: { fontSize: 18 },
  trendStatusBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: colors.primaryLight,
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  trendStatusText: {
    fontSize: 10,
    lineHeight: 15,
    fontWeight: '600',
    color: colors.primary,
  },
  trendJoinBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: colors.background,
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  trendJoinText: {
    fontSize: 10,
    lineHeight: 15,
    fontWeight: '600',
    color: colors.textLight,
  },
  trendBody: { padding: 12 },
  trendName: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
    lineHeight: 22,
  },
  trendMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  trendMetaText: {
    flexShrink: 1,
    fontSize: 12,
    lineHeight: 18,
    color: colors.textMuted,
    marginLeft: 4,
  },
  trendMetaDot: {
    fontSize: 16,
    lineHeight: 18,
    color: colors.border,
    marginHorizontal: 5,
  },
  trendTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 10,
  },
  trendTag: {
    backgroundColor: colors.background,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 2,
  },
  trendTagText: {
    fontSize: 11,
    lineHeight: 16,
    color: colors.textLight,
  },

  /* upcoming event card (compact, horizontal scroll) */
  eventCard: {
    width: 220,
    marginRight: 12,
  },
  eventCardInner: {
    backgroundColor: colors.card,
    borderRadius: 14,
    overflow: 'hidden',
    ...shadows.card,
  },
  eventCoverWrap: {
    position: 'relative',
  },
  eventCover: {
    width: '100%',
    height: 110,
    backgroundColor: colors.background,
  },
  eventDateBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    width: 38,
    height: 38,
    borderRadius: 8,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.small,
  },
  eventMonth: {
    fontSize: 9,
    fontWeight: '800',
    color: colors.primary,
    textTransform: 'uppercase',
    lineHeight: 11,
  },
  eventDay: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
    lineHeight: 17,
  },
  eventContent: {
    padding: 10,
  },
  eventTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
    lineHeight: 17,
    marginBottom: 4,
  },
  eventMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  eventMetaText: {
    fontSize: 11,
    color: colors.textLight,
    marginLeft: 4,
  },
  eventFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },
  eventGoingText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.primary,
  },
  eventPriceText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
  },
  eventFreeText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.success,
  },

  /* filtered community card */
  filteredCard: {
    marginBottom: 12,
  },
  filteredCardInner: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderRadius: 14,
    overflow: 'hidden',
    ...shadows.card,
  },
  filteredCover: {
    width: 100,
    height: 100,
    backgroundColor: colors.background,
  },
  filteredBody: {
    flex: 1,
    padding: 12,
    justifyContent: 'center',
  },
  filteredRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  filteredLogo: {
    width: 28,
    height: 28,
    borderRadius: 14,
    marginRight: 8,
    backgroundColor: colors.background,
  },
  filteredLogoPlaceholder: {
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filteredLogoText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 12,
  },
  filteredInfo: {
    flex: 1,
  },
  filteredName: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    lineHeight: 18,
  },
  filteredMeta: {
    fontSize: 11,
    color: colors.textLight,
    lineHeight: 14,
  },
  filteredTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  filteredTag: {
    backgroundColor: colors.background,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginRight: 6,
    marginBottom: 2,
  },
  filteredTagText: {
    fontSize: 10,
    color: colors.textLight,
    fontWeight: '500',
  },

  /* start a new community (banner with bg image) */
  startCard: {
    marginHorizontal: 16,
    height: 200,
    borderRadius: 18,
    overflow: 'hidden',
    position: 'relative',
  },
  startBg: {
    width: '100%',
    height: '100%',
    position: 'absolute',
    backgroundColor: colors.background,
  },
  startOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(23, 32, 51, 0.65)',
  },
  startContent: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 18,
  },
  startIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  startTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
    lineHeight: 22,
    marginBottom: 4,
  },
  startSub: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.85)',
    lineHeight: 17,
    marginBottom: 12,
  },
  startBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 10,
    alignSelf: 'flex-start',
    paddingHorizontal: 20,
  },
  startBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#fff',
    marginLeft: 4,
  },

  /* empty state */
  emptySection: {
    paddingHorizontal: 16,
    paddingVertical: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: colors.textLight,
  },
});
