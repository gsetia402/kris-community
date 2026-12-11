import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { CoverImage } from './CoverImage';
import { TagChip } from './TagChip';
import { colors, typography, spacing, borderRadius, shadows } from '../theme';

interface CommunityCardProps {
  community: any;
  onPress: () => void;
  horizontal?: boolean;
}

export function CommunityCard({ community, onPress, horizontal }: CommunityCardProps) {
  const membershipCount = community._count?.memberships || 0;
  const tags = community.tags?.slice(0, 3) || [];

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.92}
      style={[styles.container, horizontal && styles.horizontal]}
    >
      <View style={[styles.shadowWrap, horizontal && styles.cardHorizontal, shadows.card]}>
        <View style={styles.card}>
          <CoverImage
            url={community.logoUrl}
            label={community.name}
            fallback={tags[0]?.tag?.name || 'social'}
            height={horizontal ? 120 : 130}
          />
          <View style={styles.content}>
            <Text style={styles.name} numberOfLines={1}>{community.name}</Text>
            <Text style={styles.meta}>{membershipCount} members • {community.city || 'Global'}</Text>
            <View style={styles.tags}>
              {tags.map((t: any) => (
                <TagChip key={t.tag.id} label={t.tag.name} icon={t.tag.icon} small />
              ))}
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
  content: {
    padding: spacing.md,
  },
  name: {
    ...typography.h4,
    color: colors.text,
    marginBottom: 2,
  },
  meta: {
    ...typography.small,
    color: colors.textLight,
    marginBottom: spacing.sm,
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
});
