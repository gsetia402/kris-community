import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { prisma } from '../lib/prisma';
import { createToken } from '../lib/auth';
import { asyncHandler } from '../lib/asyncHandler';
import { registerSchema, loginSchema } from '../lib/validation';
import { omitPassword, slugify } from '../lib/api';

const router = Router();

router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const body = registerSchema.parse(req.body);

    const existing = await prisma.user.findUnique({ where: { email: body.email } });
    if (existing) {
      res.status(409).json({ error: 'Email already registered' });
      return;
    }

    const passwordHash = await bcrypt.hash(body.password, 10);

    const interests = body.interests || [];
    const interestTags = await Promise.all(
      interests.map(async (name) => {
        const slug = slugify(name);
        return prisma.tag.upsert({
          where: { slug },
          update: {},
          create: { name: name.trim(), slug, icon: null },
        });
      })
    );

    const user = await prisma.user.create({
      data: {
        email: body.email,
        passwordHash,
        name: body.name,
        city: body.city,
        latitude: body.latitude,
        longitude: body.longitude,
        interests: {
          create: interestTags.map((tag) => ({ tagId: tag.id })),
        },
      },
      include: { interests: { include: { tag: { include: { category: true } } } } },
    });

    const token = createToken({ userId: user.id, email: user.email });
    res.status(201).json({ user: omitPassword(user), token });
  })
);

router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const body = loginSchema.parse(req.body);

    const user = await prisma.user.findUnique({ where: { email: body.email } });
    if (!user || !user.passwordHash) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    const valid = await bcrypt.compare(body.password, user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    const token = createToken({ userId: user.id, email: user.email });
    res.json({ user: omitPassword(user), token });
  })
);

export default router;
