import { PoolClient } from 'pg';
import { sql } from './client';
import { IStatsRepository } from '@/domain/ports/IStatsRepository';
import { StatRow } from '@/app/utils/stats/types';

const CHECKPOINT_STAT = '_recalc_checkpoint';

export class StatsRepository implements IStatsRepository {
    constructor(private readonly client: PoolClient) {}

    async insert(row: StatRow, league: string): Promise<void> {
        await this.client.query(sql`
            INSERT INTO stats (squadra, DATA, league, statistica, valore, numero)
            VALUES (${row.squadra}, ${row.data}, ${league}, ${row.statistica}, ${row.valore ?? null}, ${row.numero ?? null})
        `);
    }

    async deleteByPattern(league: string, pattern: string): Promise<void> {
        await this.client.query(sql`DELETE FROM stats WHERE league = ${league} AND statistica LIKE ${pattern}`);
    }

    async deleteByStatAndTeam(league: string, squadra: string, statistica: string): Promise<void> {
        await this.client.query(sql`DELETE FROM stats WHERE league = ${league} AND squadra = ${squadra} AND statistica = ${statistica}`);
    }

    async existsByStat(league: string, statistica: string): Promise<boolean> {
        const r = await this.client.query(sql`SELECT 1 FROM stats WHERE league = ${league} AND statistica = ${statistica}`);
        return (r.rowCount ?? 0) > 0;
    }

    async existsByStatAndTeam(league: string, statistica: string, squadra: string): Promise<boolean> {
        const r = await this.client.query(sql`SELECT 1 FROM stats WHERE league = ${league} AND statistica = ${statistica} AND squadra = ${squadra}`);
        return (r.rowCount ?? 0) > 0;
    }

    async existsByPatternAndTeam(league: string, pattern: string, squadra: string): Promise<boolean> {
        const r = await this.client.query(sql`SELECT 1 FROM stats WHERE league = ${league} AND statistica LIKE ${pattern} AND squadra = ${squadra}`);
        return (r.rowCount ?? 0) > 0;
    }

    async updateByStat(league: string, statistica: string, fields: Partial<StatRow>): Promise<void> {
        await this.client.query(sql`
            UPDATE stats SET data = ${fields.data ?? null}, squadra = ${fields.squadra ?? null}, league = ${league}, statistica = ${fields.statistica ?? statistica}, valore = ${fields.valore ?? null}, numero = ${fields.numero ?? null}
            WHERE league = ${league} AND statistica = ${statistica}
        `);
    }

    async updateByStatAndTeam(league: string, statistica: string, squadra: string, fields: Partial<StatRow>): Promise<void> {
        await this.client.query(sql`
            UPDATE stats SET data = ${fields.data ?? null}, valore = ${fields.valore ?? null}, numero = ${fields.numero ?? null}
            WHERE league = ${league} AND statistica = ${statistica} AND squadra = ${squadra}
        `);
    }

    async updateByPatternAndTeam(league: string, pattern: string, squadra: string, fields: Partial<StatRow>): Promise<void> {
        await this.client.query(sql`
            UPDATE stats SET data = ${fields.data ?? null}, statistica = ${fields.statistica ?? null}, valore = ${fields.valore ?? null}, numero = ${fields.numero ?? null}
            WHERE league = ${league} AND statistica LIKE ${pattern} AND squadra = ${squadra}
        `);
    }

    async updateByStatIn(league: string, statistiche: string[], fields: Partial<StatRow>): Promise<void> {
        const placeholders = statistiche.map((_, i) => `$${i + 7}`).join(', ');
        const text = `UPDATE stats SET data = $1, squadra = $2, league = $3, statistica = $4, valore = $5, numero = $6 WHERE league = $3 AND statistica IN (${placeholders})`;
        await this.client.query(text, [
            fields.data ?? null,
            fields.squadra ?? null,
            league,
            fields.statistica ?? null,
            fields.valore ?? null,
            fields.numero ?? null,
            ...statistiche,
        ]);
    }

    async countByTeam(league: string): Promise<{ squadra: string; stats: number }[]> {
        const r = await this.client.query(sql`SELECT squadra, COUNT(*) as stats FROM stats WHERE league = ${league} GROUP BY squadra`);
        return r.rows as { squadra: string; stats: number }[];
    }

    async findByTeam(league: string, squadra: string): Promise<StatRow[]> {
        const r = await this.client.query(sql`SELECT * FROM stats WHERE league = ${league} AND squadra = ${squadra} ORDER BY data DESC`);
        return r.rows as StatRow[];
    }

    async findByMatchNumero(league: string, numero: number): Promise<StatRow[]> {
        const r = await this.client.query(sql`SELECT * FROM stats WHERE numero = ${numero} AND league = ${league}`);
        return r.rows as StatRow[];
    }

    async findByPattern(league: string, pattern: string): Promise<StatRow[]> {
        const r = await this.client.query(sql`SELECT squadra, data, statistica, valore, numero FROM stats WHERE league = ${league} AND statistica LIKE ${pattern} ORDER BY statistica DESC`);
        return r.rows as StatRow[];
    }

    async findByPatternRanked(league: string, pattern: string): Promise<StatRow[]> {
        const r = await this.client.query({
            text: `SELECT squadra, data, statistica, valore, numero FROM stats WHERE league = $1 AND statistica LIKE $2 ORDER BY CAST(SPLIT_PART(statistica, ' ', 3) AS INTEGER) ASC`,
            values: [league, pattern],
        });
        return r.rows as StatRow[];
    }

    async findAllByLeague(league: string): Promise<StatRow[]> {
        const r = await this.client.query(sql`SELECT * FROM stats WHERE league = ${league} ORDER BY squadra, statistica, data`);
        return r.rows as StatRow[];
    }

    async deleteByLeague(league: string): Promise<void> {
        await this.client.query(sql`DELETE FROM stats WHERE league = ${league}`);
    }

    async getCheckpoint(league: string): Promise<number | null> {
        const r = await this.client.query(sql`SELECT numero FROM stats WHERE league = ${league} AND statistica = ${CHECKPOINT_STAT}`);
        return r.rows.length > 0 ? r.rows[0].numero as number : null;
    }

    async saveCheckpoint(league: string, numero: number): Promise<void> {
        const exists = await this.existsByStat(league, CHECKPOINT_STAT);
        if (exists) {
            await this.client.query(sql`UPDATE stats SET numero = ${numero}, data = NOW() WHERE league = ${league} AND statistica = ${CHECKPOINT_STAT}`);
        } else {
            await this.client.query(sql`INSERT INTO stats (squadra, data, league, statistica, numero) VALUES ('_system', NOW(), ${league}, ${CHECKPOINT_STAT}, ${numero})`);
        }
    }
}
