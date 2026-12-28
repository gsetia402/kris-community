import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { authenticate, AuthRequest, createToken } from '../lib/auth';
import { asyncHandler } from '../lib/asyncHandler';
import { updateProfileSchema } from '../lib/validation';
import { omitPassword, slugify, publicUserSelect, singleString } from '../lib/api';

const router = Router();

router.use(authenticate);

router.get(
  '/me',
  asyncHandler(async (req: AuthRequest, res) => {
    const userId = req.userId!;
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        interests: { include: { tag: { include: { category: true } } } },
        _count: {
          select: {
            memberships: true,
            ownedCommunities: true,
            eventRegistrations: true,
          },
        },
      },
    });

    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const [joinedMemberships, ownedCommunities, registeredEvents, tournamentEntries, createdEvents] =
      await Promise.all([
        prisma.membership.findMany({
          where: { userId, status: 'JOINED' },
          select: { communityId: true },
        }),
        prisma.community.findMany({
          where: { ownerId: userId },
          select: { id: true },
        }),
        prisma.eventRegistration.findMany({
          where: { userId, status: 'REGISTERED' },
          select: { eventId: true },
        }),
        prisma.tournamentEntry.findMany({
          where: { captainId: userId, isGuestEntry: false },
          select: { tournament: { select: { eventId: true } } },
        }),
        prisma.event.findMany({
          where: { createdById: userId },
          select: { id: true },
        }),
      ]);

    const communityIds = Array.from(
      new Set([
        ...joinedMemberships.map((m) => m.communityId),
        ...ownedCommunities.map((c) => c.id),
      ])
    );

    const eventIds = new Set<string>([
      ...registeredEvents.map((r) => r.eventId),
      ...tournamentEntries.map((t) => t.tournament.eventId),
      ...createdEvents.map((e) => e.id),
    ]);

    let connectionsCount = 0;
    if (communityIds.length > 0) {
      const fellowMembers = await prisma.membership.findMany({
        where: {
          communityId: { in: communityIds },
          status: 'JOINED',
          userId: { not: userId },
        },
        select: { userId: true },
        distinct: ['userId'],
      });
      connectionsCount = fellowMembers.length;
    }

    const token = createToken({ userId: user.id, email: user.email });
    res.json({
      user: {
        ...omitPassword(user),
        stats: {
          communities: communityIds.length,
          events: eventIds.size,
          connections: connectionsCount,
        },
      },
      token,
    });
  })
);

router.patch(
  '/me',
  asyncHandler(async (req: AuthRequest, res) => {
    const body = updateProfileSchema.parse(req.body);
    const userId = req.userId!;

    const existing = await prisma.user.findUnique({
      where: { id: userId },
      include: { interests: true },
    });
    if (!existing) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    if (body.handle) {
      const taken = await prisma.user.findUnique({ where: { handle: body.handle } });
      if (taken && taken.id !== userId) {
        res.status(409).json({ error: 'Handle already taken' });
        return;
      }
    }

    let interestUpdate: any = undefined;
    if (body.interests) {
      const tags = await Promise.all(
        body.interests.map(async (name) => {
          const trimmedName = name.trim();
          const slug = slugify(trimmedName);
          const category = await prisma.category.findFirst({
            where: { OR: [{ slug }, { name: { equals: trimmedName, mode: 'insensitive' } }] },
          });
          const existingTag = await prisma.tag.findFirst({
            where: { OR: [{ slug }, { name: { equals: trimmedName, mode: 'insensitive' } }] },
          });
          if (existingTag) {
            return category && !existingTag.categoryId
              ? prisma.tag.update({ where: { id: existingTag.id }, data: { categoryId: category.id } })
              : existingTag;
          }
          return prisma.tag.create({
            data: { name: trimmedName, slug, icon: category?.icon || null, categoryId: category?.id },
          });
        })
      );

      interestUpdate = {
        deleteMany: {},
        create: tags.map((tag) => ({ tagId: tag.id })),
      };
    }

    const user = await prisma.user.update({
      where: { id: userId },
      data: {
        name: body.name,
        handle: body.handle,
        bio: body.bio,
        avatarUrl: body.avatarUrl,
        phone: body.phone,
        ageGroup: body.ageGroup,
        gender: body.gender,
        city: body.city,
        latitude: body.latitude,
        longitude: body.longitude,
        interests: interestUpdate,
      },
      include: {
        interests: { include: { tag: { include: { category: true } } } },
        _count: {
          select: {
            memberships: true,
            ownedCommunities: true,
            eventRegistrations: true,
          },
        },
      },
    });

    res.json({ user: omitPassword(user) });
  })
);

router.get(
  '/me/communities',
  asyncHandler(async (req: AuthRequest, res) => {
    const role = singleString(req.query.role);
    const memberships = await prisma.membership.findMany({
      where: {
        userId: req.userId,
        ...(role ? { role: role as any } : {}),
      },
      include: {
        community: {
          include: {
            owner: { select: publicUserSelect },
            tags: { include: { tag: { select: { id: true, name: true, slug: true, icon: true } } } },
            _count: { select: { memberships: true, events: true } },
          },
        },
      },
      orderBy: { joinedAt: 'desc' },
    });

    res.json({ memberships });
  })
);

export default router;
