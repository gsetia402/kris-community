import React, { useMemo, useState } from 'react';
import {
  Alert,
  Linking,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { tournamentsApi, RegisterTournamentEntryInput } from '../api/tournaments';
import {
  RACKET_CATEGORIES,
  TournamentCategory,
  isTeamOnlySport,
  formatCategoryLabel,
} from '../lib/sports';
import { Avatar } from './Avatar';
import { Button } from './Button';
import { WithdrawModal } from './WithdrawModal';
import { colors, typography, spacing, borderRadius, shadows } from '../theme';

interface TournamentSectionProps {
  tournament: any;
  onUpdated: (tournament: any) => void;
  registerModalVisible: boolean;
  isGuestRegistration?: boolean;
  onOpenGuestRegisterModal?: () => void;
  onCloseRegisterModal: () => void;
  onSubmitRegistration: (payload: RegisterTournamentEntryInput) => Promise<void>;
  registerLoading: boolean;
}

type TabKey = 'entries' | 'fixtures' | 'standings';

function roundLabel(round: number, totalRounds: number, format: string) {
  if (format !== 'KNOCKOUT') return `Round ${round}`;
  const remaining = totalRounds - round;
  if (remaining === 0) return 'Final';
  if (remaining === 1) return 'Semifinals';
  if (remaining === 2) return 'Quarterfinals';
  return `Round ${round}`;
}

export function TournamentSection({
  tournament,
  onUpdated,
  registerModalVisible,
  isGuestRegistration = false,
  onOpenGuestRegisterModal,
  onCloseRegisterModal,
  onSubmitRegistration,
  registerLoading,
}: TournamentSectionProps) {
  const [tab, setTab] = useState<TabKey>(
    tournament.isOrganizer && !tournament.matches?.length ? 'entries' : 'fixtures'
  );
  const [busy, setBusy] = useState(false);

  // Score modal state
  const [scoringMatch, setScoringMatch] = useState<any>(null);
  const [scoreA, setScoreA] = useState('');
  const [scoreB, setScoreB] = useState('');
  const [court, setCourt] = useState('');
  const [winnerEntryId, setWinnerEntryId] = useState<string>('');

  const teamOnlySport = isTeamOnlySport(tournament.sport);
  const availableCategories: TournamentCategory[] = useMemo(() => {
    if (teamOnlySport) return ['TEAM'];
    const configured: TournamentCategory[] = Array.isArray(tournament.categories)
      ? tournament.categories.filter((c: string) => c === 'SINGLES' || c === 'DOUBLES' || c === 'MIXED_DOUBLES')
      : [];
    if (configured.length > 0) return configured;
    return ['SINGLES', 'DOUBLES', 'MIXED_DOUBLES'];
  }, [teamOnlySport, tournament.categories]);

  // Registration modal state
  const [teamName, setTeamName] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<TournamentCategory>(
    availableCategories[0] || 'SINGLES'
  );
  const [partnerName, setPartnerName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [removingEntry, setRemovingEntry] = useState<any>(null);

  const entries: any[] = tournament.entries || [];
  const matches: any[] = tournament.matches || [];
  const standings: any[] = tournament.standings || [];
  const isOrganizer = !!tournament.isOrganizer;

  const groupedRounds = useMemo(() => {
    const map = new Map<number, any[]>();
    for (const m of matches) {
      const list = map.get(m.round) || [];
      list.push(m);
      map.set(m.round, list);
    }
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, [matches]);

  const totalRounds = groupedRounds.length > 0 ? groupedRounds[groupedRounds.length - 1][0] : 0;

  async function handleGenerateFixtures() {
    setBusy(true);
    try {
      const { data } = await tournamentsApi.generateFixtures(tournament.id);
      onUpdated(data.tournament);
      setTab('fixtures');
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.error || 'Could not generate fixtures');
    } finally {
      setBusy(false);
    }
  }

  function handleCallEntry(entry: any) {
    const phone = (entry.guestPhone || entry.captain?.phone || '').trim();
    if (!phone) {
      Alert.alert('No Phone Number', `No phone number is available for ${entry.name}.`);
      return;
    }
    Linking.openURL(`tel:${phone.replace(/\s+/g, '')}`).catch(() => {
      Alert.alert('Call', `Phone: ${phone}`);
    });
  }

  async function confirmRemoveEntry(_reason: string) {
    if (!removingEntry) return;
    setBusy(true);
    try {
      const { data } = await tournamentsApi.removeEntry(tournament.id, removingEntry.id);
      onUpdated(data.tournament);
      setRemovingEntry(null);
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.error || 'Could not remove entry');
    } finally {
      setBusy(false);
    }
  }

  function openScoreModal(match: any) {
    setScoringMatch(match);
    setScoreA(match.scoreA || '');
    setScoreB(match.scoreB || '');
    setCourt(match.court || '');
    setWinnerEntryId(match.winnerEntryId || '');
  }

  async function submitScore() {
    if (!scoringMatch || !winnerEntryId) {
      Alert.alert('Select winner', 'Please tap the winning player or team.');
      return;
    }
    setBusy(true);
    try {
      const { data } = await tournamentsApi.recordMatch(tournament.id, scoringMatch.id, {
        scoreA: scoreA.trim() || undefined,
        scoreB: scoreB.trim() || undefined,
        court: court.trim() || undefined,
        winnerEntryId,
      });
      onUpdated(data.tournament);
      setScoringMatch(null);
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.error || 'Could not save match result');
    } finally {
      setBusy(false);
    }
  }

  async function handleModalRegister() {
    const trimmedName = teamName.trim();
    if (!trimmedName) {
      setFormError(teamOnlySport ? 'Please enter a Team Name.' : 'Please enter a Team / Player Name.');
      return;
    }
    setFormError(null);
    const activeCat: TournamentCategory = teamOnlySport
      ? 'TEAM'
      : availableCategories.includes(selectedCategory)
        ? selectedCategory
        : availableCategories[0] || 'SINGLES';
    const needsPartner = activeCat === 'DOUBLES' || activeCat === 'MIXED_DOUBLES';

    await onSubmitRegistration({
      name: trimmedName,
      category: activeCat,
      partnerName: needsPartner && partnerName.trim() ? partnerName.trim() : undefined,
      isGuestEntry: isGuestRegistration || undefined,
      guestPhone: isGuestRegistration && guestPhone.trim() ? guestPhone.trim() : undefined,
    });
    setTeamName('');
    setPartnerName('');
    setGuestPhone('');
    setFormError(null);
  }

  const statusLabel =
    tournament.status === 'COMPLETED'
      ? 'Completed'
      : tournament.status === 'IN_PROGRESS'
        ? 'In Progress'
        : 'Registration Open';

  return (
    <View style={styles.wrapper}>
      {/* Champion Banner */}
      {tournament.status === 'COMPLETED' && tournament.winnerEntry ? (
        <View style={styles.championCard}>
          <Text style={styles.championEmoji}>🏆</Text>
          <View style={styles.championBody}>
            <Text style={styles.championLabel}>Tournament Champion</Text>
            <Text style={styles.championName}>{tournament.winnerEntry.name}</Text>
            {tournament.winnerEntry.partnerName ? (
              <Text style={styles.championSub}>
                {tournament.winnerEntry.captain?.name} & {tournament.winnerEntry.partnerName}
              </Text>
            ) : null}
          </View>
        </View>
      ) : null}

      {/* Overview Card */}
      <View style={styles.overviewCard}>
        <View style={styles.overviewHeader}>
          <Text style={styles.overviewTitle}>🏆 {tournament.sport} Tournament</Text>
          <View
            style={[
              styles.statusPill,
              tournament.status === 'COMPLETED'
                ? styles.statusDone
                : tournament.status === 'IN_PROGRESS'
                  ? styles.statusLive
                  : styles.statusOpen,
            ]}
          >
            <Text style={styles.statusPillText}>{statusLabel}</Text>
          </View>
        </View>

        <View style={styles.chipsRow}>
          {availableCategories.map((cat) => (
            <View key={cat} style={styles.infoChip}>
              <Text style={styles.infoChipText}>{formatCategoryLabel(cat)}</Text>
            </View>
          ))}
          {isOrganizer ? (
            <View style={styles.infoChip}>
              <Text style={styles.infoChipText}>
                {entries.length}/{tournament.maxEntries} entries
              </Text>
            </View>
          ) : null}
        </View>

        {tournament.prizePool ? (
          <Text style={styles.metaLine}>🎁 Prize pool: {tournament.prizePool}</Text>
        ) : null}
        {tournament.rules ? (
          <Text style={styles.rulesText}>📋 Rules: {tournament.rules}</Text>
        ) : null}
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        {([
          ...(isOrganizer ? ([['entries', `Entries (${entries.length})`]] as Array<[TabKey, string]>) : []),
          ['fixtures', tournament.format === 'KNOCKOUT' ? 'Bracket' : 'Fixtures'],
          ['standings', 'Standings'],
        ] as Array<[TabKey, string]>).map(([key, label]) => (
          <TouchableOpacity
            key={key}
            style={[styles.tab, tab === key && styles.tabActive]}
            onPress={() => setTab(key)}
            activeOpacity={0.8}
          >
            <Text style={[styles.tabText, tab === key && styles.tabTextActive]}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Entries Tab */}
      {tab === 'entries' ? (
        <View style={styles.panel}>
          {isOrganizer && tournament.status === 'REGISTRATION_OPEN' ? (
            <View style={styles.organizerBar}>
              {onOpenGuestRegisterModal ? (
                <Button
                  title="+ Register Guest / Player"
                  variant="outline"
                  onPress={onOpenGuestRegisterModal}
                  style={{ marginBottom: spacing.sm }}
                />
              ) : null}
              <Button
                title={entries.length < 2 ? 'Need at least 2 entries' : 'Generate Fixtures & Start'}
                onPress={handleGenerateFixtures}
                disabled={entries.length < 2}
                loading={busy}
              />
            </View>
          ) : null}
          {isOrganizer && tournament.status === 'IN_PROGRESS' ? (
            <View style={styles.organizerBar}>
              <Button
                title="Open Bracket & Enter Scores"
                onPress={() => setTab('fixtures')}
              />
              <Button
                title="Regenerate Fixtures"
                variant="outline"
                onPress={handleGenerateFixtures}
                loading={busy}
                style={{ marginTop: spacing.sm }}
              />
            </View>
          ) : null}

          {entries.length === 0 ? (
            <Text style={styles.emptyText}>No players or teams registered yet.</Text>
          ) : (
            entries.map((entry, idx) => {
              const entryPhone = (entry.guestPhone || entry.captain?.phone || '').trim();
              return (
                <View key={entry.id} style={styles.entryCard}>
                  <View style={styles.entryCardTop}>
                    <View style={styles.seedBadge}>
                      <Text style={styles.seedText}>#{entry.seed || idx + 1}</Text>
                    </View>
                    <Avatar url={entry.captain?.avatarUrl} name={entry.name || entry.captain?.name} size={42} />
                    <View style={styles.entryInfo}>
                      <View style={styles.entryTitleRow}>
                        <Text style={styles.entryName} numberOfLines={1}>
                          {entry.name}
                        </Text>
                        {entry.isGuestEntry ? (
                          <View style={styles.guestBadge}>
                            <Text style={styles.guestBadgeText}>Guest</Text>
                          </View>
                        ) : null}
                      </View>
                      <View style={styles.entryBadgesRow}>
                        {entry.category ? (
                          <View style={styles.categoryBadge}>
                            <Text style={styles.categoryBadgeText}>
                              {formatCategoryLabel(entry.category)}
                            </Text>
                          </View>
                        ) : null}
                        <Text style={styles.entrySub} numberOfLines={1}>
                          {entry.partnerName
                            ? `Partner: ${entry.partnerName}`
                            : entry.isGuestEntry
                              ? `Added by ${entry.captain?.name || 'Host'}`
                              : entry.captain?.name || ''}
                        </Text>
                      </View>
                      {entryPhone && isOrganizer ? (
                        <Text style={styles.entryPhoneText}>{entryPhone}</Text>
                      ) : null}
                    </View>
                    <View style={styles.entryActions}>
                      {isOrganizer ? (
                        <TouchableOpacity
                          onPress={() => handleCallEntry(entry)}
                          style={[
                            styles.callBtn,
                            !entryPhone && styles.callBtnMuted,
                          ]}
                          activeOpacity={0.8}
                        >
                          <Ionicons
                            name="call-outline"
                            size={17}
                            color={entryPhone ? '#15803D' : colors.textMuted}
                          />
                        </TouchableOpacity>
                      ) : null}
                      {isOrganizer && tournament.status === 'REGISTRATION_OPEN' ? (
                        <TouchableOpacity
                          onPress={() => setRemovingEntry(entry)}
                          style={styles.removeBtn}
                          disabled={busy}
                          activeOpacity={0.8}
                        >
                          <Ionicons name="trash-outline" size={17} color={colors.error} />
                        </TouchableOpacity>
                      ) : null}
                    </View>
                  </View>
                </View>
              );
            })
          )}
        </View>
      ) : null}

      {/* Bracket / Fixtures Tab */}
      {tab === 'fixtures' ? (
        <View style={styles.panel}>
          {groupedRounds.length === 0 ? (
            <View>
              <Text style={styles.emptyText}>
                Fixtures haven't been generated yet.
                {isOrganizer ? ' Add at least 2 entries and tap Generate Fixtures.' : ''}
              </Text>
              {isOrganizer && entries.length >= 2 ? (
                <Button
                  title="Generate Fixtures & Start"
                  onPress={handleGenerateFixtures}
                  loading={busy}
                  style={{ marginTop: spacing.md }}
                />
              ) : null}
            </View>
          ) : (
            <>
              {isOrganizer && tournament.status === 'IN_PROGRESS' ? (
                <View style={styles.organizerBar}>
                  <Button
                    title="Regenerate Fixtures"
                    variant="outline"
                    onPress={handleGenerateFixtures}
                    loading={busy}
                  />
                </View>
              ) : null}
              {groupedRounds.map(([round, roundMatches]) => (
              <View key={round} style={styles.roundBlock}>
                <Text style={styles.roundTitle}>
                  {roundLabel(round, totalRounds, tournament.format)}
                </Text>
                {roundMatches.map((match) => {
                  const canScore =
                    isOrganizer &&
                    match.status !== 'BYE' &&
                    !!match.entryAId &&
                    !!match.entryBId;
                  return (
                    <View key={match.id} style={styles.matchCard}>
                      <View style={styles.matchTopRow}>
                        <Text style={styles.matchLabel}>
                          Match {match.matchNumber}
                          {match.court ? ` · ${match.court}` : ''}
                        </Text>
                        <Text
                          style={[
                            styles.matchStatus,
                            match.status === 'COMPLETED' && styles.matchStatusDone,
                          ]}
                        >
                          {match.status}
                        </Text>
                      </View>

                      <View
                        style={[
                          styles.competitorRow,
                          match.winnerEntryId && match.winnerEntryId === match.entryAId && styles.winnerRow,
                        ]}
                      >
                        <Text style={styles.competitorName} numberOfLines={1}>
                          {match.entryA?.name || 'TBD'}
                        </Text>
                        <Text style={styles.scoreText}>{match.scoreA || '—'}</Text>
                      </View>

                      <View
                        style={[
                          styles.competitorRow,
                          match.winnerEntryId && match.winnerEntryId === match.entryBId && styles.winnerRow,
                        ]}
                      >
                        <Text style={styles.competitorName} numberOfLines={1}>
                          {match.status === 'BYE' ? 'BYE (Auto-advance)' : match.entryB?.name || 'TBD'}
                        </Text>
                        <Text style={styles.scoreText}>{match.scoreB || '—'}</Text>
                      </View>

                      {canScore ? (
                        <TouchableOpacity
                          style={styles.scoreButton}
                          onPress={() => openScoreModal(match)}
                          activeOpacity={0.8}
                        >
                          <Text style={styles.scoreButtonText}>
                            {match.status === 'COMPLETED' ? 'Update Score' : 'Enter Score'}
                          </Text>
                        </TouchableOpacity>
                      ) : null}
                    </View>
                  );
                })}
              </View>
            ))}
            </>
          )}
        </View>
      ) : null}

      {/* Standings Tab */}
      {tab === 'standings' ? (
        <View style={styles.panel}>
          {standings.length === 0 ? (
            <Text style={styles.emptyText}>No standings yet.</Text>
          ) : (
            <>
              <View style={styles.standingsHeader}>
                <Text style={[styles.colRank, styles.th]}>#</Text>
                <Text style={[styles.colName, styles.th]}>Entry</Text>
                <Text style={[styles.colStat, styles.th]}>P</Text>
                <Text style={[styles.colStat, styles.th]}>W</Text>
                <Text style={[styles.colStat, styles.th]}>L</Text>
                <Text style={[styles.colStat, styles.th]}>Pts</Text>
              </View>
              {standings.map((row, idx) => (
                <View key={row.entryId} style={styles.standingsRow}>
                  <Text style={styles.colRank}>{idx + 1}</Text>
                  <Text style={styles.colName} numberOfLines={1}>{row.name}</Text>
                  <Text style={styles.colStat}>{row.played}</Text>
                  <Text style={styles.colStat}>{row.won}</Text>
                  <Text style={styles.colStat}>{row.lost}</Text>
                  <Text style={[styles.colStat, styles.pointsText]}>{row.points}</Text>
                </View>
              ))}
            </>
          )}
        </View>
      ) : null}

      {/* Score Entry Modal */}
      <Modal visible={!!scoringMatch} transparent animationType="fade" onRequestClose={() => setScoringMatch(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Record Match Result</Text>
            <Text style={styles.modalSub}>Tap the winner and enter scores (e.g. 21-18, 21-15).</Text>

            {scoringMatch ? (
              <>
                <Text style={styles.fieldLabel}>Select Winner</Text>
                <View style={styles.winnerPickRow}>
                  <TouchableOpacity
                    style={[
                      styles.winnerPickBtn,
                      winnerEntryId === scoringMatch.entryAId && styles.winnerPickActive,
                    ]}
                    onPress={() => setWinnerEntryId(scoringMatch.entryAId)}
                  >
                    <Text
                      style={[
                        styles.winnerPickText,
                        winnerEntryId === scoringMatch.entryAId && styles.winnerPickTextActive,
                      ]}
                      numberOfLines={1}
                    >
                      {scoringMatch.entryA?.name}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.winnerPickBtn,
                      winnerEntryId === scoringMatch.entryBId && styles.winnerPickActive,
                    ]}
                    onPress={() => setWinnerEntryId(scoringMatch.entryBId)}
                  >
                    <Text
                      style={[
                        styles.winnerPickText,
                        winnerEntryId === scoringMatch.entryBId && styles.winnerPickTextActive,
                      ]}
                      numberOfLines={1}
                    >
                      {scoringMatch.entryB?.name}
                    </Text>
                  </TouchableOpacity>
                </View>

                <Text style={styles.fieldLabel}>Score ({scoringMatch.entryA?.name})</Text>
                <TextInput
                  style={styles.modalInput}
                  placeholder="e.g. 21, 21"
                  placeholderTextColor={colors.textMuted}
                  value={scoreA}
                  onChangeText={setScoreA}
                />

                <Text style={styles.fieldLabel}>Score ({scoringMatch.entryB?.name})</Text>
                <TextInput
                  style={styles.modalInput}
                  placeholder="e.g. 17, 15"
                  placeholderTextColor={colors.textMuted}
                  value={scoreB}
                  onChangeText={setScoreB}
                />

                <Text style={styles.fieldLabel}>Court (optional)</Text>
                <TextInput
                  style={styles.modalInput}
                  placeholder="e.g. Court 1"
                  placeholderTextColor={colors.textMuted}
                  value={court}
                  onChangeText={setCourt}
                />
              </>
            ) : null}

            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.modalCancel} onPress={() => setScoringMatch(null)}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <View style={{ flex: 1 }}>
                <Button title="Save Result" onPress={submitScore} loading={busy} />
              </View>
            </View>
          </View>
        </View>
      </Modal>

      {/* Registration Modal */}
      <Modal
        visible={registerModalVisible}
        transparent
        animationType="fade"
        onRequestClose={onCloseRegisterModal}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {isGuestRegistration ? 'Register on Behalf' : 'Register'}
            </Text>
            <Text style={styles.modalSub}>
              {isGuestRegistration
                ? 'Add a player or team entry for someone without the app.'
                : teamOnlySport
                  ? `Enter your team name to join this ${tournament.sport} tournament.`
                  : `Choose your category and enter your name to join this ${tournament.sport} tournament.`}
            </Text>

            {!teamOnlySport ? (
              <>
                <Text style={styles.fieldLabel}>Registering for *</Text>
                <View style={styles.chipsRow}>
                  {availableCategories.map((cat) => {
                    const active = selectedCategory === cat;
                    return (
                      <TouchableOpacity
                        key={cat}
                        style={[styles.winnerPickBtn, active && styles.winnerPickActive]}
                        onPress={() => setSelectedCategory(cat)}
                        activeOpacity={0.8}
                      >
                        <Text
                          style={[
                            styles.winnerPickText,
                            active && styles.winnerPickTextActive,
                          ]}
                        >
                          {formatCategoryLabel(cat)}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </>
            ) : null}

            <Text style={styles.fieldLabel}>
              {teamOnlySport ? 'Team Name *' : 'Team / Player Name *'}
            </Text>
            <TextInput
              style={styles.modalInput}
              placeholder={teamOnlySport ? 'e.g. Pune Strikers' : 'e.g. Smash Duo or Rahul Sharma'}
              placeholderTextColor={colors.textMuted}
              value={teamName}
              onChangeText={(t) => {
                setTeamName(t);
                if (formError) setFormError(null);
              }}
            />

            {!teamOnlySport && (selectedCategory === 'DOUBLES' || selectedCategory === 'MIXED_DOUBLES') ? (
              <>
                <Text style={styles.fieldLabel}>Partner Name (optional)</Text>
                <TextInput
                  style={styles.modalInput}
                  placeholder="e.g. Rohan Kulkarni"
                  placeholderTextColor={colors.textMuted}
                  value={partnerName}
                  onChangeText={setPartnerName}
                />
              </>
            ) : null}

            {isGuestRegistration ? (
              <>
                <Text style={styles.fieldLabel}>Phone Number (optional)</Text>
                <TextInput
                  style={styles.modalInput}
                  placeholder="e.g. +91 98765 43210"
                  placeholderTextColor={colors.textMuted}
                  value={guestPhone}
                  onChangeText={setGuestPhone}
                  keyboardType="phone-pad"
                />
              </>
            ) : null}

            {formError ? (
              <Text style={{ color: colors.error, fontSize: 12, marginTop: 4, fontWeight: '600' }}>
                {formError}
              </Text>
            ) : null}

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancel}
                onPress={() => {
                  setFormError(null);
                  onCloseRegisterModal();
                }}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <View style={{ flex: 1 }}>
                <Button
                  title={isGuestRegistration ? 'Add Entry' : 'Confirm Entry'}
                  onPress={handleModalRegister}
                  loading={registerLoading}
                />
              </View>
            </View>
          </View>
        </View>
      </Modal>

      <WithdrawModal
        visible={!!removingEntry}
        title="Remove Entry"
        eventTitle={removingEntry ? `${removingEntry.name} (${tournament.sport})` : tournament.sport}
        loading={busy}
        onClose={() => setRemovingEntry(null)}
        onConfirm={confirmRemoveEntry}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: spacing.lg,
  },
  championCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: '#F59E0B',
  },
  championEmoji: { fontSize: 34, marginRight: spacing.md },
  championBody: { flex: 1 },
  championLabel: { ...typography.small, color: '#92400E', fontWeight: '800', textTransform: 'uppercase' },
  championName: { ...typography.h3, color: '#78350F', marginTop: 2 },
  championSub: { ...typography.caption, color: '#92400E', marginTop: 2 },
  overviewCard: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  overviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  overviewTitle: { ...typography.h4, color: colors.text, flex: 1 },
  statusPill: {
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
  },
  statusOpen: { backgroundColor: colors.secondaryLight },
  statusLive: { backgroundColor: '#FEF3C7' },
  statusDone: { backgroundColor: '#DCFCE7' },
  statusPillText: { ...typography.small, color: colors.text, fontWeight: '700' },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: spacing.sm },
  infoChip: {
    backgroundColor: colors.background,
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  infoChipText: { ...typography.caption, color: colors.text, fontWeight: '600' },
  metaLine: { ...typography.caption, color: colors.text, fontWeight: '600', marginTop: 4 },
  rulesText: { ...typography.caption, color: colors.textLight, marginTop: 6, lineHeight: 19 },
  tabs: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: 4,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: borderRadius.md,
  },
  tabActive: {
    backgroundColor: colors.primary,
  },
  tabText: { ...typography.caption, color: colors.textLight, fontWeight: '700' },
  tabTextActive: { color: '#fff' },
  panel: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  organizerBar: { marginBottom: spacing.md },
  emptyText: { ...typography.caption, color: colors.textLight, textAlign: 'center', paddingVertical: spacing.md },
  entryCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.small,
  },
  entryCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  entryTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  entryBadgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
    flexWrap: 'wrap',
  },
  categoryBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: colors.primaryLight,
  },
  categoryBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
  },
  guestBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: '#FEF3C7',
  },
  guestBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#92400E',
  },
  entryPhoneText: {
    fontSize: 11,
    color: colors.textLight,
    marginTop: 3,
  },
  entryActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  callBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  callBtnMuted: {
    backgroundColor: colors.background,
  },
  entryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 10,
  },
  seedBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  seedText: { ...typography.small, color: colors.textLight, fontWeight: '700' },
  entryInfo: { flex: 1 },
  entryName: { ...typography.body, color: colors.text, fontWeight: '700' },
  entrySub: { ...typography.small, color: colors.textLight, marginTop: 2 },
  removeBtn: { padding: 6 },
  roundBlock: { marginBottom: spacing.md },
  roundTitle: { ...typography.h4, color: colors.primary, marginBottom: spacing.sm },
  matchCard: {
    backgroundColor: colors.background,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  matchTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  matchLabel: { ...typography.small, color: colors.textLight, fontWeight: '700' },
  matchStatus: { ...typography.small, color: colors.textMuted, fontWeight: '700' },
  matchStatusDone: { color: colors.success },
  competitorRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: 8,
    marginTop: 4,
    backgroundColor: colors.card,
  },
  winnerRow: {
    backgroundColor: '#DCFCE7',
    borderWidth: 1,
    borderColor: '#22C55E',
  },
  competitorName: { ...typography.body, color: colors.text, fontWeight: '600', flex: 1, marginRight: 8 },
  scoreText: { ...typography.caption, color: colors.text, fontWeight: '800' },
  scoreButton: {
    marginTop: spacing.sm,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
  },
  scoreButtonText: { ...typography.caption, color: colors.primary, fontWeight: '700' },
  standingsHeader: {
    flexDirection: 'row',
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  standingsRow: {
    flexDirection: 'row',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    alignItems: 'center',
  },
  th: { fontWeight: '800', color: colors.textLight },
  colRank: { width: 26, ...typography.caption, color: colors.text },
  colName: { flex: 1, ...typography.caption, color: colors.text, fontWeight: '600', paddingRight: 6 },
  colStat: { width: 32, textAlign: 'center', ...typography.caption, color: colors.text },
  pointsText: { fontWeight: '800', color: colors.primary },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: spacing.page,
  },
  modalCard: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
    ...shadows.large,
  },
  modalTitle: { ...typography.h3, color: colors.text },
  modalSub: { ...typography.caption, color: colors.textLight, marginTop: 4, marginBottom: spacing.md },
  fieldLabel: { ...typography.caption, color: colors.text, fontWeight: '700', marginTop: spacing.sm, marginBottom: 4 },
  modalInput: {
    height: 46,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    color: colors.text,
    backgroundColor: colors.background,
  },
  winnerPickRow: { flexDirection: 'row', gap: 10 },
  winnerPickBtn: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    alignItems: 'center',
  },
  winnerPickActive: {
    backgroundColor: '#DCFCE7',
    borderColor: '#22C55E',
  },
  winnerPickText: { ...typography.caption, color: colors.text, fontWeight: '700' },
  winnerPickTextActive: { color: '#166534' },
  modalActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: spacing.lg,
  },
  modalCancel: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modalCancelText: { ...typography.body, color: colors.textLight, fontWeight: '600' },
});
