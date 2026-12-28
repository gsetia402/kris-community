import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  Alert,
  Platform,
  Linking,
  Modal,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { eventsApi } from '../api/events';
import { communitiesApi } from '../api/communities';
import { wishlistApi } from '../api/wishlist';
import { tournamentsApi, RegisterTournamentEntryInput } from '../api/tournaments';
import { Button } from '../components/Button';
import { TagChip } from '../components/TagChip';
import { Loading } from '../components/Loading';
import { Avatar } from '../components/Avatar';
import { TournamentSection } from '../components/TournamentSection';
import { WithdrawModal } from '../components/WithdrawModal';
import { getEventAvailability } from '../lib/availability';
import { colors, typography, spacing, borderRadius, shadows } from '../theme';

interface Props {
  eventId: string;
  onBack: () => void;
  onRequireAuth?: () => void;
  onCommunityPress: (id: string) => void;
  onMembersPress: (eventId: string) => void;
}

export function EventDetailScreen({ eventId, onBack, onRequireAuth, onCommunityPress, onMembersPress }: Props) {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [event, setEvent] = useState<any>(null);
  const [tournament, setTournament] = useState<any>(null);
  const [registerModalVisible, setRegisterModalVisible] = useState(false);
  const [guestRegisterMode, setGuestRegisterMode] = useState(false);
  const [withdrawModalVisible, setWithdrawModalVisible] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editStartTime, setEditStartTime] = useState('');
  const [editEndTime, setEditEndTime] = useState('');
  const [editLocation, setEditLocation] = useState('');
  const [editType, setEditType] = useState<'FREE' | 'PAID'>('FREE');
  const [editPrice, setEditPrice] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editMaxAttendees, setEditMaxAttendees] = useState('');
  const [editPrizePool, setEditPrizePool] = useState('');
  const [editRules, setEditRules] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [coHostBusyId, setCoHostBusyId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [isWishlisted, setIsWishlisted] = useState(false);

  useEffect(() => {
    load();
  }, [eventId, user?.id]);

  async function load() {
    try {
      const [{ data }, wishlistResponse] = await Promise.all([
        eventsApi.get(eventId),
        user ? wishlistApi.list().catch(() => ({ data: { events: [] } })) : Promise.resolve({ data: { events: [] } }),
      ]);
      setEvent(data.event);
      setIsWishlisted((wishlistResponse.data.events || []).some((item: any) => item.id === eventId));
      if (data.event?.tournament) {
        const tRes = await tournamentsApi.getByEvent(eventId);
        setTournament(tRes.data.tournament);
      } else {
        setTournament(null);
      }
    } finally {
      setLoading(false);
    }
  }

  function openDirections() {
    const dest =
      event?.latitude && event?.longitude
        ? `${event.latitude},${event.longitude}`
        : encodeURIComponent(event?.location || '');
    if (!dest) {
      Alert.alert('Location unavailable', 'No location has been set for this event.');
      return;
    }
    const url = `https://www.google.com/maps/dir/?api=1&destination=${dest}`;
    Linking.openURL(url).catch(() => Alert.alert('Directions', event?.location || 'Unable to open maps'));
  }

  function openEditEventModal() {
    if (!event) return;
    const s = event.startTime ? new Date(event.startTime) : null;
    const e = event.endTime ? new Date(event.endTime) : null;
    const pad = (n: number) => String(n).padStart(2, '0');
    setEditTitle(event.title || '');
    setEditDate(s ? `${s.getFullYear()}-${pad(s.getMonth() + 1)}-${pad(s.getDate())}` : '');
    setEditStartTime(s ? `${pad(s.getHours())}:${pad(s.getMinutes())}` : '');
    setEditEndTime(e ? `${pad(e.getHours())}:${pad(e.getMinutes())}` : '');
    setEditLocation(event.location || '');
    setEditType(event.type === 'PAID' ? 'PAID' : 'FREE');
    setEditPrice(event.price ? String(event.price) : '');
    setEditDescription(event.description || '');
    setEditMaxAttendees(event.maxAttendees ? String(event.maxAttendees) : '');
    setEditPrizePool(tournament?.prizePool || '');
    setEditRules(tournament?.rules || '');
    setEditModalVisible(true);
  }

  async function saveEventEdits() {
    if (!editTitle.trim()) {
      Alert.alert('Required', 'Event title cannot be empty.');
      return;
    }
    setSavingEdit(true);
    try {
      const parsedMax = editMaxAttendees.trim() ? parseInt(editMaxAttendees.trim(), 10) : undefined;
      const buildIso = (dateStr: string, timeStr: string) => {
        if (!dateStr.trim()) return undefined;
        const t = timeStr.trim() || '09:00';
        const d = new Date(`${dateStr.trim()}T${t}:00`);
        return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
      };
      const nextStart = buildIso(editDate, editStartTime);
      const nextEnd = buildIso(editDate, editEndTime);

      await eventsApi.update(eventId, {
        title: editTitle.trim(),
        location: editLocation.trim() || undefined,
        description: editDescription.trim() || undefined,
        type: editType,
        price: editType === 'PAID' ? parseFloat(editPrice) || 0 : 0,
        currency: 'INR',
        ...(nextStart ? { startTime: nextStart } : {}),
        ...(nextEnd ? { endTime: nextEnd } : {}),
        ...(parsedMax && !Number.isNaN(parsedMax) ? { maxAttendees: parsedMax } : {}),
        ...(tournament
          ? {
              tournament: {
                sport: tournament.sport,
                entryType: tournament.entryType,
                maxEntries: parsedMax && parsedMax >= 2 ? parsedMax : tournament.maxEntries,
                prizePool: editPrizePool.trim() || undefined,
                rules: editRules.trim() || undefined,
              },
            }
          : {}),
      });
      setEditModalVisible(false);
      await load();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.error || 'Could not update event');
    } finally {
      setSavingEdit(false);
    }
  }

  function confirmDeleteEvent() {
    const doDelete = async () => {
      setActionLoading(true);
      try {
        await eventsApi.delete(eventId);
        onBack();
      } catch (err: any) {
        Alert.alert('Error', err.response?.data?.error || 'Could not delete event');
      } finally {
        setActionLoading(false);
      }
    };

    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm(`Delete "${event?.title}"? This cannot be undone.`)) {
        doDelete();
      }
      return;
    }

    Alert.alert(
      tournament ? 'Delete Tournament' : 'Delete Event',
      `Are you sure you want to delete "${event?.title}"? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: doDelete },
      ]
    );
  }

  async function toggleWishlist() {
    if (!user) {
      onRequireAuth?.();
      return;
    }
    try {
      if (isWishlisted) await wishlistApi.removeEvent(eventId);
      else await wishlistApi.addEvent(eventId);
      setIsWishlisted((value) => !value);
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.error || 'Could not update wishlist');
    }
  }

  async function completeRegistration() {
    if (!user) {
      onRequireAuth?.();
      return;
    }
    setActionLoading(true);
    try {
      await eventsApi.register(eventId);
      await load();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.error || 'Could not register');
    } finally {
      setActionLoading(false);
    }
  }

  function register() {
    if (!user) {
      onRequireAuth?.();
      return;
    }
    if (event.community?.membership) {
      completeRegistration();
      return;
    }

    Alert.alert(
      'Join community first',
      `You need to join ${event.community?.name || 'this community'} before registering for its event. Join now?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Join & Register',
          onPress: async () => {
            setActionLoading(true);
            try {
              await communitiesApi.join(event.community.id);
              await eventsApi.register(eventId);
              await load();
            } catch (err: any) {
              Alert.alert('Error', err.response?.data?.error || 'Could not join community and register');
            } finally {
              setActionLoading(false);
            }
          },
        },
      ],
    );
  }

  async function cancelWithReason(reason: string) {
    setActionLoading(true);
    try {
      await eventsApi.cancel(eventId, reason);
      setWithdrawModalVisible(false);
      await load();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.error || 'Could not withdraw from event');
    } finally {
      setActionLoading(false);
    }
  }

  async function toggleCoHost(targetUserId: string, nextIsCoHost: boolean) {
    setCoHostBusyId(targetUserId);
    try {
      await eventsApi.setCoHost(eventId, targetUserId, nextIsCoHost);
      await load();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.error || 'Could not update co-host status');
    } finally {
      setCoHostBusyId(null);
    }
  }

  async function submitTournamentEntry(payload: RegisterTournamentEntryInput) {
    if (!tournament) return;
    setActionLoading(true);
    try {
      if (!payload.isGuestEntry && !event.community?.membership) {
        await communitiesApi.join(event.community.id);
      }
      const { data } = await tournamentsApi.registerEntry(tournament.id, payload);
      setTournament(data.tournament);
      setRegisterModalVisible(false);
      setGuestRegisterMode(false);
      await load();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.error || 'Could not register for tournament');
    } finally {
      setActionLoading(false);
    }
  }

  function handleTournamentRegister() {
    if (!user) {
      onRequireAuth?.();
      return;
    }
    if (!tournament) return;
    setGuestRegisterMode(false);
    setRegisterModalVisible(true);
  }

  function handleGuestTournamentRegister() {
    if (!user) {
      onRequireAuth?.();
      return;
    }
    if (!tournament) return;
    setGuestRegisterMode(true);
    setRegisterModalVisible(true);
  }

  async function handleTournamentWithdraw(reason: string) {
    if (!tournament) return;
    setActionLoading(true);
    try {
      const { data } = await tournamentsApi.withdraw(tournament.id, reason);
      setTournament(data.tournament);
      setWithdrawModalVisible(false);
      await load();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.error || 'Could not withdraw entry');
    } finally {
      setActionLoading(false);
    }
  }

  if (loading || !event) return <Loading />;

  const start = event.startTime ? new Date(event.startTime) : null;
  const end = event.endTime ? new Date(event.endTime) : null;
  const day = start ? start.getDate() : null;
  const month = start ? start.toLocaleString('default', { month: 'short' }) : null;
  const availability = getEventAvailability(event);
  const capacity = availability.capacity;
  const booked = availability.booked;
  const isFull = availability.isSoldOut;
  const isHost = Boolean(
    event.isHost ||
      event.community?.membership?.role === 'OWNER' ||
      (user?.id && event.createdById === user.id)
  );
  const canManageEvent = Boolean(isHost || event.isCoHost);
  const isPast = !!(start && start.getTime() < Date.now());
  const registrations = canManageEvent ? (event.registrations || []) : [];
  const coHosts = event.coHosts || [];

  return (
    <View style={styles.container}>
      <View style={[styles.actionBar, { paddingTop: Math.max(insets.top, 12) + 4 }]}>
        <TouchableOpacity onPress={onBack} style={styles.actionBarBtn} activeOpacity={0.75}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.actionBarTitle} numberOfLines={1}>
          {tournament ? 'Tournament Details' : 'Event Details'}
        </Text>
        <View style={styles.actionBarRight}>
          {isHost ? (
            <>
              <TouchableOpacity onPress={openEditEventModal} style={styles.actionBarBtn} activeOpacity={0.75}>
                <Ionicons name="create-outline" size={20} color={colors.primary} />
              </TouchableOpacity>
              <TouchableOpacity onPress={confirmDeleteEvent} style={styles.actionBarBtn} activeOpacity={0.75}>
                <Ionicons name="trash-outline" size={20} color={colors.error} />
              </TouchableOpacity>
            </>
          ) : null}
          <TouchableOpacity onPress={toggleWishlist} style={styles.actionBarBtn} activeOpacity={0.75}>
            <Ionicons name={isWishlisted ? 'heart' : 'heart-outline'} size={20} color={isWishlisted ? colors.primary : colors.text} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={Platform.OS === 'web'}
      >
        <View style={styles.coverWrap}>
          {event.coverImageUrl ? (
            <Image source={{ uri: event.coverImageUrl }} style={styles.cover} resizeMode="cover" />
          ) : (
            <View style={[styles.cover, styles.coverFallback]}>
              <Text style={styles.coverEmoji}>🎉</Text>
            </View>
          )}
          {day && month ? (
            <View style={styles.dateBadge}>
              <Text style={styles.dateMonth}>{month}</Text>
              <Text style={styles.dateDay}>{day}</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.content}>
          <View style={styles.badgeRow}>
            <View style={[styles.badge, event.type === 'PAID' ? styles.paidBadge : styles.freeBadge]}>
              <Text style={[styles.badgeText, event.type === 'PAID' ? styles.paidText : null]}>
                {event.type === 'PAID' ? `₹${event.price}` : 'Free'}
              </Text>
            </View>
            {tournament ? (
              <View style={[styles.badge, styles.tournamentBadge]}>
                <Text style={styles.tournamentBadgeText}>🏆 {tournament.sport} Tournament</Text>
              </View>
            ) : null}
            {event.status !== 'PUBLISHED' ? (
              <View style={styles.statusBadge}>
                <Text style={styles.statusText}>{event.status}</Text>
              </View>
            ) : null}
          </View>

          <Text style={styles.title}>{event.title}</Text>

          {tournament ? (
            <TournamentSection
              tournament={tournament}
              onUpdated={setTournament}
              registerModalVisible={registerModalVisible}
              isGuestRegistration={guestRegisterMode}
              onOpenGuestRegisterModal={canManageEvent ? handleGuestTournamentRegister : undefined}
              onCloseRegisterModal={() => {
                setRegisterModalVisible(false);
                setGuestRegisterMode(false);
              }}
              onSubmitRegistration={submitTournamentEntry}
              registerLoading={actionLoading}
            />
          ) : null}

          <View style={styles.meta}>
            <View style={styles.metaItem}>
              <Text style={styles.metaIcon}>🕒</Text>
              <View>
                <Text style={styles.metaLabel}>Date & Time</Text>
                <Text style={styles.metaValue}>
                  {start ? start.toLocaleString('default', { weekday: 'long', day: 'numeric', month: 'long' }) : 'TBA'}
                </Text>
                {start && end ? (
                  <Text style={styles.metaSub}>
                    {start.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} – {end.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </Text>
                ) : null}
              </View>
            </View>

            <View style={styles.metaItem}>
              <Text style={styles.metaIcon}>📍</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.metaLabel}>Location</Text>
                <Text style={styles.metaValue}>{event.location || 'To be announced'}</Text>
              </View>
              {event.location || (event.latitude && event.longitude) ? (
                <TouchableOpacity
                  style={styles.goButton}
                  onPress={openDirections}
                  activeOpacity={0.85}
                >
                  <Ionicons name="navigate" size={14} color="#FFFFFF" />
                  <Text style={styles.goButtonText}>Go</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          </View>

          {canManageEvent ? (
            <View style={styles.capacity}>
              <View style={styles.capacityRow}>
                <Text style={styles.capacityText}>{booked} registered{capacity ? ` of ${capacity}` : ''}</Text>
                <Text
                  style={[
                    styles.spots,
                    {
                      color:
                        availability.tone === 'soldOut'
                          ? colors.error
                          : availability.tone === 'fillingFast'
                            ? '#B45309'
                            : colors.success,
                    },
                  ]}
                >
                  {availability.label}
                </Text>
              </View>
              {capacity ? (
                <View style={styles.capacityBar}>
                  <View style={[styles.capacityFill, { width: `${Math.min(booked / capacity, 1) * 100}%` }]} />
                </View>
              ) : null}
              {registrations.length > 0 || (tournament?.entries?.length || 0) > 0 ? (
                <View style={styles.attendeePreview}>
                  <View style={styles.attendeeAvatars}>
                    {registrations.slice(0, 3).map((registration: any, index: number) => (
                      <View key={registration.id} style={[styles.attendeeAvatar, { marginLeft: index ? -8 : 0 }]}>
                        <Avatar url={registration.user.avatarUrl} name={registration.user.name} size={28} />
                      </View>
                    ))}
                  </View>
                  <TouchableOpacity onPress={() => onMembersPress(eventId)}>
                    <Text style={styles.seeMembers}>
                      {tournament ? `See all entries (${tournament.entries?.length || 0})` : 'See all members'}
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : null}
            </View>
          ) : null}

          {coHosts.length > 0 ? (
            <View style={styles.block}>
              <Text style={styles.sectionTitle}>Event Co-Hosts</Text>
              <View style={styles.coHostList}>
                {coHosts.map((coHost: any) => (
                  <View key={coHost.id} style={styles.coHostChip}>
                    <Avatar url={coHost.avatarUrl} name={coHost.name} size={28} />
                    <Text style={styles.coHostChipName}>{coHost.name}</Text>
                    <View style={styles.coHostBadge}>
                      <Text style={styles.coHostBadgeText}>Co-Host</Text>
                    </View>
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          {isHost && registrations.length > 0 ? (
            <View style={styles.block}>
              <View style={styles.coHostHeaderRow}>
                <Text style={styles.sectionTitle}>Manage Co-Hosts</Text>
                <TouchableOpacity onPress={() => onMembersPress(eventId)}>
                  <Text style={styles.seeMembers}>All ({registrations.length})</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.coHostManageCard}>
                {registrations.slice(0, 8).map((reg: any) => {
                  const member = reg.user;
                  const isSelf = member.id === user?.id;
                  const busy = coHostBusyId === member.id;
                  return (
                    <View key={reg.id} style={styles.coHostManageRow}>
                      <Avatar url={member.avatarUrl} name={member.name} size={38} />
                      <View style={styles.coHostManageInfo}>
                        <View style={styles.coHostNameRow}>
                          <Text style={styles.coHostManageName} numberOfLines={1}>
                            {member.name}
                          </Text>
                          {reg.isCoHost ? (
                            <View style={styles.coHostBadge}>
                              <Text style={styles.coHostBadgeText}>Co-Host</Text>
                            </View>
                          ) : null}
                        </View>
                        <Text style={styles.coHostManageSub} numberOfLines={1}>
                          {member.city || 'Registered member'}
                        </Text>
                      </View>
                      {!isSelf ? (
                        <TouchableOpacity
                          style={[
                            styles.coHostActionBtn,
                            reg.isCoHost && styles.coHostActionBtnActive,
                          ]}
                          onPress={() => toggleCoHost(member.id, !reg.isCoHost)}
                          disabled={busy}
                          activeOpacity={0.8}
                        >
                          <Text
                            style={[
                              styles.coHostActionText,
                              reg.isCoHost && styles.coHostActionTextActive,
                            ]}
                          >
                            {busy ? '...' : reg.isCoHost ? 'Remove' : 'Make Co-Host'}
                          </Text>
                        </TouchableOpacity>
                      ) : (
                        <Text style={styles.hostSelfLabel}>Host</Text>
                      )}
                    </View>
                  );
                })}
              </View>
            </View>
          ) : null}

          {event.description ? (
            <View style={styles.block}>
              <Text style={styles.sectionTitle}>About this event</Text>
              <Text style={styles.description}>{event.description}</Text>
            </View>
          ) : null}

          {event.tags?.length ? (
            <View style={styles.block}>
              <Text style={styles.sectionTitle}>Tags</Text>
              <View style={styles.tags}>
                {event.tags.map((t: any) => (
                  <TagChip key={t.tag.id} label={t.tag.name} icon={t.tag.icon} />
                ))}
              </View>
            </View>
          ) : null}

          <View style={[styles.block, { marginBottom: 0 }]}>
            <Text style={styles.sectionTitle}>Organized by</Text>
            <TouchableOpacity
              style={styles.organizerCard}
              onPress={() => onCommunityPress(event.community.id)}
              activeOpacity={0.85}
            >
              <Avatar url={event.community.logoUrl} name={event.community.name} size={52} />
              <View style={styles.organizerText}>
                <Text style={styles.organizerName}>{event.community.name}</Text>
                <Text style={styles.organizerMeta}>{event.community._count?.memberships || 0} members</Text>
              </View>
              <Text style={styles.organizerCta}>View Community</Text>
            </TouchableOpacity>
          </View>

          {!isPast &&
          ((tournament && tournament.myEntry && tournament.status === 'REGISTRATION_OPEN') ||
            (!tournament && event.isRegistered)) ? (
            <View style={styles.withdrawInlineWrap}>
              <Button
                title="Withdraw Entry"
                variant="outline"
                onPress={() => setWithdrawModalVisible(true)}
                loading={actionLoading}
              />
            </View>
          ) : null}

          <View style={styles.bottom} />
        </View>
      </ScrollView>

      {!isPast &&
      !((tournament && tournament.myEntry && tournament.status === 'REGISTRATION_OPEN') ||
        (!tournament && event.isRegistered)) ? (
        <View style={styles.footer}>
          {tournament ? (
            tournament.myEntry ? (
              <Button title={`Registered: ${tournament.myEntry.name}`} disabled onPress={() => {}} />
            ) : tournament.status !== 'REGISTRATION_OPEN' ? (
              <Button title="Registration Closed" disabled onPress={() => {}} />
            ) : (tournament.entries?.length || 0) >= tournament.maxEntries ? (
              <Button title="Sold Out" disabled onPress={() => {}} />
            ) : (
              <Button
                title="Register for Tournament"
                onPress={handleTournamentRegister}
                loading={actionLoading}
              />
            )
          ) : isFull ? (
            <Button title="Sold Out" disabled onPress={() => {}} />
          ) : (
            <Button title="Register for Event" onPress={register} loading={actionLoading} />
          )}
        </View>
      ) : null}

      <Modal
        visible={editModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setEditModalVisible(false)}
      >
        <View style={styles.editBackdrop}>
          <View style={[styles.editCard, { maxHeight: '85%' }]}>
            <Text style={styles.editTitle}>
              {tournament ? 'Edit Tournament' : 'Edit Event'}
            </Text>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.editLabel}>Title *</Text>
              <TextInput
                style={styles.editInput}
                value={editTitle}
                onChangeText={setEditTitle}
                placeholder="Event title"
                placeholderTextColor={colors.textMuted}
              />
              <Text style={styles.editLabel}>Date (YYYY-MM-DD)</Text>
              <TextInput
                style={styles.editInput}
                value={editDate}
                onChangeText={setEditDate}
                placeholder="2026-12-30"
                placeholderTextColor={colors.textMuted}
              />
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.editLabel}>Start Time (HH:MM)</Text>
                  <TextInput
                    style={styles.editInput}
                    value={editStartTime}
                    onChangeText={setEditStartTime}
                    placeholder="09:00"
                    placeholderTextColor={colors.textMuted}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.editLabel}>End Time (HH:MM)</Text>
                  <TextInput
                    style={styles.editInput}
                    value={editEndTime}
                    onChangeText={setEditEndTime}
                    placeholder="18:00"
                    placeholderTextColor={colors.textMuted}
                  />
                </View>
              </View>
              <Text style={styles.editLabel}>Venue / Location</Text>
              <TextInput
                style={styles.editInput}
                value={editLocation}
                onChangeText={setEditLocation}
                placeholder="Venue or address"
                placeholderTextColor={colors.textMuted}
              />
              <Text style={styles.editLabel}>Entry Fee</Text>
              <View style={{ flexDirection: 'row', gap: 8, marginBottom: 4 }}>
                {(['FREE', 'PAID'] as const).map((t) => (
                  <TouchableOpacity
                    key={t}
                    onPress={() => setEditType(t)}
                    style={[styles.editChip, editType === t && styles.editChipActive]}
                  >
                    <Text style={[styles.editChipText, editType === t && styles.editChipTextActive]}>
                      {t === 'FREE' ? 'Free' : 'Paid'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              {editType === 'PAID' ? (
                <>
                  <Text style={styles.editLabel}>Price (₹)</Text>
                  <TextInput
                    style={styles.editInput}
                    value={editPrice}
                    onChangeText={setEditPrice}
                    placeholder="e.g. 500"
                    placeholderTextColor={colors.textMuted}
                    keyboardType="numeric"
                  />
                </>
              ) : null}
              <Text style={styles.editLabel}>Max Participants</Text>
              <TextInput
                style={styles.editInput}
                value={editMaxAttendees}
                onChangeText={setEditMaxAttendees}
                placeholder="e.g. 32"
                placeholderTextColor={colors.textMuted}
                keyboardType="number-pad"
              />
              {tournament ? (
                <>
                  <Text style={styles.editLabel}>Prize Pool</Text>
                  <TextInput
                    style={styles.editInput}
                    value={editPrizePool}
                    onChangeText={setEditPrizePool}
                    placeholder="e.g. ₹10,000 + Trophies"
                    placeholderTextColor={colors.textMuted}
                  />
                  <Text style={styles.editLabel}>Tournament Rules</Text>
                  <TextInput
                    style={[styles.editInput, { height: 74, textAlignVertical: 'top', paddingTop: 10 }]}
                    value={editRules}
                    onChangeText={setEditRules}
                    placeholder="Match format, reporting time, rules..."
                    placeholderTextColor={colors.textMuted}
                    multiline
                  />
                </>
              ) : null}
              <Text style={styles.editLabel}>Description</Text>
              <TextInput
                style={[styles.editInput, { height: 84, textAlignVertical: 'top', paddingTop: 10 }]}
                value={editDescription}
                onChangeText={setEditDescription}
                placeholder="About this event..."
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
                <Button title="Save Changes" onPress={saveEventEdits} loading={savingEdit} />
              </View>
            </View>
          </View>
        </View>
      </Modal>

      <WithdrawModal
        visible={withdrawModalVisible}
        title={tournament ? 'Withdraw Tournament Entry' : 'Withdraw from Event'}
        eventTitle={event.title}
        loading={actionLoading}
        onClose={() => setWithdrawModalVisible(false)}
        onConfirm={(reason) => {
          if (tournament && tournament.myEntry) {
            handleTournamentWithdraw(reason);
          } else {
            cancelWithReason(reason);
          }
        }}
      />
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
    paddingBottom: 32,
  },
  coverWrap: {
    height: 260,
    position: 'relative',
  },
  cover: {
    width: '100%',
    height: '100%',
  },
  coverFallback: {
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  coverEmoji: {
    fontSize: 80,
  },
  back: {
    position: 'absolute',
    top: 44,
    left: spacing.page,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(0,0,0,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  wishlistButton: {
    position: 'absolute',
    top: 44,
    left: spacing.page + 44,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(0,0,0,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '700',
  },
  dateBadge: {
    position: 'absolute',
    top: 44,
    right: spacing.page,
    width: 56,
    height: 56,
    borderRadius: 12,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.small,
    borderWidth: 1,
    borderColor: colors.border,
  },
  dateMonth: {
    ...typography.small,
    color: colors.primary,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  dateDay: {
    ...typography.h3,
    color: colors.text,
    marginTop: -4,
  },
  content: {
    padding: spacing.page,
    backgroundColor: colors.background,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    marginTop: -spacing.xl,
  },
  badgeRow: {
    flexDirection: 'row',
    marginBottom: spacing.md,
  },
  badge: {
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    marginRight: spacing.sm,
  },
  freeBadge: {
    backgroundColor: colors.secondaryLight,
  },
  paidBadge: {
    backgroundColor: colors.primaryLight,
  },
  badgeText: {
    ...typography.caption,
    color: colors.secondary,
    fontWeight: '800',
  },
  paidText: {
    color: colors.primary,
  },
  tournamentBadge: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#F59E0B',
  },
  tournamentBadgeText: {
    ...typography.caption,
    color: '#92400E',
    fontWeight: '800',
  },
  statusBadge: {
    backgroundColor: colors.background,
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
  },
  statusText: {
    ...typography.caption,
    color: colors.textLight,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  title: {
    ...typography.h1,
    color: colors.text,
    marginBottom: spacing.md,
  },
  meta: {
    marginBottom: spacing.md,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  metaIcon: {
    fontSize: 24,
    marginRight: spacing.md,
  },
  metaLabel: {
    ...typography.small,
    color: colors.textLight,
  },
  metaValue: {
    ...typography.body,
    color: colors.text,
    fontWeight: '700',
  },
  metaSub: {
    ...typography.caption,
    color: colors.textLight,
  },
  capacity: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  capacityRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  capacityText: {
    ...typography.body,
    color: colors.text,
    fontWeight: '700',
  },
  spots: {
    ...typography.caption,
    fontWeight: '800',
  },
  capacityBar: {
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.background,
    overflow: 'hidden',
  },
  capacityFill: {
    height: '100%',
    backgroundColor: colors.primary,
  },
  attendeePreview: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.md,
  },
  attendeeAvatars: { flexDirection: 'row', alignItems: 'center' },
  attendeeAvatar: {
    borderWidth: 2,
    borderColor: colors.card,
    borderRadius: 16,
  },
  seeMembers: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: '700',
  },
  block: {
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    ...typography.h4,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  description: {
    ...typography.body,
    color: colors.textLight,
    lineHeight: 24,
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  organizerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  organizerText: {
    flex: 1,
    marginLeft: spacing.md,
  },
  organizerName: {
    ...typography.h4,
    color: colors.text,
  },
  organizerMeta: {
    ...typography.caption,
    color: colors.textLight,
  },
  organizerCta: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: '700',
  },
  coHostList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  coHostChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 999,
    paddingVertical: 6,
    paddingLeft: 6,
    paddingRight: 10,
  },
  coHostChipName: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
  },
  coHostBadge: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  coHostBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.primary,
  },
  coHostHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  coHostManageCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
  },
  coHostManageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  coHostManageInfo: {
    flex: 1,
  },
  coHostNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  coHostManageName: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    flexShrink: 1,
  },
  coHostManageSub: {
    fontSize: 12,
    color: colors.textLight,
    marginTop: 1,
  },
  coHostActionBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  coHostActionBtnActive: {
    borderColor: colors.border,
    backgroundColor: '#F1F5F9',
  },
  coHostActionText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  coHostActionTextActive: {
    color: '#475569',
  },
  hostSelfLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textLight,
    paddingHorizontal: 8,
  },
  bottom: {
    height: 24,
  },
  footer: {
    padding: spacing.page,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  heroRightActions: {
    position: 'absolute',
    top: 48,
    right: spacing.page,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  heroIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroDeleteBtn: {
    backgroundColor: 'rgba(220,38,38,0.85)',
  },
  goButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: colors.primary,
    marginLeft: 8,
  },
  goButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  withdrawInlineWrap: {
    marginTop: spacing.lg,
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
    marginBottom: 12,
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
