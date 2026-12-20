import { PoolClient } from 'pg';
import { sql } from './client';
import { IMatchRepository } from '@/domain/ports/IMatchRepository';
import { Match } from '@/app/utils/stats/types';

export class MatchRepository implements IMatchRepository {
    constructor(private readonly client: PoolClient) {}

    async findAllByLeagueAsc(league: string): Promise<Match[]> {
        const r = await this.client.query(sql`SELECT * FROM matches WHERE league = ${league} ORDER BY data ASC`);
        return r.rows as Match[];
    }

    async findAllByLeagueDesc(league: string): Promise<Match[]> {
        const r = await this.client.query(sql`SELECT * FROM matches WHERE league = ${league} ORDER BY numero DESC`);
        return r.rows as Match[];
    }

    async findPlayedByLeague(league: string): Promise<Match[]> {
        const r = await this.client.query(sql`SELECT * FROM matches WHERE league = ${league} AND outcome != 'n' ORDER BY numero ASC`);
        return r.rows.map(row => ({ ...row, data: new Date(row.data as string).toISOString().split('T')[0] })) as Match[];
    }

    async findByNumeroWithNavigation(league: string, numero: number): Promise<(Match & { prev: number | null; next: number | null }) | null> {
        const r = await this.client.query(sql`
            SELECT m.*,
                COALESCE((SELECT numero FROM matches WHERE league = ${league} AND numero < m.numero ORDER BY numero DESC LIMIT 1), NULL) AS prev,
                COALESCE((SELECT numero FROM matches WHERE league = ${league} AND numero > m.numero ORDER BY numero ASC LIMIT 1), NULL) AS next
            FROM matches m
            WHERE m.numero = ${numero} AND m.league = ${league}
        `);
        return r.rows.length > 0 ? r.rows[0] as (Match & { prev: number | null; next: number | null }) : null;
    }

    async findByNumero(league: string, numero: number): Promise<Match | null> {
        const r = await this.client.query(sql`SELECT * FROM matches WHERE league = ${league} AND numero = ${numero}`);
        return r.rows.length > 0 ? r.rows[0] as Match : null;
    }

    async findPreviousPlayed(league: string, date: string): Promise<Match | null> {
        const r = await this.client.query(sql`SELECT * FROM matches WHERE league = ${league} AND outcome != 'n' AND data < ${date} ORDER BY data DESC LIMIT 1`);
        return r.rows.length > 0 ? r.rows[0] as Match : null;
    }

    async findExisting(league: string, home: string, away: string, date: string): Promise<Match | null> {
        const r = await this.client.query(sql`SELECT * FROM matches WHERE league = ${league} AND home = ${home} AND away = ${away} AND outcome = 'n' AND data = ${date}`);
        return r.rows.length > 0 ? r.rows[0] as Match : null;
    }

    async findLast(league: string): Promise<Match | null> {
        const r = await this.client.query(sql`SELECT * FROM matches WHERE league = ${league} ORDER BY numero DESC LIMIT 1`);
        return r.rows.length > 0 ? r.rows[0] as Match : null;
    }

    async findLastPlayed(): Promise<Match | null> {
        const r = await this.client.query(sql`SELECT * FROM matches WHERE outcome <> 'n' ORDER BY data DESC LIMIT 1`);
        return r.rows.length > 0 ? r.rows[0] as Match : null;
    }

    async findLastByTeam(league: string, squadra: string, limit: number): Promise<Match[]> {
        const r = await this.client.query(sql`SELECT * FROM matches WHERE league = ${league} AND (detentore = ${squadra} OR sfidante = ${squadra}) AND outcome <> 'n' ORDER BY numero DESC LIMIT ${limit}`);
        return r.rows as Match[];
    }

    async findStartDate(league: string): Promise<string | null> {
        const r = await this.client.query(sql`SELECT data FROM matches WHERE league = ${league} ORDER BY data ASC LIMIT 1`);
        return r.rows.length > 0 ? r.rows[0].data as string : null;
    }

    async findNextDate(league: string, date: string): Promise<string | null> {
        const r = await this.client.query(sql`SELECT data FROM matches WHERE data > ${date} AND league = ${league} ORDER BY data ASC LIMIT 1`);
        return r.rows.length > 0 ? r.rows[0].data as string : null;
    }

    async findPreviousDate(league: string, date: string): Promise<string | null> {
        const r = await this.client.query(sql`SELECT data FROM matches WHERE data < ${date} AND league = ${league} ORDER BY data DESC LIMIT 1`);
        return r.rows.length > 0 ? r.rows[0].data as string : null;
    }

    async findH2H(league: string, detentore: string, sfidante: string, numero?: string): Promise<{ wond: number; draw: number; wons: number }> {
        const hasNumero = numero !== undefined && numero !== '';
        const query = `SELECT
            (SELECT COUNT(*) FROM matches WHERE (outcome = 's' OR outcome = 'v') AND LOWER(detentore) = $1 AND LOWER(sfidante) = $2 AND league = $3${hasNumero ? ' AND numero < $4' : ''}) AS wond,
            (SELECT COUNT(*) FROM matches WHERE outcome = 'd' AND ((LOWER(detentore) = $1 AND LOWER(sfidante) = $2) OR (LOWER(detentore) = $2 AND LOWER(sfidante) = $1)) AND league = $3${hasNumero ? ' AND numero < $4' : ''}) AS draw,
            (SELECT COUNT(*) FROM matches WHERE (outcome = 's' OR outcome = 'v') AND LOWER(detentore) = $2 AND LOWER(sfidante) = $1 AND league = $3${hasNumero ? ' AND numero < $4' : ''}) AS wons`;
        const values = hasNumero
            ? [detentore.toLowerCase(), sfidante.toLowerCase(), league, numero]
            : [detentore.toLowerCase(), sfidante.toLowerCase(), league];
        const r = await this.client.query(query, values);
        return r.rows[0] as { wond: number; draw: number; wons: number };
    }

    async findLastDetentore(league: string): Promise<{ detentore: string; data: string; numero: number }[]> {
        const r = await this.client.query(sql`SELECT detentore, MAX(DATA) AS data, MAX(numero) as numero FROM matches WHERE league = ${league} GROUP BY detentore`);
        return r.rows as { detentore: string; data: string; numero: number }[];
    }

    async countReignsByTeamBeforeNumero(league: string, squadra: string, numero: number): Promise<number> {
        const r = await this.client.query(sql`SELECT COUNT(*) as regni FROM matches WHERE outcome='s' AND league = ${league} AND detentore = ${squadra} AND numero < ${numero}`);
        return Number(r.rows[0]?.regni ?? 0);
    }

    async findPlayedAfter(league: string, afterNumero: number): Promise<Match[]> {
        const r = await this.client.query(sql`SELECT * FROM matches WHERE league = ${league} AND outcome != 'n' AND numero > ${afterNumero} ORDER BY numero ASC`);
        return r.rows as Match[];
    }

    async findForSitemap(league: string): Promise<{ numero: number; league: string }[]> {
        const r = await this.client.query(sql`SELECT numero, league FROM matches WHERE league = ${league} ORDER BY numero DESC LIMIT 100`);
        return r.rows as { numero: number; league: string }[];
    }

    async insert(match: Match): Promise<void> {
        await this.client.query(sql`
            INSERT INTO matches (detentore, sfidante, risultato, note, data, durata, league, home, away, outcome, numero)
            VALUES (${match.detentore}, ${match.sfidante}, ${match.risultato}, ${match.note ?? ''}, ${match.data}, ${match.durata}, ${match.league}, ${match.home}, ${match.away}, ${match.outcome}, ${match.numero})
        `);
    }

    async update(league: string, home: string, away: string, date: string, numero: number, fields: { durata: number; outcome: string; risultato: string; note: string; detentore: string; sfidante: string }): Promise<void> {
        await this.client.query(sql`
            UPDATE matches SET durata = ${fields.durata}, outcome = ${fields.outcome}, risultato = ${fields.risultato}, note = ${fields.note}, detentore = ${fields.detentore}, sfidante = ${fields.sfidante}
            WHERE league = ${league} AND home = ${home} AND away = ${away} AND data = ${date} AND numero = ${numero} AND outcome = 'n'
        `);
    }

    async updatePreviousDuration(league: string, beforeNumero: number, durata: number): Promise<void> {
        await this.client.query(sql`
            UPDATE matches SET durata = ${durata} FROM (
                SELECT * FROM matches WHERE league = ${league} AND outcome != 'n' AND numero < ${beforeNumero} ORDER BY numero DESC LIMIT 1
            ) p
            WHERE matches.league = p.league AND matches.numero = p.numero
        `);
    }
}
