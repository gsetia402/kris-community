import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { authenticate, optionalAuthenticate, AuthRequest } from '../lib/auth';
import { asyncHandler } from '../lib/asyncHandler';
import { tournamentEntrySchema, recordMatchResultSchema } from '../lib/validation';
import { paramId, publicUserSelect } from '../lib/api';

const router = Router();

const tournamentFullInclude = {
  event: {
    select: {
      id: true,
      communityId: true,
      title: true,
      startTime: true,
      endTime: true,
      location: true,
    },
  },
  entries: {
    include: { captain: { select: { ...publicUserSelect, phone: true } } },
    orderBy: [{ seed: 'asc' as const }, { createdAt: 'asc' as const }],
  },
  matches: {
    include: {
      entryA: { include: { captain: { select: publicUserSelect } } },
      entryB: { include: { captain: { select: publicUserSelect } } },
      winner: { include: { captain: { select: publicUserSelect } } },
    },
    orderBy: [{ round: 'asc' as const }, { matchNumber: 'asc' as const }],
  },
};

function computeStandings(entries: any[], matches: any[]) {
  const stats = new Map<
    string,
    { entryId: string; name: string; partnerName: string | null; played: number; won: number; lost: number; points: number }
  >();

  for (const entry of entries) {
    stats.set(entry.id, {
      entryId: entry.id,
      name: entry.name,
      partnerName: entry.partnerName || null,
      played: 0,
      won: 0,
      lost: 0,
      points: 0,
    });
  }

  for (const match of matches) {
    if (match.status !== 'COMPLETED' || !match.winnerEntryId) continue;
    const a = match.entryAId ? stats.get(match.entryAId) : undefined;
    const b = match.entryBId ? stats.get(match.entryBId) : undefined;
    if (a) a.played += 1;
    if (b) b.played += 1;
    if (match.winnerEntryId === match.entryAId) {
      if (a) {
        a.won += 1;
        a.points += 2;
      }
      if (b) b.lost += 1;
    } else if (match.winnerEntryId === match.entryBId) {
      if (b) {
        b.won += 1;
        b.points += 2;
      }
      if (a) a.lost += 1;
    }
  }

  return Array.from(stats.values()).sort((x, y) => {
    if (y.points !== x.points) return y.points - x.points;
    if (y.won !== x.won) return y.won - x.won;
    return x.lost - y.lost;
  });
}

async function isOrganizerForCommunity(userId: string | undefined, communityId: string, eventId?: string) {
  if (!userId) return false;
  const membership = await prisma.membership.findUnique({
    where: { userId_communityId: { userId, communityId } },
    select: { role: true },
  });
  if (membership?.role === 'OWNER' || membership?.role === 'ORGANIZER') {
    return true;
  }
  if (eventId) {
    const [event, reg] = await Promise.all([
      prisma.event.findUnique({ where: { id: eventId }, select: { createdById: true } }),
      prisma.eventRegistration.findUnique({
        where: { userId_eventId: { userId, eventId } },
        select: { status: true, isCoHost: true },
      }),
    ]);
    if (event?.createdById === userId) return true;
    if (reg?.status === 'REGISTERED' && reg?.isCoHost) return true;
  }
  return false;
}

async function buildTournamentResponse(tournamentId: string, userId?: string) {
  const tournament = await prisma.tournament.findUnique({
    where: { id: tournamentId },
    include: tournamentFullInclude,
  });
  if (!tournament) return null;

  const isOrganizer = await isOrganizerForCommunity(userId, tournament.event.communityId, tournament.event.id);
  const myEntries = userId
    ? tournament.entries.filter((e) => e.captainId === userId && !e.isGuestEntry)
    : [];
  const myEntry = myEntries[0] || null;
  const winnerEntry = tournament.winnerEntryId
    ? tournament.entries.find((e) => e.id === tournament.winnerEntryId) || null
    : null;
  const standings = computeStandings(tournament.entries, tournament.matches);

  const safeEntries = isOrganizer
    ? tournament.entries
    : tournament.entries.map((e) => ({
        ...e,
        guestPhone: null,
        captain: e.captain ? { ...e.captain, phone: null } : e.captain,
      }));

  return {
    ...tournament,
    entries: safeEntries,
    winnerEntry,
    standings,
    myEntry,
    myEntries,
    isOrganizer,
  };
}

router.get(
  '/by-event/:eventId',
  optionalAuthenticate,
  asyncHandler(async (req: AuthRequest, res) => {
    const eventId = paramId(req, 'eventId');
    const found = await prisma.tournament.findUnique({
      where: { eventId },
      select: { id: true },
    });
    if (!found) {
      res.status(404).json({ error: 'Tournament not found for this event' });
      return;
    }
    const tournament = await buildTournamentResponse(found.id, req.userId);
    res.json({ tournament });
  })
);

router.get(
  '/:id',
  optionalAuthenticate,
  asyncHandler(async (req: AuthRequest, res) => {
    const id = paramId(req, 'id');
    const tournament = await buildTournamentResponse(id, req.userId);
    if (!tournament) {
      res.status(404).json({ error: 'Tournament not found' });
      return;
    }
    res.json({ tournament });
  })
);

router.post(
  '/:id/entries',
  authenticate,
  asyncHandler(async (req: AuthRequest, res) => {
    const id = paramId(req, 'id');
    const userId = req.userId!;
    const body = tournamentEntrySchema.parse(req.body || {});

    const tournament = await prisma.tournament.findUnique({
      where: { id },
      include: {
        event: {
          select: {
            id: true,
            communityId: true,
            community: { select: { membershipType: true, joinType: true } },
          },
        },
        _count: { select: { entries: true } },
      },
    });
    if (!tournament) {
      res.status(404).json({ error: 'Tournament not found' });
      return;
    }
    if (tournament.status !== 'REGISTRATION_OPEN') {
      res.status(409).json({ error: 'Tournament registration is closed' });
      return;
    }

    const isOrganizer = await isOrganizerForCommunity(userId, tournament.event.communityId, tournament.event.id);
    const isGuestEntry = Boolean(body.isGuestEntry);
    if (isGuestEntry && !isOrganizer) {
      res.status(403).json({ error: 'Only the event host or organizer can register entries on behalf of others' });
      return;
    }

    if (!isOrganizer) {
      const membership = await prisma.membership.findUnique({
        where: { userId_communityId: { userId, communityId: tournament.event.communityId } },
        select: { status: true },
      });
      if (!membership || membership.status !== 'JOINED') {
        if (tournament.event.community?.membershipType === 'FREE') {
          await prisma.membership.upsert({
            where: { userId_communityId: { userId, communityId: tournament.event.communityId } },
            update: { status: 'JOINED' },
            create: {
              userId,
              communityId: tournament.event.communityId,
              role: 'MEMBER',
              status: 'JOINED',
            },
          });
        } else {
          res.status(403).json({ error: 'Join the community before registering for this tournament' });
          return;
        }
      }
    }

    const entryName = body.name.trim();
    if (!entryName) {
      res.status(400).json({ error: 'Team or player name is required' });
      return;
    }

    const category = body.category || tournament.categories?.[0] || tournament.entryType;
    const partnerName = body.partnerName?.trim() || null;
    const guestPhone = body.guestPhone?.trim() || null;
    const members = (body.members || []).map((m) => m.trim()).filter(Boolean);

    const existing = !isGuestEntry
      ? await prisma.tournamentEntry.findFirst({
          where: {
            tournamentId: id,
            captainId: userId,
            isGuestEntry: false,
            ...(category ? { category } : {}),
          },
        })
      : null;

    if (!existing && tournament._count.entries >= tournament.maxEntries) {
      res.status(409).json({ error: 'Tournament is full' });
      return;
    }

    const entry = existing
      ? await prisma.tournamentEntry.update({
          where: { id: existing.id },
          data: { name: entryName, category, partnerName, members },
          include: { captain: { select: publicUserSelect } },
        })
      : await prisma.tournamentEntry.create({
          data: {
            tournamentId: id,
            captainId: userId,
            name: entryName,
            category,
            partnerName,
            members,
            isGuestEntry,
            guestPhone,
          },
          include: { captain: { select: publicUserSelect } },
        });

    if (!isGuestEntry) {
      await prisma.eventRegistration.upsert({
        where: { userId_eventId: { userId, eventId: tournament.event.id } },
        update: { status: 'REGISTERED', withdrawReason: null },
        create: { userId, eventId: tournament.event.id, status: 'REGISTERED' },
      });
    }

    const updated = await buildTournamentResponse(id, userId);
    res.status(201).json({ entry, tournament: updated });
  })
);

router.delete(
  '/:id/entries/me',
  authenticate,
  asyncHandler(async (req: AuthRequest, res) => {
    const id = paramId(req, 'id');
    const userId = req.userId!;

    const tournament = await prisma.tournament.findUnique({
      where: { id },
      include: { event: { select: { id: true } } },
    });
    if (!tournament) {
      res.status(404).json({ error: 'Tournament not found' });
      return;
    }
    if (tournament.status !== 'REGISTRATION_OPEN') {
      res.status(409).json({ error: 'Cannot withdraw after fixtures have been generated' });
      return;
    }

    const rawReason =
      typeof req.body?.reason === 'string'
        ? req.body.reason
        : typeof req.query.reason === 'string'
          ? req.query.reason
          : '';
    const withdrawReason = rawReason.trim().slice(0, 500) || null;

    await prisma.tournamentEntry.deleteMany({
      where: { tournamentId: id, captainId: userId, isGuestEntry: false },
    });
    await prisma.eventRegistration.updateMany({
      where: { userId, eventId: tournament.event.id },
      data: { status: 'CANCELLED', isCoHost: false, withdrawReason },
    });

    const updated = await buildTournamentResponse(id, userId);
    res.json({ tournament: updated });
  })
);

router.delete(
  '/:id/entries/:entryId',
  authenticate,
  asyncHandler(async (req: AuthRequest, res) => {
    const id = paramId(req, 'id');
    const entryId = paramId(req, 'entryId');
    const userId = req.userId!;

    const tournament = await prisma.tournament.findUnique({
      where: { id },
      include: { event: { select: { id: true, communityId: true } } },
    });
    if (!tournament) {
      res.status(404).json({ error: 'Tournament not found' });
      return;
    }
    if (!(await isOrganizerForCommunity(userId, tournament.event.communityId, tournament.event.id))) {
      res.status(403).json({ error: 'Only community owners or organizers can remove entries' });
      return;
    }
    if (tournament.status !== 'REGISTRATION_OPEN') {
      res.status(409).json({ error: 'Cannot remove entries after fixtures have been generated' });
      return;
    }

    const entry = await prisma.tournamentEntry.findUnique({ where: { id: entryId } });
    if (entry && entry.tournamentId === id) {
      await prisma.tournamentEntry.delete({ where: { id: entryId } });
      await prisma.eventRegistration.updateMany({
        where: { userId: entry.captainId, eventId: tournament.event.id },
        data: { status: 'CANCELLED' },
      });
    }

    const updated = await buildTournamentResponse(id, userId);
    res.json({ tournament: updated });
  })
);

router.post(
  '/:id/generate-fixtures',
  authenticate,
  asyncHandler(async (req: AuthRequest, res) => {
    const id = paramId(req, 'id');
    const userId = req.userId!;

    const tournament = await prisma.tournament.findUnique({
      where: { id },
      include: {
        event: { select: { id: true, communityId: true } },
        entries: { orderBy: { createdAt: 'asc' } },
      },
    });
    if (!tournament) {
      res.status(404).json({ error: 'Tournament not found' });
      return;
    }
    if (!(await isOrganizerForCommunity(userId, tournament.event.communityId, tournament.event.id))) {
      res.status(403).json({ error: 'Only community owners or organizers can generate fixtures' });
      return;
    }
    if (tournament.entries.length < 2) {
      res.status(400).json({ error: 'At least 2 entries are required to generate fixtures' });
      return;
    }

    const entries = tournament.entries;

    await prisma.$transaction(async (tx) => {
      await tx.tournamentMatch.deleteMany({ where: { tournamentId: id } });

      for (let i = 0; i < entries.length; i++) {
        await tx.tournamentEntry.update({
          where: { id: entries[i].id },
          data: { seed: i + 1 },
        });
      }

      if (tournament.format === 'KNOCKOUT') {
        const bracketSize = Math.pow(2, Math.ceil(Math.log2(entries.length)));
        const totalRounds = Math.log2(bracketSize);

        // Create rounds from Final down to Round 1 so nextMatchId links are ready
        const roundMatches = new Map<number, Array<{ id: string }>>();
        for (let r = totalRounds; r >= 1; r--) {
          const count = Math.pow(2, totalRounds - r);
          const nextRound = roundMatches.get(r + 1);
          const created: Array<{ id: string }> = [];
          for (let m = 1; m <= count; m++) {
            const parent = nextRound ? nextRound[Math.floor((m - 1) / 2)] : null;
            const slot = nextRound ? (m % 2 === 1 ? 'A' : 'B') : null;
            const match = await tx.tournamentMatch.create({
              data: {
                tournamentId: id,
                round: r,
                matchNumber: m,
                nextMatchId: parent?.id || null,
                nextMatchSlot: slot,
              },
              select: { id: true },
            });
            created.push(match);
          }
          roundMatches.set(r, created);
        }

        // Pair Round 1 slots (fill matches evenly so byes go to top seeds)
        const r1Matches = roundMatches.get(1)!;
        const r2Matches = roundMatches.get(2) || [];
        const padded: Array<string | null> = [...entries.map((e) => e.id)];
        while (padded.length < bracketSize) padded.push(null);

        for (let i = 0; i < r1Matches.length; i++) {
          const entryAId = padded[i];
          const entryBId = padded[bracketSize - 1 - i];
          const matchId = r1Matches[i].id;

          if (entryAId && !entryBId) {
            await tx.tournamentMatch.update({
              where: { id: matchId },
              data: { entryAId, entryBId: null, winnerEntryId: entryAId, status: 'BYE' },
            });
            if (r2Matches.length > 0) {
              const parent = r2Matches[Math.floor(i / 2)];
              const field = i % 2 === 0 ? 'entryAId' : 'entryBId';
              await tx.tournamentMatch.update({
                where: { id: parent.id },
                data: { [field]: entryAId },
              });
            }
          } else {
            await tx.tournamentMatch.update({
              where: { id: matchId },
              data: { entryAId, entryBId, status: 'SCHEDULED' },
            });
          }
        }
      } else {
        // ROUND_ROBIN using standard circle method
        const list: Array<string | null> = entries.map((e) => e.id);
        if (list.length % 2 === 1) list.push(null);
        const n = list.length;
        const rounds = n - 1;
        const half = n / 2;

        const rotating = [...list];
        for (let r = 1; r <= rounds; r++) {
          let matchNumber = 1;
          for (let i = 0; i < half; i++) {
            const a = rotating[i];
            const b = rotating[n - 1 - i];
            if (!a || !b) continue;
            await tx.tournamentMatch.create({
              data: {
                tournamentId: id,
                round: r,
                matchNumber,
                entryAId: a,
                entryBId: b,
                status: 'SCHEDULED',
              },
            });
            matchNumber += 1;
          }
          // Rotate all except index 0
          const last = rotating.pop()!;
          rotating.splice(1, 0, last);
        }
      }

      await tx.tournament.update({
        where: { id },
        data: { status: 'IN_PROGRESS', winnerEntryId: null },
      });
    });

    const updated = await buildTournamentResponse(id, userId);
    res.json({ tournament: updated });
  })
);

router.patch(
  '/:id/matches/:matchId',
  authenticate,
  asyncHandler(async (req: AuthRequest, res) => {
    const id = paramId(req, 'id');
    const matchId = paramId(req, 'matchId');
    const userId = req.userId!;
    const body = recordMatchResultSchema.parse(req.body);

    const tournament = await prisma.tournament.findUnique({
      where: { id },
      include: { event: { select: { id: true, communityId: true } } },
    });
    if (!tournament) {
      res.status(404).json({ error: 'Tournament not found' });
      return;
    }
    if (!(await isOrganizerForCommunity(userId, tournament.event.communityId, tournament.event.id))) {
      res.status(403).json({ error: 'Only community owners or organizers can record match scores' });
      return;
    }

    const match = await prisma.tournamentMatch.findUnique({ where: { id: matchId } });
    if (!match || match.tournamentId !== id) {
      res.status(404).json({ error: 'Match not found' });
      return;
    }
    if (!match.entryAId || !match.entryBId) {
      res.status(400).json({ error: 'Both competitors must be assigned before recording a result' });
      return;
    }
    if (body.winnerEntryId !== match.entryAId && body.winnerEntryId !== match.entryBId) {
      res.status(400).json({ error: 'Winner must be one of the two competitors in this match' });
      return;
    }

    await prisma.$transaction(async (tx) => {
      await tx.tournamentMatch.update({
        where: { id: matchId },
        data: {
          scoreA: body.scoreA?.trim() || null,
          scoreB: body.scoreB?.trim() || null,
          winnerEntryId: body.winnerEntryId,
          court: body.court?.trim() || match.court,
          status: 'COMPLETED',
        },
      });

      if (tournament.format === 'KNOCKOUT') {
        if (match.nextMatchId && match.nextMatchSlot) {
          const field = match.nextMatchSlot === 'A' ? 'entryAId' : 'entryBId';
          await tx.tournamentMatch.update({
            where: { id: match.nextMatchId },
            data: { [field]: body.winnerEntryId },
          });
        } else {
          // Final match completed
          await tx.tournament.update({
            where: { id },
            data: { status: 'COMPLETED', winnerEntryId: body.winnerEntryId },
          });
        }
      } else {
        const remaining = await tx.tournamentMatch.count({
          where: { tournamentId: id, status: 'SCHEDULED' },
        });
        if (remaining === 0) {
          const [allEntries, allMatches] = await Promise.all([
            tx.tournamentEntry.findMany({ where: { tournamentId: id } }),
            tx.tournamentMatch.findMany({ where: { tournamentId: id } }),
          ]);
          const standings = computeStandings(allEntries, allMatches);
          await tx.tournament.update({
            where: { id },
            data: {
              status: 'COMPLETED',
              winnerEntryId: standings[0]?.entryId || null,
            },
          });
        }
      }
    });

    const updated = await buildTournamentResponse(id, userId);
    res.json({ tournament: updated });
  })
);

export default router;
