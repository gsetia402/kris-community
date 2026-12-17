import React from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet } from 'react-native';
import { colors, typography, spacing, borderRadius, shadows } from '../theme';
import { getEventAvailability } from '../lib/availability';

interface EventCardProps {
  event: any;
  onPress?: () => void;
  horizontal?: boolean;
  compact?: boolean;
}

export function EventCard({ event, onPress, horizontal, compact }: EventCardProps) {
  const start = event.startTime ? new Date(event.startTime) : null;
  const day = start ? start.getDate() : null;
  const month = start ? start.toLocaleString('default', { month: 'short' }).toUpperCase() : null;
  const availability = getEventAvailability(event);
  const displayDate = start ? start.toLocaleDateString('default', { weekday: 'short', day: 'numeric', month: 'short' }) : 'TBA';

  const availabilityTextStyle =
    availability.tone === 'soldOut'
      ? styles.soldOutText
      : availability.tone === 'fillingFast'
        ? styles.fillingFastText
        : styles.goingText;

  const availabilityBadgeStyle =
    availability.tone === 'soldOut'
      ? styles.soldOutBadge
      : availability.tone === 'fillingFast'
        ? styles.fillingFastBadge
        : styles.goingBadge;

  if (compact) {
    return (
      <TouchableOpacity
        onPress={onPress}
        activeOpacity={0.92}
        disabled={!onPress}
        style={[styles.compactShadowWrap, shadows.card]}
      >
        <View style={styles.compactCard}>
          {event.coverImageUrl ? (
            <Image source={{ uri: event.coverImageUrl }} style={styles.compactCover} resizeMode="cover" />
          ) : (
            <View style={[styles.compactCover, styles.compactCoverEmpty]}>
              <Text style={styles.coverEmoji}>🎉</Text>
            </View>
          )}
          <View style={styles.compactContent}>
            {event.tournament ? (
              <Text style={styles.tournamentInlineBadge} numberOfLines={1}>
                🏆 {event.tournament.sport} Tournament
              </Text>
            ) : null}
            <Text style={styles.title} numberOfLines={1}>{event.title}</Text>
            <Text style={styles.meta} numberOfLines={1}>{displayDate}</Text>
            <Text style={styles.meta} numberOfLines={1}>📍 {event.location || 'TBD'}</Text>
            <View style={styles.compactFooter}>
              <Text style={availabilityTextStyle}>{availability.label}</Text>
              {event.type === 'PAID' ? (
                <Text style={styles.eventFeedPrice}>₹{event.price}</Text>
              ) : (
                <Text style={styles.eventFeedFree}>Free</Text>
              )}
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.92}
      disabled={!onPress}
      style={[styles.container, horizontal && styles.horizontal]}
    >
      <View style={[styles.shadowWrap, horizontal && styles.cardHorizontal, shadows.card]}>
        <View style={styles.card}>
          {event.coverImageUrl ? (
            <Image source={{ uri: event.coverImageUrl }} style={styles.cover} resizeMode="cover" />
          ) : (
            <View style={styles.cover}>
              <Text style={styles.coverEmoji}>🎉</Text>
            </View>
          )}

          {day && month ? (
            <View style={styles.dateBadge}>
              <Text style={styles.dateMonth}>{month}</Text>
              <Text style={styles.dateDay}>{day}</Text>
            </View>
          ) : null}

          {event.tournament ? (
            <View style={styles.tournamentPill}>
              <Text style={styles.tournamentPillText}>🏆 {event.tournament.sport}</Text>
            </View>
          ) : null}

          <View style={styles.content}>
            <Text style={styles.title} numberOfLines={1}>{event.title}</Text>
            <Text style={styles.meta} numberOfLines={1}>
              📍 {event.location || 'TBD'} • {displayDate}
            </Text>
            <View style={styles.footer}>
              <View style={styles.badgeRow}>
                <View style={[styles.badge, event.type === 'PAID' ? styles.paidBadge : styles.freeBadge]}>
                  <Text style={[styles.badgeText, event.type === 'PAID' ? styles.paidText : null]}>
                    {event.type === 'PAID' ? `₹${event.price}` : 'Free'}
                  </Text>
                </View>
                <View style={availabilityBadgeStyle}>
                  <Text style={availabilityTextStyle}>{availability.shortLabel}</Text>
                </View>
              </View>
              <Text style={styles.host} numberOfLines={1}>by {event.community?.name || event.communityName || 'Community'}</Text>
            </View>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.md,
    borderRadius: borderRadius.lg,
  },
  horizontal: {
    width: 260,
    marginRight: spacing.md,
    marginBottom: 0,
  },
  shadowWrap: {
    borderRadius: borderRadius.lg,
    backgroundColor: colors.card,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
  },
  cardHorizontal: {
    width: '100%',
  },
  compactShadowWrap: {
    borderRadius: borderRadius.lg,
    backgroundColor: colors.card,
    marginBottom: spacing.md,
  },
  compactCard: {
    flexDirection: 'row',
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
  },
  compactCover: {
    width: 96,
    height: 96,
    backgroundColor: colors.secondaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compactCoverEmpty: {
    backgroundColor: colors.background,
  },
  compactContent: {
    flex: 1,
    padding: spacing.md,
    justifyContent: 'center',
  },
  compactFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
  },
  eventFeedFree: {
    ...typography.small,
    color: colors.success,
    fontWeight: '700',
  },
  eventFeedPrice: {
    ...typography.small,
    color: colors.primary,
    fontWeight: '700',
  },
  cover: {
    width: '100%',
    height: 120,
    backgroundColor: colors.secondaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  coverEmoji: {
    fontSize: 40,
  },
  dateBadge: {
    position: 'absolute',
    top: spacing.sm,
    left: spacing.sm,
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.card,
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
    marginTop: -2,
  },
  content: {
    padding: spacing.md,
  },
  title: {
    ...typography.h4,
    color: colors.text,
    marginBottom: 2,
  },
  meta: {
    ...typography.caption,
    color: colors.textLight,
    marginBottom: spacing.sm,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  badge: {
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    marginRight: spacing.sm,
  },
  freeBadge: {
    backgroundColor: colors.secondaryLight,
  },
  paidBadge: {
    backgroundColor: colors.primaryLight,
  },
  badgeText: {
    ...typography.small,
    color: colors.secondary,
    fontWeight: '700',
  },
  paidText: {
    color: colors.primary,
  },
  goingBadge: {
    backgroundColor: colors.background,
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  fillingFastBadge: {
    backgroundColor: '#FEF3C7',
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  soldOutBadge: {
    backgroundColor: '#FEE2E2',
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  goingText: {
    ...typography.small,
    color: colors.textLight,
  },
  fillingFastText: {
    ...typography.small,
    color: '#B45309',
    fontWeight: '700',
  },
  soldOutText: {
    ...typography.small,
    color: '#DC2626',
    fontWeight: '700',
  },
  host: {
    ...typography.small,
    color: colors.textMuted,
    flex: 1,
    textAlign: 'right',
    marginLeft: spacing.sm,
  },
  tournamentPill: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
    backgroundColor: '#FEF3C7',
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: '#F59E0B',
  },
  tournamentPillText: {
    ...typography.small,
    color: '#92400E',
    fontWeight: '800',
  },
  tournamentInlineBadge: {
    ...typography.small,
    color: '#92400E',
    fontWeight: '800',
    marginBottom: 2,
  },
});
