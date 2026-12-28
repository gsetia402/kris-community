import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { authenticate, optionalAuthenticate, AuthRequest } from '../lib/auth';
import { asyncHandler } from '../lib/asyncHandler';
import { createEventSchema } from '../lib/validation';
import { stringParam, singleString, paramId, publicUserSelect, slugify } from '../lib/api';

const router = Router();

const communityEventInclude = {
  owner: { select: publicUserSelect },
  tags: { include: { tag: { include: { category: true } } } },
  _count: { select: { memberships: true } },
};

const tournamentSummaryInclude = {
  include: {
    _count: { select: { entries: true, matches: true } },
  },
};

const eventInclude = {
  community: {
    include: {
      ...communityEventInclude,
      media: { orderBy: { createdAt: 'desc' as const }, take: 6 },
    },
  },
  createdBy: { select: publicUserSelect },
  tags: { include: { tag: { include: { category: true } } } },
  tournament: tournamentSummaryInclude,
  _count: { select: { registrations: true } },
};

const listEventInclude = {
  community: {
    select: {
      id: true,
      name: true,
      logoUrl: true,
      _count: { select: { memberships: true } },
    },
  },
  createdBy: { select: publicUserSelect },
  tags: { include: { tag: { include: { category: true } } } },
  tournament: tournamentSummaryInclude,
  _count: { select: { registrations: true } },
};

router.get(
  '/',
  optionalAuthenticate,
  asyncHandler(async (req: AuthRequest, res) => {
    const communityId = singleString(req.query.communityId);
    const search = singleString(req.query.search);
    const city = singleString(req.query.city);
    const location = singleString(req.query.location) || city;
    const destination = singleString(req.query.destination);
    const category = singleString(req.query.category);
    const page = parseInt(stringParam(req.query.page, '1'), 10);
    const limit = Math.min(parseInt(stringParam(req.query.limit, '20'), 10) || 20, 50);
    const skip = (Math.max(page, 1) - 1) * limit;

    const where: any = { status: 'PUBLISHED' };
    if (communityId) where.communityId = communityId;
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { location: { contains: search, mode: 'insensitive' } },
        { destination: { contains: search, mode: 'insensitive' } },
      ];
    }
    if (location || destination) {
      where.AND = [
        ...(location ? [{ OR: [
          { location: { contains: location, mode: 'insensitive' } },
          { community: { city: { equals: location, mode: 'insensitive' } } },
        ] }] : []),
        ...(destination ? [{ destination: { contains: destination, mode: 'insensitive' } }] : []),
      ];
    }
    if (category) {
      where.tags = { some: { tag: { category: { slug: { equals: slugify(category), mode: 'insensitive' } } } } };
    }

    const [events, total] = await Promise.all([
      prisma.event.findMany({
        where,
        include: listEventInclude,
        skip,
        take: limit,
        orderBy: { startTime: 'asc' },
      }),
      prisma.event.count({ where }),
    ]);

    let registrations = new Set<string>();
    if (req.userId) {
      const regs = await prisma.eventRegistration.findMany({
        where: { userId: req.userId, status: 'REGISTERED' },
        select: { eventId: true },
      });
      registrations = new Set(regs.map((r) => r.eventId));
    }

    const result = events.map((e) => ({ ...e, isRegistered: registrations.has(e.id) }));

    res.json({
      events: result,
      pagination: { page: Math.max(page, 1), limit, total },
    });
  })
);

router.get(
  '/:id',
  optionalAuthenticate,
  asyncHandler(async (req: AuthRequest, res) => {
    const id = paramId(req, 'id');
    const event = await prisma.event.findUnique({
      where: { id },
      include: eventInclude,
    });

    if (!event) {
      res.status(404).json({ error: 'Event not found' });
      return;
    }

    let isRegistered = false;
    let isCoHost = false;
    let communityMembership = null;
    if (req.userId) {
      const [reg, membership] = await Promise.all([
        prisma.eventRegistration.findUnique({
          where: { userId_eventId: { userId: req.userId, eventId: event.id } },
        }),
        prisma.membership.findUnique({
          where: { userId_communityId: { userId: req.userId, communityId: event.communityId } },
          select: { role: true, status: true },
        }),
      ]);
      isRegistered = reg?.status === 'REGISTERED';
      isCoHost = isRegistered && Boolean(reg?.isCoHost);
      communityMembership = membership;
    }

    const isCommunityOwner = communityMembership?.role === 'OWNER';
    const isHost = Boolean(req.userId && (event.createdById === req.userId || isCommunityOwner));
    const canManageEvent = isHost || isCoHost;

    const [coHosts, registrations] = await Promise.all([
      prisma.eventRegistration.findMany({
        where: { eventId: event.id, status: 'REGISTERED', isCoHost: true },
        include: { user: { select: publicUserSelect } },
        orderBy: { createdAt: 'asc' },
      }),
      canManageEvent
        ? prisma.eventRegistration.findMany({
            where: { eventId: event.id, status: 'REGISTERED' },
            include: { user: { select: publicUserSelect } },
            orderBy: [{ isCoHost: 'desc' }, { createdAt: 'asc' }],
            take: 100,
          })
        : Promise.resolve(undefined),
    ]);

    res.json({
      event: {
        ...event,
        isRegistered,
        isHost,
        isCoHost,
        coHosts: coHosts.map((c) => c.user),
        community: { ...event.community, membership: communityMembership },
        ...(canManageEvent ? { registrations } : {}),
      },
    });
  })
);

router.get(
  '/communities/:communityId/events',
  optionalAuthenticate,
  asyncHandler(async (req: AuthRequest, res) => {
    const communityId = paramId(req, 'communityId');
    const page = parseInt(stringParam(req.query.page, '1'), 10);
    const limit = Math.min(parseInt(stringParam(req.query.limit, '20'), 10) || 20, 50);
    const skip = (Math.max(page, 1) - 1) * limit;

    const [events, total] = await Promise.all([
      prisma.event.findMany({
        where: { communityId },
        include: listEventInclude,
        skip,
        take: limit,
        orderBy: { startTime: 'asc' },
      }),
      prisma.event.count({ where: { communityId } }),
    ]);

    let registrations = new Set<string>();
    if (req.userId) {
      const regs = await prisma.eventRegistration.findMany({
        where: { userId: req.userId, status: 'REGISTERED' },
        select: { eventId: true },
      });
      registrations = new Set(regs.map((r) => r.eventId));
    }

    const result = events.map((e) => ({ ...e, isRegistered: registrations.has(e.id) }));

    res.json({
      events: result,
      pagination: { page: Math.max(page, 1), limit, total },
    });
  })
);

router.post(
  '/communities/:communityId/events',
  authenticate,
  asyncHandler(async (req: AuthRequest, res) => {
    const communityId = paramId(req, 'communityId');
    const body = createEventSchema.parse(req.body);
    const userId = req.userId!;

    const community = await prisma.community.findUnique({
      where: { id: communityId },
      include: { memberships: { where: { userId } } },
    });

    if (!community) {
      res.status(404).json({ error: 'Community not found' });
      return;
    }

    const membership = community.memberships[0];
    if (!membership || (membership.role !== 'OWNER' && membership.role !== 'ORGANIZER')) {
      res.status(403).json({ error: 'Only community owners or organizers can create events' });
      return;
    }

    const tagRecords = [];
    for (const rawName of body.tags || []) {
      const trimmed = rawName.trim();
      if (!trimmed) continue;
      const slug = slugify(trimmed);
      let tag = await prisma.tag.findFirst({
        where: {
          OR: [
            { slug },
            { name: { equals: trimmed, mode: 'insensitive' } },
          ],
        },
      });
      if (!tag) {
        tag = await prisma.tag.create({ data: { name: trimmed, slug } });
      }
      tagRecords.push(tag);
    }

    const event = await prisma.event.create({
      data: {
        communityId,
        title: body.title,
        description: body.description,
        coverImageUrl: body.coverImageUrl,
        type: body.type || 'FREE',
        price: body.price,
        currency: body.currency,
        location: body.location,
        destination: body.destination,
        latitude: body.latitude,
        longitude: body.longitude,
        destinationLatitude: body.destinationLatitude,
        destinationLongitude: body.destinationLongitude,
        startTime: body.startTime ? new Date(body.startTime) : null,
        endTime: body.endTime ? new Date(body.endTime) : null,
        maxAttendees: body.maxAttendees ?? body.tournament?.maxEntries,
        status: body.status || 'PUBLISHED',
        createdById: userId,
        tags: { create: tagRecords.map((tag) => ({ tagId: tag.id })) },
        ...(body.tournament
          ? {
              tournament: {
                create: {
                  sport: body.tournament.sport.trim(),
                  format: body.tournament.format,
                  entryType: body.tournament.entryType,
                  categories:
                    body.tournament.categories && body.tournament.categories.length > 0
                      ? body.tournament.categories
                      : [body.tournament.entryType],
                  teamSize:
                    body.tournament.teamSize ??
                    (body.tournament.entryType === 'DOUBLES'
                      ? 2
                      : body.tournament.entryType === 'TEAM'
                        ? 5
                        : 1),
                  maxEntries: body.tournament.maxEntries,
                  prizePool: body.tournament.prizePool?.trim() || null,
                  rules: body.tournament.rules?.trim() || null,
                },
              },
            }
          : {}),
      },
      include: eventInclude,
    });

    res.status(201).json({ event });
  })
);

router.patch(
  '/:id',
  authenticate,
  asyncHandler(async (req: AuthRequest, res) => {
    const id = paramId(req, 'id');
    const userId = req.userId!;
    const existing = await prisma.event.findUnique({
      where: { id },
      select: { id: true, communityId: true, createdById: true },
    });
    if (!existing) {
      res.status(404).json({ error: 'Event not found' });
      return;
    }

    const membership = await prisma.membership.findUnique({
      where: { userId_communityId: { userId, communityId: existing.communityId } },
      select: { role: true },
    });
    const isHost = existing.createdById === userId || membership?.role === 'OWNER';
    if (!isHost) {
      res.status(403).json({ error: 'Only the event host or community owner can edit this event' });
      return;
    }

    const body = createEventSchema.partial().parse(req.body || {});
    const updated = await prisma.event.update({
      where: { id },
      data: {
        ...(body.title !== undefined ? { title: body.title.trim() } : {}),
        ...(body.description !== undefined ? { description: body.description } : {}),
        ...(body.coverImageUrl !== undefined ? { coverImageUrl: body.coverImageUrl } : {}),
        ...(body.type !== undefined ? { type: body.type } : {}),
        ...(body.price !== undefined ? { price: body.price } : {}),
        ...(body.currency !== undefined ? { currency: body.currency } : {}),
        ...(body.location !== undefined ? { location: body.location } : {}),
        ...(body.destination !== undefined ? { destination: body.destination } : {}),
        ...(body.maxAttendees !== undefined ? { maxAttendees: body.maxAttendees } : {}),
        ...(body.startTime !== undefined ? { startTime: new Date(body.startTime) } : {}),
        ...(body.endTime !== undefined ? { endTime: new Date(body.endTime) } : {}),
        ...(body.status !== undefined ? { status: body.status } : {}),
      },
    });

    if (body.tournament) {
      await prisma.tournament.updateMany({
        where: { eventId: id },
        data: {
          ...(body.tournament.sport ? { sport: body.tournament.sport.trim() } : {}),
          ...(body.tournament.maxEntries ? { maxEntries: body.tournament.maxEntries } : {}),
          ...(body.tournament.prizePool !== undefined ? { prizePool: body.tournament.prizePool } : {}),
          ...(body.tournament.rules !== undefined ? { rules: body.tournament.rules } : {}),
        },
      });
    }

    res.json({ event: updated });
  })
);

router.delete(
  '/:id',
  authenticate,
  asyncHandler(async (req: AuthRequest, res) => {
    const id = paramId(req, 'id');
    const userId = req.userId!;
    const existing = await prisma.event.findUnique({
      where: { id },
      select: { id: true, communityId: true, createdById: true },
    });
    if (!existing) {
      res.status(404).json({ error: 'Event not found' });
      return;
    }

    const membership = await prisma.membership.findUnique({
      where: { userId_communityId: { userId, communityId: existing.communityId } },
      select: { role: true },
    });
    const isHost = existing.createdById === userId || membership?.role === 'OWNER';
    if (!isHost) {
      res.status(403).json({ error: 'Only the event host or community owner can delete this event' });
      return;
    }

    await prisma.event.delete({ where: { id } });
    res.status(204).send();
  })
);

router.post(
  '/:id/register',
  authenticate,
  asyncHandler(async (req: AuthRequest, res) => {
    const id = paramId(req, 'id');
    const userId = req.userId!;

    const event = await prisma.event.findUnique({
      where: { id },
      include: {
        community: { select: { membershipType: true, joinType: true } },
        _count: { select: { registrations: { where: { status: 'REGISTERED' } } } },
      },
    });
    if (!event) {
      res.status(404).json({ error: 'Event not found' });
      return;
    }

    const membership = await prisma.membership.findUnique({
      where: { userId_communityId: { userId, communityId: event.communityId } },
      select: { status: true },
    });
    if (!membership || membership.status !== 'JOINED') {
      if (event.community?.membershipType === 'FREE') {
        await prisma.membership.upsert({
          where: { userId_communityId: { userId, communityId: event.communityId } },
          update: { status: 'JOINED' },
          create: {
            userId,
            communityId: event.communityId,
            role: 'MEMBER',
            status: 'JOINED',
          },
        });
      } else {
        res.status(403).json({ error: 'Join the community before registering for this event' });
        return;
      }
    }

    if (event.maxAttendees && event._count.registrations >= event.maxAttendees) {
      res.status(409).json({ error: 'Event is full' });
      return;
    }

    const registration = await prisma.eventRegistration.upsert({
      where: { userId_eventId: { userId, eventId: id } },
      update: { status: 'REGISTERED', withdrawReason: null },
      create: { userId, eventId: id, status: 'REGISTERED' },
    });

    res.status(201).json({ registration });
  })
);

router.patch(
  '/:id/registrations/:userId/co-host',
  authenticate,
  asyncHandler(async (req: AuthRequest, res) => {
    const eventId = paramId(req, 'id');
    const targetUserId = paramId(req, 'userId');
    const requesterId = req.userId!;
    const isCoHost = Boolean(req.body?.isCoHost);

    const event = await prisma.event.findUnique({
      where: { id: eventId },
      select: { communityId: true, createdById: true },
    });
    if (!event) {
      res.status(404).json({ error: 'Event not found' });
      return;
    }

    const membership = await prisma.membership.findUnique({
      where: { userId_communityId: { userId: requesterId, communityId: event.communityId } },
      select: { role: true },
    });
    const isHost = event.createdById === requesterId || membership?.role === 'OWNER';
    if (!isHost) {
      res.status(403).json({ error: 'Only the event host can manage co-hosts' });
      return;
    }

    const existing = await prisma.eventRegistration.findUnique({
      where: { userId_eventId: { userId: targetUserId, eventId } },
    });
    if (!existing || existing.status !== 'REGISTERED') {
      res.status(404).json({ error: 'Member is not registered for this event' });
      return;
    }

    const registration = await prisma.eventRegistration.update({
      where: { userId_eventId: { userId: targetUserId, eventId } },
      data: { isCoHost },
      include: { user: { select: publicUserSelect } },
    });

    res.json({ registration });
  })
);

router.delete(
  '/:id/registrations/:userId',
  authenticate,
  asyncHandler(async (req: AuthRequest, res) => {
    const eventId = paramId(req, 'id');
    const targetUserId = paramId(req, 'userId');
    const ownerId = req.userId!;
    const event = await prisma.event.findUnique({
      where: { id: eventId },
      select: { communityId: true, createdById: true },
    });
    if (!event) {
      res.status(404).json({ error: 'Event not found' });
      return;
    }
    const membership = await prisma.membership.findUnique({
      where: { userId_communityId: { userId: ownerId, communityId: event.communityId } },
      select: { role: true },
    });
    if (membership?.role !== 'OWNER' && event.createdById !== ownerId) {
      res.status(403).json({ error: 'Only the event host can remove event members' });
      return;
    }
    await prisma.eventRegistration.updateMany({
      where: { eventId, userId: targetUserId },
      data: { status: 'CANCELLED', isCoHost: false },
    });
    res.status(204).send();
  })
);

router.delete(
  '/:id/register',
  authenticate,
  asyncHandler(async (req: AuthRequest, res) => {
    const id = paramId(req, 'id');
    const userId = req.userId!;
    const rawReason =
      typeof req.body?.reason === 'string'
        ? req.body.reason
        : typeof req.query.reason === 'string'
          ? req.query.reason
          : '';
    const withdrawReason = rawReason.trim().slice(0, 500) || null;

    await prisma.eventRegistration.updateMany({
      where: { userId, eventId: id },
      data: { status: 'CANCELLED', isCoHost: false, withdrawReason },
    });

    res.status(204).send();
  })
);

export default router;
