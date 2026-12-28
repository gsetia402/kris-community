import { api } from './client';

export type TournamentFormat = 'KNOCKOUT' | 'ROUND_ROBIN';
export type TournamentEntryType = 'SINGLES' | 'DOUBLES' | 'TEAM';
export type TournamentCategory = 'SINGLES' | 'DOUBLES' | 'MIXED_DOUBLES' | 'TEAM';

export interface TournamentConfigInput {
  sport: string;
  format?: TournamentFormat;
  entryType: TournamentEntryType;
  categories?: TournamentCategory[];
  teamSize?: number;
  maxEntries: number;
  prizePool?: string;
  rules?: string;
}

export interface RegisterTournamentEntryInput {
  name: string;
  category?: TournamentCategory;
  partnerName?: string;
  members?: string[];
  isGuestEntry?: boolean;
  guestPhone?: string;
}

export interface RecordMatchResultInput {
  scoreA?: string;
  scoreB?: string;
  winnerEntryId: string;
  court?: string;
}

export const tournamentsApi = {
  getByEvent: (eventId: string) => api.get(`/tournaments/by-event/${eventId}`),
  get: (id: string) => api.get(`/tournaments/${id}`),
  registerEntry: (id: string, data: RegisterTournamentEntryInput) =>
    api.post(`/tournaments/${id}/entries`, data),
  withdraw: (id: string, reason?: string) =>
    api.delete(`/tournaments/${id}/entries/me`, { data: reason ? { reason } : undefined }),
  removeEntry: (id: string, entryId: string) =>
    api.delete(`/tournaments/${id}/entries/${entryId}`),
  generateFixtures: (id: string) =>
    api.post(`/tournaments/${id}/generate-fixtures`),
  recordMatch: (id: string, matchId: string, data: RecordMatchResultInput) =>
    api.patch(`/tournaments/${id}/matches/${matchId}`, data),
};
