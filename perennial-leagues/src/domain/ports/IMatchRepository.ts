import { Match } from '@/app/utils/stats/types';

export interface IMatchRepository {
    findAllByLeagueAsc(league: string): Promise<Match[]>;
    findAllByLeagueDesc(league: string): Promise<Match[]>;
    findPlayedByLeague(league: string): Promise<Match[]>;
    findByNumeroWithNavigation(league: string, numero: number): Promise<(Match & { prev: number | null; next: number | null }) | null>;
    findByNumero(league: string, numero: number): Promise<Match | null>;
    findPreviousPlayed(league: string, date: string): Promise<Match | null>;
    findExisting(league: string, home: string, away: string, date: string): Promise<Match | null>;
    findLast(league: string): Promise<Match | null>;
    findLastPlayed(): Promise<Match | null>;
    findLastByTeam(league: string, squadra: string, limit: number): Promise<Match[]>;
    findStartDate(league: string): Promise<string | null>;
    findNextDate(league: string, date: string): Promise<string | null>;
    findPreviousDate(league: string, date: string): Promise<string | null>;
    findH2H(league: string, detentore: string, sfidante: string, numero?: string): Promise<{ wond: number; draw: number; wons: number }>;
    findLastDetentore(league: string): Promise<{ detentore: string; data: string; numero: number }[]>;
    countReignsByTeamBeforeNumero(league: string, squadra: string, numero: number): Promise<number>;
    findPlayedAfter(league: string, afterNumero: number): Promise<Match[]>;
    findForSitemap(league: string): Promise<{ numero: number; league: string }[]>;
    insert(match: Match): Promise<void>;
    update(league: string, home: string, away: string, date: string, numero: number, fields: { durata: number; outcome: string; risultato: string; note: string; detentore: string; sfidante: string }): Promise<void>;
    updatePreviousDuration(league: string, beforeNumero: number, durata: number): Promise<void>;
}
