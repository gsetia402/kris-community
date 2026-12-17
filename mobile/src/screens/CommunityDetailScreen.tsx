import React, { useEffect, useState, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
  TouchableOpacity,
  Alert,
  Image,
  TextInput,
  LayoutChangeEvent,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { communitiesApi } from '../api/communities';
import { eventsApi } from '../api/events';
import { wishlistApi } from '../api/wishlist';
import { Button } from '../components/Button';
import { TagChip } from '../components/TagChip';
import { Avatar } from '../components/Avatar';
import { Loading } from '../components/Loading';
import { EmptyState } from '../components/EmptyState';
import { pickImage, toDataUri } from '../lib/images';
import { getEventAvailability } from '../lib/availability';
import { colors, typography, spacing, borderRadius, shadows } from '../theme';

const TABS = ['About', 'Events', 'Members', 'Posts', 'Gallery'];
const AVATAR_LIMIT = 4;

interface Props {
  communityId: string;
  onBack: () => void;
  onRequireAuth?: () => void;
  onCreateEvent: (id: string) => void;
  onEventPress: (id: string) => void;
  onEventsPress: (id: string) => void;
  onMembersPress: (id: string) => void;
}

export function CommunityDetailScreen({
  communityId,
  onBack,
  onRequireAuth,
  onCreateEvent,
  onEventPress,
  onEventsPress,
  onMembersPress,
}: Props) {
  const { user } = useAuth();
  const scrollRef = useRef<ScrollView>(null);
  const [community, setCommunity] = useState<any>(null);
  const [events, setEvents] = useState<any[]>([]);
  const [members, setMembers] = useState<any[]>([]);
  const [media, setMedia] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('About');
  const [positions, setPositions] = useState<Record<string, number>>({});
  const [tabBarHeight, setTabBarHeight] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [isWishlisted, setIsWishlisted] = useState(false);

  useEffect(() => {
    load();
  }, [communityId, user?.id]);

  async function load() {
    try {
      const [cRes, eRes, mRes, mediaRes, wishRes] = await Promise.all([
        communitiesApi.get(communityId),
        eventsApi.communityEvents(communityId),
        user ? communitiesApi.members(communityId).catch(() => ({ data: { members: [] } })) : Promise.resolve({ data: { members: [] } }),
        communitiesApi.media(communityId),
        user ? wishlistApi.list().catch(() => ({ data: { communities: [] } })) : Promise.resolve({ data: { communities: [] } }),
      ]);
      setCommunity(cRes.data.community);
      setEvents(eRes.data.events);
      setMembers(mRes.data.members);
      setMedia(mediaRes.data.media);
      setIsWishlisted((wishRes.data.communities || []).some((item: any) => item.id === communityId));
    } finally {
      setLoading(false);
    }
  }

  const onSectionLayout = useCallback((tab: string) => (e: LayoutChangeEvent) => {
    if (e && e.persist) e.persist();
    const y = e.nativeEvent?.layout?.y ?? 0;
    setPositions((prev) => ({ ...prev, [tab]: y }));
  }, []);

  function scrollToTab(tab: string) {
    setActiveTab(tab);
    const y = positions[tab];
    if (y !== undefined && scrollRef.current) {
      scrollRef.current.scrollTo({ y: Math.max(y - tabBarHeight, 0), animated: true });
    }
  }

  async function join() {
    if (!user) {
      onRequireAuth?.();
      return;
    }
    setActionLoading(true);
    try {
      await communitiesApi.join(communityId);
      await load();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.error || 'Could not join');
    } finally {
      setActionLoading(false);
    }
  }

  async function leave() {
    if (!user) {
      onRequireAuth?.();
      return;
    }
    setActionLoading(true);
    try {
      await communitiesApi.leave(communityId);
      await load();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.error || 'Could not leave');
    } finally {
      setActionLoading(false);
    }
  }

  async function toggleWishlist() {
    if (!user) {
      onRequireAuth?.();
      return;
    }
    try {
      if (isWishlisted) await wishlistApi.removeCommunity(communityId);
      else await wishlistApi.addCommunity(communityId);
      setIsWishlisted((value) => !value);
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.error || 'Could not update wishlist');
    }
  }

  async function updateImage(type: 'logoUrl' | 'coverImageUrl') {
    const picked = await pickImage({
      allowsEditing: true,
      aspect: type === 'logoUrl' ? [1, 1] : [16, 9],
      quality: 0.6,
    });
    if (!picked) return;

    setUploading(true);
    try {
      const url = toDataUri(picked);
      await communitiesApi.update(communityId, { [type]: url });
      await load();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.error || 'Could not upload image');
    } finally {
      setUploading(false);
    }
  }

  async function addGalleryImage() {
    const picked = await pickImage({ allowsEditing: false, quality: 0.6 });
    if (!picked) return;

    setUploading(true);
    try {
      const url = toDataUri(picked);
      await communitiesApi.addMedia(communityId, url);
      const mediaRes = await communitiesApi.media(communityId);
      setMedia(mediaRes.data.media);
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.error || 'Could not upload image');
    } finally {
      setUploading(false);
    }
  }

  async function removeMedia(mediaId: string) {
    Alert.alert('Remove photo', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          try {
            await communitiesApi.deleteMedia(communityId, mediaId);
            setMedia((prev) => prev.filter((m) => m.id !== mediaId));
          } catch (err: any) {
            Alert.alert('Error', err.response?.data?.error || 'Could not remove');
          }
        },
      },
    ]);
  }

  async function removeMember(targetUserId: string) {
    Alert.alert('Remove member', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          try {
            await communitiesApi.removeMember(communityId, targetUserId);
            await load();
          } catch (err: any) {
            Alert.alert('Error', err.response?.data?.error || 'Could not remove');
          }
        },
      },
    ]);
  }

  if (loading || !community) return <Loading />;

  const membershipRole = community.membership?.role;
  const isOwner = membershipRole === 'OWNER';
  const isOrganizer = membershipRole === 'ORGANIZER';
  const canManage = isOwner || isOrganizer;
  const isMember = community.isMember || membershipRole === 'MEMBER' || isOrganizer || isOwner;
  const visibleTabs = isOwner ? TABS : TABS.filter((tab) => tab !== 'Members');

  const createdAt = new Date(community.createdAt).toLocaleDateString('default', {
    month: 'short',
    year: 'numeric',
  });
  const now = Date.now();
  const upcomingEvents = events
    .filter((event) => event.startTime && new Date(event.startTime).getTime() >= now)
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
  const pastEvents = events
    .filter((event) => !event.startTime || new Date(event.startTime).getTime() < now)
    .sort((a, b) => new Date(b.startTime || 0).getTime() - new Date(a.startTime || 0).getTime());
  const displayEvents = [...upcomingEvents, ...pastEvents].slice(0, 5);

  return (
    <View style={styles.container}>
      <ScrollView
        ref={scrollRef}
        style={styles.scroll}

        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Image
            source={{ uri: community.coverImageUrl || community.logoUrl }}
            style={styles.cover}
            resizeMode="cover"
          />
          <View style={styles.coverOverlay} />

          <View style={styles.topBar}>
            <TouchableOpacity onPress={onBack} style={styles.iconBtn}>
              <Ionicons name="arrow-back" size={20} color="#fff" />
            </TouchableOpacity>
            <View style={styles.topActions}>
              <TouchableOpacity style={styles.iconBtn}>
                <Ionicons name="share-outline" size={20} color="#fff" />
              </TouchableOpacity>
              <TouchableOpacity onPress={toggleWishlist} style={[styles.iconBtn, { marginLeft: spacing.sm }]}>
                <Ionicons name={isWishlisted ? 'heart' : 'heart-outline'} size={20} color={isWishlisted ? colors.primary : '#fff'} />
              </TouchableOpacity>
              <TouchableOpacity style={[styles.iconBtn, { marginLeft: spacing.sm }]}>
                <Ionicons name="ellipsis-horizontal" size={20} color="#fff" />
              </TouchableOpacity>
            </View>
          </View>

          {isOwner && (
            <TouchableOpacity
              style={styles.editCoverBtn}
              onPress={() => updateImage('coverImageUrl')}
              disabled={uploading}
            >
              <Ionicons name="camera" size={16} color="#fff" />
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.card}>
          <View style={styles.brandRow}>
            <TouchableOpacity
              onPress={() => isOwner && updateImage('logoUrl')}
              activeOpacity={isOwner ? 0.8 : 1}
              disabled={!isOwner || uploading}
              style={styles.logoWrap}
            >
              <Image
                source={{ uri: community.logoUrl }}
                style={styles.logo}
                resizeMode="cover"
              />
              {isOwner && (
                <View style={styles.editLogoBadge}>
                  <Ionicons name="camera" size={12} color="#fff" />
                </View>
              )}
            </TouchableOpacity>

            <View style={styles.titleBlock}>
              <Text style={styles.name}>{community.name}</Text>
              {isOwner ? (
                <View style={styles.ownerBadge}>
                  <Text style={styles.ownerBadgeText}>Owner</Text>
                </View>
              ) : null}
              <View style={styles.locationRow}>
                <Ionicons name="location-outline" size={14} color={colors.textLight} />
                <Text style={styles.location}>{community.city || 'Global'}</Text>
              </View>
              <View style={styles.memberRow}>
                <View style={styles.avatars}>
                  {members.slice(0, AVATAR_LIMIT).map((m: any, i: number) => (
                    <View key={m.id} style={[styles.miniAvatarWrap, { marginLeft: i > 0 ? -12 : 0 }]}>
                      <Avatar url={m.user.avatarUrl} name={m.user.name} size={28} />
                    </View>
                  ))}
                </View>
                <Text style={styles.memberCount}>{community._count?.memberships || 0} members</Text>
              </View>
            </View>

            {isOwner ? (
              <TouchableOpacity onPress={() => onCreateEvent(communityId)} disabled={actionLoading} style={styles.ownerEventButton} activeOpacity={0.85}>
                {actionLoading ? <ActivityIndicator color="#fff" /> : <><Ionicons name="add" size={18} color="#fff" /><Text style={styles.ownerEventText}>Event</Text></>}
              </TouchableOpacity>
            ) : isMember ? (
              <Button title="Leave" variant="outline" onPress={() => Alert.alert('Leave community?', `You will leave ${community.name}.`, [{ text: 'Cancel', style: 'cancel' }, { text: 'Leave', style: 'destructive', onPress: leave }])} loading={actionLoading} style={styles.ctaBtn} />
            ) : (
              <Button title="Join" onPress={() => Alert.alert('Join community?', `Join ${community.name}?`, [{ text: 'Cancel', style: 'cancel' }, { text: 'Join', onPress: join }])} loading={actionLoading} style={styles.ctaBtn} />
            )}
          </View>

          <View style={styles.tabBar} onLayout={(e) => { if (e && e.persist) e.persist(); setTabBarHeight(e.nativeEvent?.layout?.height ?? 0); }}>
            {visibleTabs.map((tab) => (
              <TouchableOpacity
                key={tab}
                onPress={() => scrollToTab(tab)}
                style={styles.tab}
                activeOpacity={0.7}
              >
                <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>{tab}</Text>
                {activeTab === tab && <View style={styles.tabLine} />}
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.sections}>
          <View onLayout={onSectionLayout('About')}>
            <Text style={styles.sectionTitle}>About</Text>
            <Text style={styles.description}>{community.description || 'No description yet.'}</Text>

            <View style={styles.tags}>
              {community.tags?.map((t: any) => (
                <TagChip key={t.tag.id} label={t.tag.name} icon={t.tag.icon} />
              ))}
              {community.purposes?.map((p: string) => (
                <TagChip key={p} label={p} />
              ))}
            </View>

            <View style={styles.metaList}>
              <View style={styles.metaItem}>
                <Ionicons name="location-outline" size={18} color={colors.primary} />
                <Text style={styles.metaText}>{community.city || 'Location not set'}</Text>
              </View>
              <View style={styles.metaItem}>
                <Ionicons name="earth-outline" size={18} color={colors.primary} />
                <Text style={styles.metaText}>{community.isPublic ? 'Open to all' : 'Private'}</Text>
              </View>
              <View style={styles.metaItem}>
                <Ionicons name="calendar-outline" size={18} color={colors.primary} />
                <Text style={styles.metaText}>Created {createdAt}</Text>
              </View>
            </View>
          </View>

          <View onLayout={onSectionLayout('Events')}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Events</Text>
              <TouchableOpacity onPress={() => onEventsPress(communityId)}>
                <Text style={styles.seeAll}>See all <Ionicons name="chevron-forward" size={12} color={colors.primary} /></Text>
              </TouchableOpacity>
            </View>
            {displayEvents.length === 0 ? (
              <EmptyState title="No events yet" message={canManage ? 'Create the first event.' : 'Check back soon.'} />
            ) : (
              displayEvents.map((event: any) => {
                const isPast = !event.startTime || new Date(event.startTime).getTime() < now;
                const availability = getEventAvailability(event);
                const availabilityColor =
                  availability.tone === 'soldOut'
                    ? '#DC2626'
                    : availability.tone === 'fillingFast'
                      ? '#B45309'
                      : colors.textLight;
                return (
                  <TouchableOpacity
                    key={event.id}
                    activeOpacity={0.9}
                    onPress={() => onEventPress(event.id)}
                    style={[styles.eventRow, isPast && styles.pastEventRow]}
                  >
                    {event.coverImageUrl ? (
                      <Image source={{ uri: event.coverImageUrl }} style={styles.eventThumb} />
                    ) : (
                      <View style={[styles.eventThumb, styles.eventThumbFallback]}><Text style={styles.eventEmoji}>🎉</Text></View>
                    )}
                    <View style={styles.eventBody}>
                      <Text style={styles.eventTitle} numberOfLines={1}>{event.title}</Text>
                      <View style={styles.eventMeta}>
                        <Ionicons name="calendar-outline" size={12} color={colors.textLight} />
                        <Text style={styles.eventMetaText}>{event.startTime ? new Date(event.startTime).toLocaleDateString('default', { weekday: 'short', day: 'numeric', month: 'short' }) : 'TBA'}{' • '}{event.startTime ? new Date(event.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}</Text>
                      </View>
                      <View style={styles.eventMeta}>
                        <Ionicons name="location-outline" size={12} color={colors.textLight} />
                        <Text style={styles.eventMetaText} numberOfLines={1}>{event.location || 'TBD'}</Text>
                      </View>
                      <View style={styles.eventGoing}>
                        <Text style={[styles.eventGoingText, { color: availabilityColor, fontWeight: availability.tone === 'normal' ? '500' : '700' }]}>
                          {availability.label}
                        </Text>
                      </View>
                    </View>
                    <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
                  </TouchableOpacity>
                );
              })
            )}
          </View>

          {isOwner ? (
            <View onLayout={onSectionLayout('Members')}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Members</Text>
                {members.length > 0 ? (
                  <TouchableOpacity onPress={() => onMembersPress(communityId)}>
                    <Text style={styles.seeAll}>See all</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
              {members.length === 0 ? (
                <EmptyState title="No members yet" message="Be the first to join." />
              ) : (
                members.slice(0, AVATAR_LIMIT).map((m: any) => (
                  <View key={m.id} style={styles.memberItem}>
                    <View style={styles.memberItemInfo}>
                      <Avatar url={m.user.avatarUrl} name={m.user.name} size={44} />
                      <View style={styles.memberItemText}>
                        <Text style={styles.memberItemName}>{m.user.name}</Text>
                        <Text style={styles.memberItemRole}>{m.role}</Text>
                      </View>
                    </View>
                  </View>
                ))
              )}
            </View>
          ) : null}

          <View onLayout={onSectionLayout('Posts')}>
            <Text style={styles.sectionTitle}>Posts</Text>
            <EmptyState title="Posts coming soon" message="Community posts will appear here." />
          </View>

          <View onLayout={onSectionLayout('Gallery')}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Gallery</Text>
              {canManage && (
                <TouchableOpacity onPress={addGalleryImage} disabled={uploading}>
                  <Text style={styles.seeAll}>+ Add photo</Text>
                </TouchableOpacity>
              )}
            </View>
            {media.length === 0 ? (
              <EmptyState title="No photos yet" message="Community photos will appear here." />
            ) : (
              <View style={styles.gallery}>
                {canManage && (
                  <TouchableOpacity onPress={addGalleryImage} disabled={uploading} style={styles.addPhotoTile}>
                    <Ionicons name="camera" size={24} color={colors.primary} />
                    <Text style={styles.addPhotoText}>Add</Text>
                  </TouchableOpacity>
                )}
                {media.map((m: any) => (
                  <TouchableOpacity key={m.id} onLongPress={() => isOwner && removeMedia(m.id)} activeOpacity={0.9}>
                    <Image source={{ uri: m.url }} style={styles.galleryThumb} />
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>

          <View style={styles.bottom} />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scroll: {
    flex: 1,
  },
  header: {
    height: 240,
    position: 'relative',
    backgroundColor: colors.primary,
  },
  cover: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    width: '100%',
    height: '100%',
  },
  coverOverlay: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.25)',
  },
  topBar: {
    position: 'absolute',
    top: 44,
    left: spacing.page,
    right: spacing.page,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    zIndex: 10,
  },
  topActions: {
    flexDirection: 'row',
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  editCoverBtn: {
    position: 'absolute',
    top: 190,
    right: spacing.page,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(0,0,0,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoWrap: {
    marginTop: -44,
    width: 92,
    height: 92,
    borderRadius: 46,
    borderWidth: 4,
    borderColor: colors.card,
    backgroundColor: colors.primary,
    position: 'relative',
  },
  logo: {
    width: '100%',
    height: '100%',
    borderRadius: 46,
  },
  editLogoBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.card,
  },
  card: {
    backgroundColor: colors.card,
    borderTopLeftRadius: borderRadius.xxl,
    borderTopRightRadius: borderRadius.xxl,
    marginTop: -40,
    paddingHorizontal: spacing.page,
    paddingTop: 0,
    paddingBottom: 0,
    zIndex: 5,
    ...shadows.medium,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingBottom: spacing.md,
  },
  titleBlock: {
    flex: 1,
    minWidth: 0,
    marginHorizontal: spacing.sm,
    paddingTop: 0,
  },
  name: {
    ...typography.h2,
    color: colors.text,
  },
  ownerBadge: {
    alignSelf: 'flex-start',
    marginTop: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primaryLight,
  },
  ownerBadgeText: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: '700',
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  location: {
    ...typography.caption,
    color: colors.textLight,
    marginLeft: spacing.xs,
  },
  ctaBtn: {
    width: 104,
    minWidth: 104,
    alignSelf: 'flex-start',
    paddingHorizontal: 6,
    paddingVertical: 10,
    borderRadius: borderRadius.lg,
  },
  ownerEventButton: {
    width: 104,
    minHeight: 48,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  ownerEventText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.md,
  },
  avatars: {
    flexDirection: 'row',
  },
  miniAvatarWrap: {
    borderRadius: 14,
    borderWidth: 2,
    borderColor: colors.card,
  },
  miniAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 0,
  },
  memberCount: {
    ...typography.caption,
    color: colors.textLight,
    marginLeft: spacing.sm,
  },
  tabBar: {
    flexDirection: 'row',
    marginTop: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingBottom: spacing.md,
    position: 'relative',
  },
  tabText: {
    ...typography.caption,
    color: colors.textLight,
    fontWeight: '600',
  },
  tabTextActive: {
    color: colors.primary,
    fontWeight: '700',
  },
  tabLine: {
    position: 'absolute',
    bottom: -1,
    width: '70%',
    height: 3,
    backgroundColor: colors.primary,
    borderTopLeftRadius: 2,
    borderTopRightRadius: 2,
  },
  sections: {
    padding: spacing.page,
    paddingTop: spacing.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  seeAll: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: '700',
  },
  description: {
    ...typography.body,
    color: colors.textLight,
    lineHeight: 24,
    marginBottom: spacing.md,
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: spacing.md,
  },
  metaList: {
    marginBottom: spacing.lg,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  metaText: {
    ...typography.body,
    color: colors.text,
    marginLeft: spacing.md,
  },
  eventRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.small,
  },
  pastEventRow: { opacity: 0.52 },
  eventThumb: {
    width: 80,
    height: 80,
    borderRadius: borderRadius.md,
    backgroundColor: colors.background,
  },
  eventThumbFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  eventEmoji: {
    fontSize: 32,
  },
  eventBody: {
    flex: 1,
    marginHorizontal: spacing.md,
  },
  eventTitle: {
    ...typography.h4,
    color: colors.text,
    marginBottom: 4,
  },
  eventMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  eventMetaText: {
    ...typography.caption,
    color: colors.textLight,
    marginLeft: 4,
  },
  eventGoing: {
    marginTop: spacing.xs,
  },
  eventGoingText: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: '700',
  },
  memberItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  memberItemInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  memberItemText: {
    marginLeft: spacing.md,
  },
  memberItemName: {
    ...typography.body,
    color: colors.text,
    fontWeight: '700',
  },
  memberItemRole: {
    ...typography.caption,
    color: colors.textLight,
  },
  removeText: {
    ...typography.caption,
    color: colors.error,
    fontWeight: '700',
  },
  gallery: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  addPhotoTile: {
    width: '31%',
    aspectRatio: 1,
    borderRadius: borderRadius.md,
    backgroundColor: colors.background,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: '2%',
    marginBottom: '2%',
  },
  addPhotoText: {
    ...typography.small,
    color: colors.primary,
    marginTop: spacing.xs,
  },
  galleryThumb: {
    width: '31%',
    aspectRatio: 1,
    borderRadius: borderRadius.md,
    marginRight: '2%',
    marginBottom: '2%',
  },
  bottom: {
    height: 40,
  },
});
