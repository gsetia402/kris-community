import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
  TouchableOpacity,
  Alert,
  Image,
  Platform,
  Share,
  Modal,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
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

type TabKey = 'About' | 'Events' | 'Members' | 'Gallery';
const TABS: TabKey[] = ['About', 'Events', 'Members', 'Gallery'];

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
  const insets = useSafeAreaInsets();
  const [community, setCommunity] = useState<any>(null);
  const [events, setEvents] = useState<any[]>([]);
  const [members, setMembers] = useState<any[]>([]);
  const [media, setMedia] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<TabKey>('About');
  const [uploading, setUploading] = useState(false);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editName, setEditName] = useState('');
  const [editCity, setEditCity] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editGuidelines, setEditGuidelines] = useState('');
  const [editIsPublic, setEditIsPublic] = useState(true);
  const [editJoinType, setEditJoinType] = useState<'OPEN' | 'APPROVAL_REQUIRED'>('OPEN');
  const [editMembershipType, setEditMembershipType] = useState<'FREE' | 'PAID'>('FREE');
  const [editMembershipFee, setEditMembershipFee] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  useEffect(() => {
    load();
  }, [communityId, user?.id]);

  async function load() {
    try {
      const [cRes, eRes, mRes, mediaRes, wishRes] = await Promise.all([
        communitiesApi.get(communityId),
        eventsApi.communityEvents(communityId),
        user
          ? communitiesApi.members(communityId).catch(() => ({ data: { members: [] } }))
          : Promise.resolve({ data: { members: [] } }),
        communitiesApi.media(communityId),
        user
          ? wishlistApi.list().catch(() => ({ data: { communities: [] } }))
          : Promise.resolve({ data: { communities: [] } }),
      ]);
      setCommunity(cRes.data.community);
      setEvents(eRes.data.events || []);
      setMembers(mRes.data.members || []);
      setMedia(mediaRes.data.media || []);
      setIsWishlisted((wishRes.data.communities || []).some((item: any) => item.id === communityId));
    } finally {
      setLoading(false);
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
      Alert.alert('Error', err.response?.data?.error || 'Could not join community');
    } finally {
      setActionLoading(false);
    }
  }

  async function leave() {
    if (!user) {
      onRequireAuth?.();
      return;
    }
    Alert.alert('Leave community', `Are you sure you want to leave ${community?.name || 'this community'}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Leave',
        style: 'destructive',
        onPress: async () => {
          setActionLoading(true);
          try {
            await communitiesApi.leave(communityId);
            await load();
          } catch (err: any) {
            Alert.alert('Error', err.response?.data?.error || 'Could not leave community');
          } finally {
            setActionLoading(false);
          }
        },
      },
    ]);
  }

  async function toggleWishlist() {
    if (!user) {
      onRequireAuth?.();
      return;
    }
    try {
      if (isWishlisted) await wishlistApi.removeCommunity(communityId);
      else await wishlistApi.addCommunity(communityId);
      setIsWishlisted((v) => !v);
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.error || 'Could not update saved communities');
    }
  }

  async function shareCommunity() {
    try {
      await Share.share({
        message: `Check out ${community?.name || 'this community'} on KRIS Community!`,
      });
    } catch {
      // ignore cancelled share
    }
  }

  async function addPhoto() {
    if (!user) {
      onRequireAuth?.();
      return;
    }
    const asset = await pickImage();
    if (!asset) return;
    setUploading(true);
    try {
      await communitiesApi.addMedia(communityId, toDataUri(asset));
      await load();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.error || 'Could not upload photo');
    } finally {
      setUploading(false);
    }
  }

  if (loading || !community) return <Loading />;

  const membership = community.membership;
  const isMember = membership?.status === 'JOINED';
  const isPending = membership?.status === 'PENDING';
  const isOwner =
    membership?.role === 'OWNER' || (Boolean(user?.id) && community.ownerId === user?.id);
  const isOwnerOrOrganizer =
    isOwner || membership?.role === 'ORGANIZER';

  function openEditCommunityModal() {
    setEditName(community.name || '');
    setEditCity(community.city || '');
    setEditDescription(community.description || '');
    setEditGuidelines(community.guidelines || '');
    setEditIsPublic(community.isPublic !== false);
    setEditJoinType(community.joinType === 'APPROVAL_REQUIRED' ? 'APPROVAL_REQUIRED' : 'OPEN');
    setEditMembershipType(community.membershipType === 'PAID' ? 'PAID' : 'FREE');
    setEditMembershipFee(community.membershipFee ? String(community.membershipFee) : '');
    setEditModalVisible(true);
  }

  async function saveCommunityEdits() {
    if (!editName.trim()) {
      Alert.alert('Required', 'Community name cannot be empty.');
      return;
    }
    setSavingEdit(true);
    try {
      await communitiesApi.update(communityId, {
        name: editName.trim(),
        city: editCity.trim() || undefined,
        description: editDescription.trim() || undefined,
        guidelines: editGuidelines.trim() || undefined,
        isPublic: editIsPublic,
        joinType: editJoinType,
        membershipType: editMembershipType,
        membershipFee:
          editMembershipType === 'PAID' && editMembershipFee.trim()
            ? parseFloat(editMembershipFee.trim())
            : undefined,
      });
      setEditModalVisible(false);
      await load();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.error || 'Could not update community');
    } finally {
      setSavingEdit(false);
    }
  }

  function confirmDeleteCommunity() {
    const doDelete = async () => {
      setActionLoading(true);
      try {
        await communitiesApi.delete(communityId);
        onBack();
      } catch (err: any) {
        Alert.alert('Error', err.response?.data?.error || 'Could not delete community');
      } finally {
        setActionLoading(false);
      }
    };

    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm(`Delete "${community.name}"? This cannot be undone.`)) {
        doDelete();
      }
      return;
    }

    Alert.alert(
      'Delete Community',
      `Are you sure you want to delete "${community.name}"? All events and memberships will be removed.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: doDelete },
      ]
    );
  }

  const roleRank = (role?: string) => {
    const r = (role || '').toUpperCase();
    if (r === 'OWNER') return 0;
    if (r === 'ADMIN' || r === 'ORGANIZER') return 1;
    return 2;
  };
  const sortedMembers = [...members].sort((a: any, b: any) => roleRank(a.role) - roleRank(b.role));

  const now = Date.now();
  const getTime = (e: any) => (e.startTime ? new Date(e.startTime).getTime() : 0);
  const upcomingEvents = events
    .filter((e) => !e.startTime || new Date(e.startTime).getTime() >= now)
    .sort((a, b) => getTime(b) - getTime(a));
  const pastEvents = events
    .filter((e) => e.startTime && new Date(e.startTime).getTime() < now)
    .sort((a, b) => getTime(b) - getTime(a));
  const orderedEvents = [...upcomingEvents, ...pastEvents];
  const memberCount = community._count?.memberships ?? members.length ?? 0;
  const accessLabel =
    community.membershipType === 'PAID' && community.membershipFee
      ? `₹${community.membershipFee}`
      : 'Free';
  const joinLabel = community.joinType === 'APPROVAL' ? 'Approval' : 'Open';

  function renderEventCard(e: any) {
    const start = e.startTime ? new Date(e.startTime) : null;
    const isPastEvent = Boolean(start && start.getTime() < now);
    const month = start ? start.toLocaleString('default', { month: 'short' }).toUpperCase() : 'TBA';
    const day = start ? String(start.getDate()) : '--';
    const timeStr = start
      ? start.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      : 'Time TBA';
    const availability = getEventAvailability(e);

    return (
      <TouchableOpacity
        key={e.id}
        style={[styles.eventCard, isPastEvent && styles.eventCardPast]}
        activeOpacity={0.88}
        onPress={() => onEventPress(e.id)}
      >
        <View style={[styles.eventDateBox, isPastEvent && styles.eventDateBoxPast]}>
          <Text style={[styles.eventDateMonth, isPastEvent && styles.eventDateTextPast]}>{month}</Text>
          <Text style={[styles.eventDateDay, isPastEvent && styles.eventDateTextPast]}>{day}</Text>
        </View>
        <View style={styles.eventBody}>
          <View style={styles.eventTopRow}>
            <Text style={styles.eventTitle} numberOfLines={1}>
              {e.title}
            </Text>
            {isPastEvent ? (
              <View style={styles.pastPill}>
                <Text style={styles.pastPillText}>Past</Text>
              </View>
            ) : e.tournament ? (
              <View style={styles.tournamentPill}>
                <Text style={styles.tournamentPillText}>🏆</Text>
              </View>
            ) : null}
          </View>
          <View style={styles.eventMetaRow}>
            <Ionicons name="time-outline" size={13} color={colors.textLight} />
            <Text style={styles.eventMetaText} numberOfLines={1}>
              {timeStr}
              {e.location ? `  •  ${e.location}` : ''}
            </Text>
          </View>
          <View style={styles.eventFooterRow}>
            <View style={styles.priceBadge}>
              <Text style={styles.priceBadgeText}>
                {e.type === 'PAID' && e.price ? `₹${e.price}` : 'Free'}
              </Text>
            </View>
            <Text
              style={[
                styles.availabilityText,
                availability.tone === 'soldOut'
                  ? styles.availabilitySoldOut
                  : availability.tone === 'fillingFast'
                    ? styles.availabilityFast
                    : styles.availabilityOpen,
              ]}
            >
              {availability.label}
            </Text>
          </View>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.textLight} />
      </TouchableOpacity>
    );
  }

  return (
    <View style={styles.container}>
      <View style={[styles.actionBar, { paddingTop: Math.max(insets.top, 12) + 4 }]}>
        <TouchableOpacity onPress={onBack} style={styles.actionBarBtn} activeOpacity={0.75}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.actionBarTitle} numberOfLines={1}>
          {community.name}
        </Text>
        <View style={styles.actionBarRight}>
          {isOwner ? (
            <>
              <TouchableOpacity onPress={openEditCommunityModal} style={styles.actionBarBtn} activeOpacity={0.75}>
                <Ionicons name="create-outline" size={20} color={colors.primary} />
              </TouchableOpacity>
              <TouchableOpacity onPress={confirmDeleteCommunity} style={styles.actionBarBtn} activeOpacity={0.75}>
                <Ionicons name="trash-outline" size={20} color={colors.error} />
              </TouchableOpacity>
            </>
          ) : null}
          <TouchableOpacity onPress={toggleWishlist} style={styles.actionBarBtn} activeOpacity={0.75}>
            <Ionicons
              name={isWishlisted ? 'heart' : 'heart-outline'}
              size={20}
              color={isWishlisted ? '#FB7185' : colors.text}
            />
          </TouchableOpacity>
          <TouchableOpacity onPress={shareCommunity} style={styles.actionBarBtn} activeOpacity={0.75}>
            <Ionicons name="share-social-outline" size={20} color={colors.text} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={Platform.OS === 'web'}
      >
        {/* Hero Cover */}
        <View style={styles.heroWrap}>
          {community.coverImageUrl ? (
            <Image source={{ uri: community.coverImageUrl }} style={styles.heroImage} resizeMode="cover" />
          ) : (
            <View style={[styles.heroImage, styles.heroFallback]}>
              <Text style={styles.heroFallbackInitial}>
                {(community.name || 'K').charAt(0).toUpperCase()}
              </Text>
            </View>
          )}
          <View style={styles.heroScrim} />
        </View>

        {/* Rounded Sheet Body overlapping hero */}
        <View style={styles.sheet}>
          {/* Identity Row */}
          <View style={styles.identityRow}>
            <View style={styles.logoFrame}>
              {community.logoUrl ? (
                <Image source={{ uri: community.logoUrl }} style={styles.logoImg} />
              ) : (
                <Avatar name={community.name} size={64} />
              )}
            </View>
            <View style={styles.identityText}>
              <View style={styles.titleRow}>
                <Text style={styles.communityName} numberOfLines={2}>
                  {community.name}
                </Text>
              </View>
              <View style={styles.locationRow}>
                <Ionicons name="location-outline" size={14} color={colors.textLight} />
                <Text style={styles.locationText}>
                  {community.city || 'Community'}
                </Text>
                <View style={styles.dot} />
                <Ionicons
                  name={community.isPublic ? 'globe-outline' : 'lock-closed-outline'}
                  size={13}
                  color={colors.textLight}
                />
                <Text style={styles.locationText}>
                  {community.isPublic ? 'Public' : 'Private'}
                </Text>
              </View>
            </View>
          </View>

          {/* Quick Stats Strip */}
          <View style={styles.statsStrip}>
            <TouchableOpacity
              style={styles.statTile}
              activeOpacity={0.8}
              onPress={() => setActiveTab('Members')}
            >
              <Text style={styles.statValue}>{memberCount}</Text>
              <Text style={styles.statLabel}>Members</Text>
            </TouchableOpacity>
            <View style={styles.statDivider} />
            <TouchableOpacity
              style={styles.statTile}
              activeOpacity={0.8}
              onPress={() => setActiveTab('Events')}
            >
              <Text style={styles.statValue}>{upcomingEvents.length}</Text>
              <Text style={styles.statLabel}>Upcoming</Text>
            </TouchableOpacity>
            <View style={styles.statDivider} />
            <View style={styles.statTile}>
              <Text style={styles.statValue}>{accessLabel}</Text>
              <Text style={styles.statLabel}>{joinLabel}</Text>
            </View>
          </View>

          {/* Tags */}
          {community.tags?.length ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.tagsScroll}
            >
              {community.tags.map((t: any) => (
                <TagChip key={t.tag.id} label={t.tag.name} icon={t.tag.icon} />
              ))}
            </ScrollView>
          ) : null}

          {/* Modern Pill Segmented Tabs */}
          <View style={styles.tabTrack}>
            {TABS.map((tab) => {
              const active = activeTab === tab;
              const badge =
                tab === 'Events'
                  ? events.length
                  : tab === 'Gallery'
                    ? media.length
                    : null;
              return (
                <TouchableOpacity
                  key={tab}
                  style={[styles.tabPill, active && styles.tabPillActive]}
                  onPress={() => setActiveTab(tab)}
                  activeOpacity={0.85}
                >
                  <Text style={[styles.tabText, active && styles.tabTextActive]}>
                    {tab}
                    {badge ? ` (${badge})` : ''}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* TAB 1: ABOUT */}
          {activeTab === 'About' ? (
            <View style={styles.tabPanel}>
              <View style={styles.card}>
                <Text style={styles.cardTitle}>About this community</Text>
                <Text style={styles.bodyText}>
                  {community.description || 'Welcome to our community! Join us to discover upcoming events, tournaments, and local meetups.'}
                </Text>
              </View>

              {community.owner ? (
                <View style={styles.card}>
                  <Text style={styles.cardTitle}>Hosted by</Text>
                  <View style={styles.hostRow}>
                    <Avatar url={community.owner.avatarUrl} name={community.owner.name} size={46} />
                    <View style={styles.hostInfo}>
                      <Text style={styles.hostName}>{community.owner.name}</Text>
                      <Text style={styles.hostMeta}>
                        Community Founder{community.owner.city ? ` • ${community.owner.city}` : ''}
                      </Text>
                    </View>
                    <View style={styles.hostBadge}>
                      <Ionicons name="shield-checkmark" size={14} color={colors.primary} />
                      <Text style={styles.hostBadgeText}>Host</Text>
                    </View>
                  </View>
                </View>
              ) : null}

              {upcomingEvents.length > 0 ? (
                <View style={styles.sectionBlock}>
                  <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>Upcoming Events</Text>
                    <TouchableOpacity onPress={() => setActiveTab('Events')}>
                      <Text style={styles.sectionLink}>See all</Text>
                    </TouchableOpacity>
                  </View>
                  {upcomingEvents.slice(0, 2).map(renderEventCard)}
                </View>
              ) : null}

              {community.guidelines ? (
                <View style={styles.guidelinesCard}>
                  <View style={styles.guidelinesHeader}>
                    <Ionicons name="document-text-outline" size={18} color={colors.primary} />
                    <Text style={styles.guidelinesTitle}>Community Guidelines</Text>
                  </View>
                  <Text style={styles.bodyText}>{community.guidelines}</Text>
                </View>
              ) : null}
            </View>
          ) : null}

          {/* TAB 2: EVENTS */}
          {activeTab === 'Events' ? (
            <View style={styles.tabPanel}>
              {isOwnerOrOrganizer ? (
                <TouchableOpacity
                  style={styles.createEventBanner}
                  activeOpacity={0.85}
                  onPress={() => onCreateEvent(communityId)}
                >
                  <View style={styles.createEventIcon}>
                    <Ionicons name="add" size={20} color="#FFFFFF" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.createEventTitle}>Host a new event or tournament</Text>
                    <Text style={styles.createEventSub}>Publish directly to {community.name}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={colors.primary} />
                </TouchableOpacity>
              ) : null}

              {events.length === 0 ? (
                <EmptyState
                  title="No events yet"
                  message="Upcoming meetups and tournaments will appear here."
                />
              ) : (
                <>
                  {orderedEvents.map(renderEventCard)}
                  {orderedEvents.length > 5 ? (
                    <TouchableOpacity
                      style={styles.outlineLinkBtn}
                      onPress={() => onEventsPress(communityId)}
                    >
                      <Text style={styles.outlineLinkText}>View full schedule</Text>
                    </TouchableOpacity>
                  ) : null}
                </>
              )}
            </View>
          ) : null}

          {/* TAB 3: MEMBERS */}
          {activeTab === 'Members' ? (
            <View style={styles.tabPanel}>
              {!user ? (
                <View style={styles.guestCard}>
                  <Ionicons name="people-outline" size={32} color={colors.primary} />
                  <Text style={styles.guestTitle}>Sign in to view members</Text>
                  <Text style={styles.guestSub}>
                    Join {community.name} to connect with {memberCount} local members.
                  </Text>
                  <Button title="Sign In with Google" onPress={() => onRequireAuth?.()} />
                </View>
              ) : members.length === 0 ? (
                <EmptyState
                  title="No members yet"
                  message="Be the first to join this community."
                />
              ) : (
                <>
                  <View style={styles.card}>
                    <View style={styles.sectionHeader}>
                      <Text style={styles.cardTitle}>Members ({memberCount})</Text>
                      {isOwnerOrOrganizer ? (
                        <TouchableOpacity onPress={() => onMembersPress(communityId)}>
                          <Text style={styles.sectionLink}>View directory</Text>
                        </TouchableOpacity>
                      ) : null}
                    </View>
                    {sortedMembers.slice(0, 12).map((entry: any) => {
                      const m = entry.user || entry;
                      return (
                        <View key={entry.id || m.id} style={styles.memberRow}>
                          <Avatar url={m.avatarUrl} name={m.name} size={42} />
                          <View style={styles.memberInfo}>
                            <Text style={styles.memberName} numberOfLines={1}>
                              {m.name}
                            </Text>
                            <Text style={styles.memberMeta} numberOfLines={1}>
                              {m.city || 'Community Member'}
                            </Text>
                          </View>
                          {entry.role && entry.role !== 'MEMBER' ? (
                            <View style={styles.rolePill}>
                              <Text style={styles.rolePillText}>{entry.role}</Text>
                            </View>
                          ) : null}
                        </View>
                      );
                    })}
                  </View>
                </>
              )}
            </View>
          ) : null}

          {/* TAB 4: GALLERY */}
          {activeTab === 'Gallery' ? (
            <View style={styles.tabPanel}>
              {isMember ? (
                <TouchableOpacity
                  style={styles.uploadBtn}
                  activeOpacity={0.85}
                  onPress={addPhoto}
                  disabled={uploading}
                >
                  {uploading ? (
                    <ActivityIndicator size="small" color={colors.primary} />
                  ) : (
                    <Ionicons name="camera-outline" size={18} color={colors.primary} />
                  )}
                  <Text style={styles.uploadBtnText}>
                    {uploading ? 'Uploading photo...' : 'Add a community photo'}
                  </Text>
                </TouchableOpacity>
              ) : null}

              {media.length === 0 ? (
                <EmptyState
                  title="No photos yet"
                  message="Share moments from meetups, matches, and community events."
                />
              ) : (
                <View style={styles.galleryGrid}>
                  {media.map((item: any) => (
                    <View key={item.id} style={styles.galleryTile}>
                      <Image source={{ uri: item.url }} style={styles.galleryImg} resizeMode="cover" />
                      {item.caption ? (
                        <Text style={styles.galleryCaption} numberOfLines={1}>
                          {item.caption}
                        </Text>
                      ) : null}
                    </View>
                  ))}
                </View>
              )}
            </View>
          ) : null}
        </View>
      </ScrollView>

      {/* Sticky Bottom CTA Bar */}
      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 14) }]}>
        {isOwnerOrOrganizer ? (
          <View style={styles.footerRow}>
            <View style={styles.joinedPill}>
              <Ionicons name="checkmark-circle" size={18} color={colors.success} />
              <Text style={styles.joinedPillText}>Host</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Button
                title="+ Create Event"
                onPress={() => onCreateEvent(communityId)}
              />
            </View>
          </View>
        ) : isMember ? (
          <View style={styles.footerRow}>
            <View style={styles.joinedPill}>
              <Ionicons name="checkmark-circle" size={18} color={colors.success} />
              <Text style={styles.joinedPillText}>Joined</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Button
                title="Leave Community"
                variant="outline"
                onPress={leave}
                loading={actionLoading}
              />
            </View>
          </View>
        ) : isPending ? (
          <Button title="Join Request Pending" disabled onPress={() => {}} />
        ) : (
          <Button
            title={community.joinType === 'APPROVAL' ? 'Request to Join' : 'Join Community'}
            onPress={join}
            loading={actionLoading}
          />
        )}
      </View>
      <Modal
        visible={editModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setEditModalVisible(false)}
      >
        <View style={styles.editBackdrop}>
          <View style={[styles.editCard, { maxHeight: '85%' }]}>
            <Text style={styles.editTitle}>Edit Community</Text>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.editLabel}>Community Name *</Text>
              <TextInput
                style={styles.editInput}
                value={editName}
                onChangeText={setEditName}
                placeholder="Community name"
                placeholderTextColor={colors.textMuted}
              />
              <Text style={styles.editLabel}>City</Text>
              <TextInput
                style={styles.editInput}
                value={editCity}
                onChangeText={setEditCity}
                placeholder="City"
                placeholderTextColor={colors.textMuted}
              />
              <Text style={styles.editLabel}>Visibility</Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {[
                  { label: 'Public', val: true },
                  { label: 'Private', val: false },
                ].map((opt) => (
                  <TouchableOpacity
                    key={opt.label}
                    onPress={() => setEditIsPublic(opt.val)}
                    style={[styles.editChip, editIsPublic === opt.val && styles.editChipActive]}
                  >
                    <Text style={[styles.editChipText, editIsPublic === opt.val && styles.editChipTextActive]}>
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={styles.editLabel}>Join Type</Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {[
                  { label: 'Open', val: 'OPEN' as const },
                  { label: 'Approval Required', val: 'APPROVAL_REQUIRED' as const },
                ].map((opt) => (
                  <TouchableOpacity
                    key={opt.val}
                    onPress={() => setEditJoinType(opt.val)}
                    style={[styles.editChip, editJoinType === opt.val && styles.editChipActive]}
                  >
                    <Text style={[styles.editChipText, editJoinType === opt.val && styles.editChipTextActive]}>
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={styles.editLabel}>Membership</Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {(['FREE', 'PAID'] as const).map((m) => (
                  <TouchableOpacity
                    key={m}
                    onPress={() => setEditMembershipType(m)}
                    style={[styles.editChip, editMembershipType === m && styles.editChipActive]}
                  >
                    <Text style={[styles.editChipText, editMembershipType === m && styles.editChipTextActive]}>
                      {m === 'FREE' ? 'Free' : 'Paid'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              {editMembershipType === 'PAID' ? (
                <>
                  <Text style={styles.editLabel}>Membership Fee (₹)</Text>
                  <TextInput
                    style={styles.editInput}
                    value={editMembershipFee}
                    onChangeText={setEditMembershipFee}
                    placeholder="e.g. 500"
                    placeholderTextColor={colors.textMuted}
                    keyboardType="numeric"
                  />
                </>
              ) : null}
              <Text style={styles.editLabel}>Description</Text>
              <TextInput
                style={[styles.editInput, { height: 80, textAlignVertical: 'top', paddingTop: 10 }]}
                value={editDescription}
                onChangeText={setEditDescription}
                placeholder="About this community..."
                placeholderTextColor={colors.textMuted}
                multiline
              />
              <Text style={styles.editLabel}>Guidelines</Text>
              <TextInput
                style={[styles.editInput, { height: 68, textAlignVertical: 'top', paddingTop: 10 }]}
                value={editGuidelines}
                onChangeText={setEditGuidelines}
                placeholder="Community guidelines (optional)"
                placeholderTextColor={colors.textMuted}
                multiline
              />
            </ScrollView>
            <View style={styles.editActions}>
              <TouchableOpacity
                style={styles.editCancelBtn}
                onPress={() => setEditModalVisible(false)}
              >
                <Text style={styles.editCancelText}>Cancel</Text>
              </TouchableOpacity>
              <View style={{ flex: 1 }}>
                <Button title="Save Changes" onPress={saveCommunityEdits} loading={savingEdit} />
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    minHeight: 0,
    overflow: 'hidden',
    backgroundColor: colors.background,
  },
  scroll: {
    flex: 1,
    minHeight: 0,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 28,
  },
  heroWrap: {
    height: 230,
    position: 'relative',
    backgroundColor: '#0F172A',
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  heroFallback: {
    backgroundColor: '#1E293B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroFallbackInitial: {
    fontSize: 64,
    fontWeight: '800',
    color: 'rgba(255,255,255,0.22)',
  },
  heroScrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.32)',
  },
  topBar: {
    position: 'absolute',
    left: spacing.page,
    right: spacing.page,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topBarRight: {
    flexDirection: 'row',
    gap: 10,
  },
  circleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheet: {
    marginTop: -28,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.page,
    paddingTop: 20,
  },
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  logoFrame: {
    width: 70,
    height: 70,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    padding: 3,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.card,
  },
  logoImg: {
    width: 64,
    height: 64,
    borderRadius: 17,
  },
  identityText: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  communityName: {
    ...typography.h2,
    color: colors.text,
    fontSize: 22,
    lineHeight: 28,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
    flexWrap: 'wrap',
  },
  locationText: {
    ...typography.caption,
    color: colors.textLight,
    fontSize: 13,
  },
  dot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: colors.textLight,
    marginHorizontal: 4,
  },
  statsStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 18,
    paddingVertical: 14,
    marginTop: 18,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statTile: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.text,
  },
  statLabel: {
    fontSize: 12,
    color: colors.textLight,
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 28,
    backgroundColor: colors.border,
  },
  tagsScroll: {
    gap: 8,
    paddingTop: 14,
    paddingBottom: 2,
  },
  tabTrack: {
    flexDirection: 'row',
    backgroundColor: '#E9EEF4',
    borderRadius: 999,
    padding: 4,
    marginTop: 18,
  },
  tabPill: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabPillActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  tabText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  tabTextActive: {
    color: colors.primary,
  },
  tabPanel: {
    marginTop: 16,
    gap: 14,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardTitle: {
    ...typography.h4,
    color: colors.text,
    marginBottom: 8,
  },
  bodyText: {
    ...typography.body,
    color: '#334155',
    lineHeight: 22,
  },
  hostRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  hostInfo: {
    flex: 1,
  },
  hostName: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  hostMeta: {
    fontSize: 12,
    color: colors.textLight,
    marginTop: 2,
  },
  hostBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  hostBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
  },
  sectionBlock: {
    gap: 10,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  sectionTitle: {
    ...typography.h4,
    color: colors.text,
  },
  sectionLink: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.primary,
  },
  eventCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 12,
    gap: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  eventCardPast: {
    opacity: 0.55,
  },
  eventDateBox: {
    width: 52,
    height: 56,
    borderRadius: 14,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eventDateBoxPast: {
    backgroundColor: '#E2E8F0',
  },
  eventDateTextPast: {
    color: '#64748B',
  },
  pastPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: '#E2E8F0',
  },
  pastPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#475569',
  },
  eventDateMonth: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.primary,
    letterSpacing: 0.5,
  },
  eventDateDay: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.primary,
    marginTop: 1,
  },
  eventBody: {
    flex: 1,
  },
  eventTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  eventTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  tournamentPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: '#FEF3C7',
  },
  tournamentPillText: {
    fontSize: 11,
  },
  eventMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  eventMetaText: {
    flex: 1,
    fontSize: 12,
    color: colors.textLight,
  },
  eventFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 6,
  },
  priceBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: '#F1F5F9',
  },
  priceBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.text,
  },
  availabilityText: {
    fontSize: 11,
    fontWeight: '700',
  },
  availabilityOpen: {
    color: colors.success,
  },
  availabilityFast: {
    color: '#B45309',
  },
  availabilitySoldOut: {
    color: colors.error,
  },
  guidelinesCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  guidelinesHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  guidelinesTitle: {
    ...typography.h4,
    color: colors.text,
  },
  createEventBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.primaryLight,
    borderRadius: 16,
    padding: 14,
  },
  createEventIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  createEventTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primary,
  },
  createEventSub: {
    fontSize: 12,
    color: '#475569',
    marginTop: 1,
  },
  outlineLinkBtn: {
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  outlineLinkText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary,
  },
  guestCard: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 24,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 8,
  },
  guestTitle: {
    ...typography.h4,
    color: colors.text,
    marginTop: 4,
  },
  guestSub: {
    fontSize: 13,
    color: colors.textLight,
    textAlign: 'center',
    marginBottom: 8,
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  memberInfo: {
    flex: 1,
  },
  memberName: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  memberMeta: {
    fontSize: 12,
    color: colors.textLight,
    marginTop: 2,
  },
  rolePill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: colors.primaryLight,
  },
  rolePillText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.primary,
  },
  uploadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 14,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  uploadBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary,
  },
  galleryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  galleryTile: {
    width: '48%',
    backgroundColor: colors.surface,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
  },
  galleryImg: {
    width: '100%',
    height: 140,
  },
  galleryCaption: {
    fontSize: 12,
    color: colors.textLight,
    padding: 8,
  },
  footer: {
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingHorizontal: spacing.page,
    paddingTop: 12,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  joinedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: '#ECFDF5',
  },
  joinedPillText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.success,
  },
  deleteCircleBtn: {
    backgroundColor: 'rgba(220, 38, 38, 0.85)',
  },
  editBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    padding: spacing.page,
  },
  editCard: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 20,
  },
  editTitle: {
    ...typography.h3,
    color: colors.text,
    marginBottom: 10,
  },
  editLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textLight,
    marginBottom: 4,
    marginTop: 10,
  },
  editInput: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
    fontSize: 14,
    color: colors.text,
    backgroundColor: colors.background,
  },
  editActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 18,
  },
  editCancelBtn: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  editCancelText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textLight,
  },
  actionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.page,
    paddingBottom: 10,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  actionBarTitle: {
    ...typography.h4,
    flex: 1,
    color: colors.text,
    marginHorizontal: 10,
  },
  actionBarRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  actionBarBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  editChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  editChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  editChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
  },
  editChipTextActive: {
    color: '#FFFFFF',
  },
});
