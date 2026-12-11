import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { asyncHandler } from '../lib/asyncHandler';
import { tagSchema } from '../lib/validation';
import { slugify, singleString } from '../lib/api';

const router = Router();

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const search = singleString(req.query.search) || '';
    const tags = await prisma.tag.findMany({
      where: search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { slug: { contains: slugify(search), mode: 'insensitive' } },
            ],
          }
        : undefined,
      take: 200,
      orderBy: { name: 'asc' },
      include: { category: true },
    });

    res.json({ tags });
  })
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const body = tagSchema.parse(req.body);
    const slug = slugify(body.name);

    const tag = await prisma.tag.upsert({
      where: { slug },
      update: { icon: body.icon || undefined },
      create: { name: body.name.trim(), slug, icon: body.icon || null },
    });

    res.status(201).json({ tag });
  })
);

export default router;
