import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { authenticate, AuthRequest } from '../lib/auth';
import { asyncHandler } from '../lib/asyncHandler';
import { paramId, publicUserSelect } from '../lib/api';

const router = Router();
router.use(authenticate);

const communityInclude = {
  owner: { select: publicUserSelect },
  tags: { include: { tag: { include: { category: true } } } },
  _count: { select: { memberships: true, events: true } },
};
const eventInclude = {
  community: { select: { id: true, name: true, logoUrl: true, city: true } },
  tags: { include: { tag: { include: { category: true } } } },
  _count: { select: { registrations: true } },
};

router.get('/', asyncHandler(async (req: AuthRequest, res) => {
  const items = await prisma.wishlist.findMany({
    where: { userId: req.userId },
    orderBy: { createdAt: 'desc' },
    include: { community: { include: communityInclude }, event: { include: eventInclude } },
  });
  res.json({
    communities: items.filter((item) => item.community).map((item) => item.community),
    events: items.filter((item) => item.event).map((item) => item.event),
  });
}));

router.post('/communities/:id', asyncHandler(async (req: AuthRequest, res) => {
  const communityId = paramId(req, 'id');
  const community = await prisma.community.findUnique({ where: { id: communityId }, select: { id: true } });
  if (!community) { res.status(404).json({ error: 'Community not found' }); return; }
  const item = await prisma.wishlist.upsert({
    where: { userId_communityId: { userId: req.userId!, communityId } },
    update: {},
    create: { userId: req.userId!, communityId },
  });
  res.status(201).json({ wishlist: item });
}));

router.delete('/communities/:id', asyncHandler(async (req: AuthRequest, res) => {
  const communityId = paramId(req, 'id');
  await prisma.wishlist.deleteMany({ where: { userId: req.userId!, communityId } });
  res.status(204).send();
}));

router.post('/events/:id', asyncHandler(async (req: AuthRequest, res) => {
  const eventId = paramId(req, 'id');
  const event = await prisma.event.findUnique({ where: { id: eventId }, select: { id: true } });
  if (!event) { res.status(404).json({ error: 'Event not found' }); return; }
  const item = await prisma.wishlist.upsert({
    where: { userId_eventId: { userId: req.userId!, eventId } },
    update: {},
    create: { userId: req.userId!, eventId },
  });
  res.status(201).json({ wishlist: item });
}));

router.delete('/events/:id', asyncHandler(async (req: AuthRequest, res) => {
  const eventId = paramId(req, 'id');
  await prisma.wishlist.deleteMany({ where: { userId: req.userId!, eventId } });
  res.status(204).send();
}));

export default router;
