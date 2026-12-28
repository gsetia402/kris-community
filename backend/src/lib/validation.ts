import { z } from 'zod';

export const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  name: z.string().min(1).max(100),
  city: z.string().optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  interests: z.array(z.string()).optional(),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const updateProfileSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  handle: z.string().min(3).max(30).optional(),
  bio: z.string().max(500).optional(),
  avatarUrl: z.string().optional(),
  phone: z.string().max(30).optional(),
  ageGroup: z.string().max(40).optional(),
  gender: z.string().max(40).optional(),
  city: z.string().optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  interests: z.array(z.string()).optional(),
});

export const createCommunitySchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(2000).optional(),
  logoUrl: z.string().optional(),
  coverImageUrl: z.string().optional(),
  purposes: z.array(z.enum(['BUSINESS', 'SOCIAL', 'SOCIAL_IMPACT', 'LEARNING', 'COMPETITION', 'HOBBY', 'NETWORKING'])).optional(),
  city: z.string().optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  isPublic: z.boolean().optional(),
  joinType: z.enum(['OPEN', 'APPROVAL_REQUIRED', 'INVITE_ONLY']).optional(),
  membershipType: z.enum(['FREE', 'PAID']).optional(),
  membershipFee: z.number().nonnegative().optional(),
  guidelines: z.string().max(2000).optional(),
  tags: z.array(z.string()).optional(),
});

export const updateCommunitySchema = createCommunitySchema.partial();

export const tournamentConfigSchema = z.object({
  sport: z.string().min(1).max(60),
  format: z.enum(['KNOCKOUT', 'ROUND_ROBIN']).default('KNOCKOUT'),
  entryType: z.enum(['SINGLES', 'DOUBLES', 'TEAM']).default('SINGLES'),
  categories: z.array(z.enum(['SINGLES', 'DOUBLES', 'MIXED_DOUBLES', 'TEAM'])).optional(),
  teamSize: z.number().int().min(1).max(30).optional(),
  maxEntries: z.number().int().min(2).max(128).default(16),
  prizePool: z.string().max(200).optional(),
  rules: z.string().max(4000).optional(),
});

export const tournamentEntrySchema = z.object({
  name: z.string().min(1, 'Team or player name is required').max(100),
  category: z.enum(['SINGLES', 'DOUBLES', 'MIXED_DOUBLES', 'TEAM']).optional(),
  partnerName: z.string().max(100).optional(),
  members: z.array(z.string().min(1).max(100)).max(30).optional(),
  isGuestEntry: z.boolean().optional(),
  guestPhone: z.string().max(30).optional(),
});

export const recordMatchResultSchema = z.object({
  scoreA: z.string().max(50).optional(),
  scoreB: z.string().max(50).optional(),
  winnerEntryId: z.string().uuid(),
  court: z.string().max(50).optional(),
});

export const createEventSchema = z.object({
  title: z.string().min(1).max(150),
  description: z.string().max(2000).optional(),
  coverImageUrl: z.string().optional(),
  type: z.enum(['FREE', 'PAID']).optional(),
  price: z.number().nonnegative().optional(),
  currency: z.string().max(3).optional(),
  location: z.string().optional(),
  destination: z.string().optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  destinationLatitude: z.number().optional(),
  destinationLongitude: z.number().optional(),
  startTime: z.string().datetime().optional(),
  endTime: z.string().datetime().optional(),
  maxAttendees: z.number().int().nonnegative().optional(),
  status: z.enum(['PUBLISHED', 'DRAFT', 'CANCELLED']).optional(),
  tags: z.array(z.string()).optional(),
  tournament: tournamentConfigSchema.optional(),
});

export const tagSchema = z.object({
  name: z.string().min(1).max(50),
  icon: z.string().optional(),
});
