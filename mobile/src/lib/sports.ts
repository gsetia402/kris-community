export type TournamentCategory = 'SINGLES' | 'DOUBLES' | 'MIXED_DOUBLES' | 'TEAM';

export const RACKET_CATEGORIES: Array<{ value: TournamentCategory; label: string }> = [
  { value: 'SINGLES', label: 'Singles' },
  { value: 'DOUBLES', label: 'Doubles' },
  { value: 'MIXED_DOUBLES', label: 'Mixed Doubles' },
];

const TEAM_SPORT_KEYWORDS = [
  'cricket',
  'football',
  'soccer',
  'basketball',
  'volleyball',
  'hockey',
  'kabaddi',
  'throwball',
  'rugby',
  'baseball',
  'futsal',
  'handball',
  'dodgeball',
  'kho kho',
  'frisbee',
  'polo',
  'lacrosse',
];

const RACKET_SPORT_KEYWORDS = [
  'badminton',
  'tennis',
  'table tennis',
  'tt',
  'pickleball',
  'squash',
  'padel',
  'carrom',
  'pool',
  'snooker',
  'foosball',
  'ping pong',
];

export function isTeamOnlySport(sport: string): boolean {
  const s = (sport || '').trim().toLowerCase();
  if (!s) return false;
  if (TEAM_SPORT_KEYWORDS.some((kw) => s.includes(kw))) return true;
  return false;
}

export function isRacketCategorySport(sport: string): boolean {
  const s = (sport || '').trim().toLowerCase();
  if (!s) return true;
  if (isTeamOnlySport(s)) return false;
  if (RACKET_SPORT_KEYWORDS.some((kw) => s === kw || s.includes(kw))) return true;
  return false;
}

export function formatCategoryLabel(category?: string | null): string {
  if (category === 'SINGLES') return 'Singles';
  if (category === 'DOUBLES') return 'Doubles';
  if (category === 'MIXED_DOUBLES') return 'Mixed Doubles';
  if (category === 'TEAM') return 'Team';
  return category || '';
}
