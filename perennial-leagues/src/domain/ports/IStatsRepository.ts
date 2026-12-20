import { StatRow } from '@/app/utils/stats/types';

export interface IStatsRepository {
    // ---- used by stat module persist() methods ----
    insert(row: StatRow, league: string): Promise<void>;
    deleteByPattern(league: string, pattern: string): Promise<void>;
    deleteByStatAndTeam(league: string, squadra: string, statistica: string): Promise<void>;
    existsByStat(league: string, statistica: string): Promise<boolean>;
    existsByStatAndTeam(league: string, statistica: string, squadra: string): Promise<boolean>;
    existsByPatternAndTeam(league: string, pattern: string, squadra: string): Promise<boolean>;
    updateByStat(league: string, statistica: string, fields: Partial<StatRow>): Promise<void>;
    updateByStatAndTeam(league: string, statistica: string, squadra: string, fields: Partial<StatRow>): Promise<void>;
    updateByPatternAndTeam(league: string, pattern: string, squadra: string, fields: Partial<StatRow>): Promise<void>;
    updateByStatIn(league: string, statistiche: string[], fields: Partial<StatRow>): Promise<void>;

    // ---- used by API routes and recalc ----
    countByTeam(league: string): Promise<{ squadra: string; stats: number }[]>;
    findByTeam(league: string, squadra: string): Promise<StatRow[]>;
    findByMatchNumero(league: string, numero: number): Promise<StatRow[]>;
    findByPattern(league: string, pattern: string): Promise<StatRow[]>;
    findByPatternRanked(league: string, pattern: string): Promise<StatRow[]>;
    findAllByLeague(league: string): Promise<StatRow[]>;
    deleteByLeague(league: string): Promise<void>;
    getCheckpoint(league: string): Promise<number | null>;
    saveCheckpoint(league: string, numero: number): Promise<void>;
}
