import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { authenticate, optionalAuthenticate, AuthRequest } from '../lib/auth';
import { asyncHandler } from '../lib/asyncHandler';
import { createCommunitySchema, updateCommunitySchema } from '../lib/validation';
import { slugify, stringParam, singleString, paramId, publicUserSelect } from '../lib/api';

const router = Router();

const communityListInclude = {
  owner: { select: publicUserSelect },
  tags: { include: { tag: { include: { category: true } } } },
  _count: { select: { memberships: true, events: true } },
};

const communityDetailInclude = {
  owner: { select: publicUserSelect },
  tags: { include: { tag: { include: { category: true } } } },
  media: { orderBy: { createdAt: 'desc' as const }, take: 20 },
  _count: { select: { memberships: true, events: true } },
};

const eventListInclude = {
  createdBy: { select: publicUserSelect },
  tags: { include: { tag: { include: { category: true } } } },
  _count: { select: { registrations: true } },
};

function ensureOwner(membership: any) {
  if (!membership || membership.role !== 'OWNER') {
    throw Object.assign(new Error('Only community owners can do this'), { status: 403 });
  }
}

router.get(
  '/',
  optionalAuthenticate,
  asyncHandler(async (req: AuthRequest, res) => {
    const search = singleString(req.query.search);
    const city = singleString(req.query.city);
    const location = singleString(req.query.location) || city;
    const tag = singleString(req.query.tag);
    const category = singleString(req.query.category);
    const purpose = singleString(req.query.purpose);
    const lat = singleString(req.query.lat);
    const lng = singleString(req.query.lng);
    const page = parseInt(stringParam(req.query.page, '1'), 10);
    const limit = Math.min(parseInt(stringParam(req.query.limit, '20'), 10) || 20, 50);
    const skip = (Math.max(page, 1) - 1) * limit;

    const where: any = {};

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (location) where.city = { equals: location, mode: 'insensitive' };

    if (purpose) {
      where.purposes = { has: purpose.toUpperCase() };
    }

    if (category) {
      where.tags = { some: { tag: { category: { slug: { equals: slugify(category), mode: 'insensitive' } } } } };
    } else if (tag) {
      where.tags = {
        some: {
          tag: {
            OR: [
              { slug: { equals: slugify(tag), mode: 'insensitive' } },
              { name: { equals: tag, mode: 'insensitive' } },
            ],
          },
        },
      };
    }

    if (lat && lng) {
      const latitude = parseFloat(lat);
      const longitude = parseFloat(lng);
      if (!isNaN(latitude) && !isNaN(longitude)) {
        where.latitude = { not: null };
        where.longitude = { not: null };
      }
    }

    const [communities, total] = await Promise.all([
      prisma.community.findMany({
        where,
        include: communityListInclude,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.community.count({ where }),
    ]);

    let userMemberships = new Map<string, { role: string; status: string }>();
    if (req.userId) {
      const memberships = await prisma.membership.findMany({
        where: { userId: req.userId },
        select: { communityId: true, role: true, status: true },
      });
      userMemberships = new Map(memberships.map((m) => [m.communityId, { role: m.role, status: m.status }]));
    }

    const result = communities.map((c) => ({
      ...c,
      isMember: userMemberships.has(c.id),
      membership: userMemberships.get(c.id) || null,
    }));

    res.json({
      communities: result,
      pagination: { page: Math.max(page, 1), limit, total },
    });
  })
);

async function findDuplicateCommunity(name: string, city?: string | null) {
  const trimmedName = name.trim();
  const trimmedCity = (city || '').trim();
  if (!trimmedName) return null;

  return prisma.community.findFirst({
    where: {
      name: { equals: trimmedName, mode: 'insensitive' },
      ...(trimmedCity
        ? { city: { equals: trimmedCity, mode: 'insensitive' } }
        : {}),
    },
    select: { id: true, name: true, city: true },
  });
}

async function resolveTagRecords(rawTags: string[] = []) {
  const seen = new Set<string>();
  const resolved: Array<{ id: string }> = [];

  for (const raw of rawTags) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const slug = slugify(trimmed);
    const dedupeKey = slug || trimmed.toLowerCase();
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    let tag = await prisma.tag.findFirst({
      where: {
        OR: [
          { slug },
          { name: { equals: trimmed, mode: 'insensitive' } },
        ],
      },
      select: { id: true },
    });

    if (!tag) {
      try {
        tag = await prisma.tag.create({
          data: { name: trimmed, slug },
          select: { id: true },
        });
      } catch {
        tag = await prisma.tag.findFirst({
          where: {
            OR: [
              { slug },
              { name: { equals: trimmed, mode: 'insensitive' } },
            ],
          },
          select: { id: true },
        });
      }
    }

    if (tag) resolved.push(tag);
  }

  return resolved;
}

router.get(
  '/check-name',
  asyncHandler(async (req, res) => {
    const name = stringParam(req.query.name, '').trim();
    const city = stringParam(req.query.city, '').trim();
    if (!name) {
      res.json({ exists: false });
      return;
    }

    const existing = await findDuplicateCommunity(name, city);
    if (existing) {
      res.json({
        exists: true,
        message: city
          ? `A community named "${existing.name}" already exists in ${existing.city || city}. Please choose a different name.`
          : `A community named "${existing.name}" already exists. Please choose a different name.`,
      });
      return;
    }

    res.json({ exists: false });
  })
);

router.get(
  '/:id',
  optionalAuthenticate,
  asyncHandler(async (req: AuthRequest, res) => {
    const id = paramId(req, 'id');
    const community = await prisma.community.findUnique({
      where: { id },
      include: {
        ...communityDetailInclude,
        events: {
          where: { status: 'PUBLISHED' },
          orderBy: { startTime: 'asc' },
          include: eventListInclude,
          take: 50,
        },
      },
    });

    if (!community) {
      res.status(404).json({ error: 'Community not found' });
      return;
    }

    let membership = null;
    if (req.userId) {
      membership = await prisma.membership.findUnique({
        where: { userId_communityId: { userId: req.userId, communityId: community.id } },
      });
    }

    res.json({ community: { ...community, membership } });
  })
);

router.post(
  '/',
  authenticate,
  asyncHandler(async (req: AuthRequest, res) => {
    const body = createCommunitySchema.parse(req.body);
    const userId = req.userId!;
    const trimmedName = body.name.trim();
    const trimmedCity = body.city?.trim() || undefined;

    const existing = await findDuplicateCommunity(trimmedName, trimmedCity);
    if (existing) {
      res.status(409).json({
        error: trimmedCity
          ? `A community named "${existing.name}" already exists in ${existing.city || trimmedCity}. Please choose a different name.`
          : `A community named "${existing.name}" already exists. Please choose a different name.`,
      });
      return;
    }

    const tagRecords = await resolveTagRecords(body.tags || []);

    const community = await prisma.community.create({
      data: {
        name: trimmedName,
        description: body.description,
        logoUrl: body.logoUrl,
        coverImageUrl: body.coverImageUrl,
        purposes: body.purposes || [],
        city: trimmedCity,
        latitude: body.latitude,
        longitude: body.longitude,
        isPublic: body.isPublic ?? true,
        joinType: body.joinType ?? 'OPEN',
        membershipType: body.membershipType ?? 'FREE',
        membershipFee: body.membershipFee,
        guidelines: body.guidelines,
        ownerId: userId,
        tags: { create: tagRecords.map((tag) => ({ tagId: tag.id })) },
        memberships: {
          create: { userId, role: 'OWNER', status: 'JOINED' },
        },
      },
      include: communityListInclude,
    });

    res.status(201).json({ community });
  })
);

router.patch(
  '/:id',
  authenticate,
  asyncHandler(async (req: AuthRequest, res) => {
    const id = paramId(req, 'id');
    const body = updateCommunitySchema.parse(req.body);
    const userId = req.userId!;

    const community = await prisma.community.findUnique({ where: { id } });
    if (!community) {
      res.status(404).json({ error: 'Community not found' });
      return;
    }

    const membership = await prisma.membership.findUnique({
      where: { userId_communityId: { userId, communityId: community.id } },
    });
    if (!membership || (membership.role !== 'OWNER' && membership.role !== 'ORGANIZER')) {
      res.status(403).json({ error: 'Only community owners or organizers can update' });
      return;
    }

    let tagUpdate: any = undefined;
    if (body.tags) {
      const tagRecords = await resolveTagRecords(body.tags);
      tagUpdate = {
        deleteMany: {},
        create: tagRecords.map((tag) => ({ tagId: tag.id })),
      };
    }

    const updated = await prisma.community.update({
      where: { id },
      data: {
        name: body.name,
        description: body.description,
        logoUrl: body.logoUrl,
        coverImageUrl: body.coverImageUrl,
        purposes: body.purposes,
        city: body.city,
        latitude: body.latitude,
        longitude: body.longitude,
        isPublic: body.isPublic,
        joinType: body.joinType,
        membershipType: body.membershipType,
        membershipFee: body.membershipFee,
        guidelines: body.guidelines,
        tags: tagUpdate,
      },
      include: communityListInclude,
    });

    res.json({ community: updated });
  })
);

router.delete(
  '/:id',
  authenticate,
  asyncHandler(async (req: AuthRequest, res) => {
    const id = paramId(req, 'id');
    const userId = req.userId!;

    const membership = await prisma.membership.findUnique({
      where: { userId_communityId: { userId, communityId: id } },
    });
    ensureOwner(membership);

    await prisma.community.delete({ where: { id } });
    res.status(204).send();
  })
);

router.post(
  '/:id/join',
  authenticate,
  asyncHandler(async (req: AuthRequest, res) => {
    const id = paramId(req, 'id');
    const userId = req.userId!;

    const community = await prisma.community.findUnique({ where: { id } });
    if (!community) {
      res.status(404).json({ error: 'Community not found' });
      return;
    }

    if (community.joinType === 'INVITE_ONLY') {
      res.status(403).json({ error: 'This community is invite only' });
      return;
    }

    const status = community.joinType === 'APPROVAL_REQUIRED' ? 'PENDING' : 'JOINED';

    const membership = await prisma.membership.upsert({
      where: { userId_communityId: { userId, communityId: community.id } },
      update: {},
      create: { userId, communityId: community.id, role: 'MEMBER', status },
    });

    res.json({ membership });
  })
);

router.delete(
  '/:id/membership',
  authenticate,
  asyncHandler(async (req: AuthRequest, res) => {
    const id = paramId(req, 'id');
    const userId = req.userId!;

    const membership = await prisma.membership.findUnique({
      where: { userId_communityId: { userId, communityId: id } },
    });

    if (!membership) {
      res.status(404).json({ error: 'Membership not found' });
      return;
    }

    if (membership.role === 'OWNER') {
      res.status(400).json({ error: 'Owner cannot leave community. Delete the community instead.' });
      return;
    }

    await prisma.membership.delete({
      where: { userId_communityId: { userId, communityId: id } },
    });

    res.status(204).send();
  })
);

router.get(
  '/:id/members',
  authenticate,
  asyncHandler(async (req: AuthRequest, res) => {
    const id = paramId(req, 'id');
    const page = parseInt(stringParam(req.query.page, '1'), 10);
    const limit = Math.min(parseInt(stringParam(req.query.limit, '20'), 10) || 20, 50);
    const skip = (Math.max(page, 1) - 1) * limit;

    const [members, total] = await Promise.all([
      prisma.membership.findMany({
        where: { communityId: id, status: 'JOINED' },
        include: { user: { select: publicUserSelect } },
        skip,
        take: limit,
        orderBy: { joinedAt: 'desc' },
      }),
      prisma.membership.count({ where: { communityId: id, status: 'JOINED' } }),
    ]);

    res.json({ members, pagination: { page: Math.max(page, 1), limit, total } });
  })
);

router.delete(
  '/:id/members/:userId',
  authenticate,
  asyncHandler(async (req: AuthRequest, res) => {
    const id = paramId(req, 'id');
    const targetUserId = paramId(req, 'userId');
    const userId = req.userId!;

    if (targetUserId === userId) {
      res.status(400).json({ error: 'Use leave endpoint to remove yourself' });
      return;
    }

    const membership = await prisma.membership.findUnique({
      where: { userId_communityId: { userId, communityId: id } },
    });
    ensureOwner(membership);

    await prisma.membership.delete({
      where: { userId_communityId: { userId: targetUserId, communityId: id } },
    });

    res.status(204).send();
  })
);

router.get(
  '/:id/media',
  asyncHandler(async (req, res) => {
    const id = paramId(req, 'id');
    const media = await prisma.communityMedia.findMany({
      where: { communityId: id },
      include: { createdBy: { select: publicUserSelect } },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    res.json({ media });
  })
);

router.post(
  '/:id/media',
  authenticate,
  asyncHandler(async (req: AuthRequest, res) => {
    const id = paramId(req, 'id');
    const userId = req.userId!;
    const { url, caption } = req.body as { url: string; caption?: string };
    if (!url || typeof url !== 'string') {
      res.status(400).json({ error: 'Media url is required' });
      return;
    }

    const membership = await prisma.membership.findUnique({
      where: { userId_communityId: { userId, communityId: id } },
    });
    if (!membership || (membership.role !== 'OWNER' && membership.role !== 'ORGANIZER')) {
      res.status(403).json({ error: 'Only community owners or organizers can add media' });
      return;
    }

    const media = await prisma.communityMedia.create({
      data: { communityId: id, url, caption, createdById: userId },
      include: { createdBy: { select: publicUserSelect } },
    });

    res.status(201).json({ media });
  })
);

router.delete(
  '/:id/media/:mediaId',
  authenticate,
  asyncHandler(async (req: AuthRequest, res) => {
    const id = paramId(req, 'id');
    const mediaId = paramId(req, 'mediaId');
    const userId = req.userId!;

    const media = await prisma.communityMedia.findUnique({ where: { id: mediaId } });
    if (!media || media.communityId !== id) {
      res.status(404).json({ error: 'Media not found' });
      return;
    }

    const membership = await prisma.membership.findUnique({
      where: { userId_communityId: { userId, communityId: id } },
    });
    if (!membership || (membership.role !== 'OWNER' && membership.role !== 'ORGANIZER')) {
      res.status(403).json({ error: 'Only community owners or organizers can delete media' });
      return;
    }

    await prisma.communityMedia.delete({ where: { id: mediaId } });
    res.status(204).send();
  })
);

export default router;
