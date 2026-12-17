export type AvailabilityTone = 'normal' | 'fillingFast' | 'soldOut';

export interface EventAvailability {
  label: string;
  shortLabel: string;
  tone: AvailabilityTone;
  spotsLeft: number | null;
  capacity: number | null;
  booked: number;
  isSoldOut: boolean;
  isFillingFast: boolean;
}

export function getEventAvailability(event: any): EventAvailability {
  const isTournament = Boolean(event?.tournament);
  const capacity: number | null = isTournament
    ? (event.tournament.maxEntries ?? event.maxAttendees ?? null)
    : (event?.maxAttendees ?? null);
  const booked: number = isTournament
    ? (event.tournament._count?.entries ?? event._count?.registrations ?? 0)
    : (event?._count?.registrations ?? 0);

  if (!capacity || capacity <= 0) {
    return {
      label: 'Seats available',
      shortLabel: 'Open',
      tone: 'normal',
      spotsLeft: null,
      capacity: null,
      booked,
      isSoldOut: false,
      isFillingFast: false,
    };
  }

  const spotsLeft = Math.max(capacity - booked, 0);

  if (spotsLeft === 0) {
    return {
      label: 'Sold Out',
      shortLabel: 'Sold Out',
      tone: 'soldOut',
      spotsLeft: 0,
      capacity,
      booked,
      isSoldOut: true,
      isFillingFast: false,
    };
  }

  const isFillingFast = spotsLeft <= 5 || spotsLeft / capacity <= 0.2;
  if (isFillingFast) {
    return {
      label: `Filling Fast · ${spotsLeft} ${spotsLeft === 1 ? 'seat' : 'seats'} left`,
      shortLabel: 'Filling Fast',
      tone: 'fillingFast',
      spotsLeft,
      capacity,
      booked,
      isSoldOut: false,
      isFillingFast: true,
    };
  }

  const seatWord = spotsLeft === 1 ? 'seat' : 'seats';
  return {
    label: `${spotsLeft} ${seatWord} left`,
    shortLabel: `${spotsLeft} ${seatWord} left`,
    tone: 'normal',
    spotsLeft,
    capacity,
    booked,
    isSoldOut: false,
    isFillingFast: false,
  };
}
