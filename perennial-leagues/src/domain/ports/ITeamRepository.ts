import { SquadraState } from '@/app/utils/stats/types';

export interface ITeamRepository {
    findAllByLeague(league: string): Promise<SquadraState[]>;
    findByName(league: string, name: string): Promise<SquadraState | null>;
    findWithRankings(league: string, squadra: string): Promise<Record<string, unknown> | null>;
    findNoTitles(league: string): Promise<{ squadra: string; sfide: number; colore_primario: string; colore_secondario: string }[]>;
    findByAlias(league: string, alias: string): Promise<string | null>;
    findColors(league: string, squadra: string): Promise<{ squadra: string; colore_primario: string; colore_secondario: string } | null>;
    findForSitemap(league: string): Promise<{ squadra: string; league: string }[]>;
    insertTeam(league: string, name: string, initial: Partial<SquadraState>): Promise<void>;
    updateTeamStats(league: string, name: string, fields: Partial<SquadraState>): Promise<void>;
    updateColors(league: string, squadra: string, primario: string, secondario: string): Promise<void>;
    updateAliases(league: string, squadra: string, aliases: string[]): Promise<void>;
    insertFull(league: string, body: { squadra: string; durata: number }): Promise<void>;
    updateFull(league: string, body: { squadra: string; durata: number; mb: string }): Promise<boolean>;
    resetLeague(league: string): Promise<void>;
}
