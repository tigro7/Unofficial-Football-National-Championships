import { PoolClient } from 'pg';
import { sql } from './client';
import { ITeamRepository } from '@/domain/ports/ITeamRepository';
import { SquadraState } from '@/app/utils/stats/types';

export class TeamRepository implements ITeamRepository {
    constructor(private readonly client: PoolClient) {}

    async findAllByLeague(league: string): Promise<SquadraState[]> {
        const r = await this.client.query(sql`SELECT * FROM squadre WHERE league = ${league}`);
        return r.rows as SquadraState[];
    }

    async findByName(league: string, name: string): Promise<SquadraState | null> {
        const r = await this.client.query(sql`SELECT * FROM squadre WHERE squadra = ${name} AND league = ${league}`);
        return r.rows.length > 0 ? r.rows[0] as SquadraState : null;
    }

    async findWithRankings(league: string, squadra: string): Promise<Record<string, unknown> | null> {
        const r = await this.client.query(sql`
            SELECT s.* FROM (
                SELECT *,
                    RANK() OVER (ORDER BY regni DESC) AS position_regni,
                    RANK() OVER (ORDER BY durata DESC) AS position_durata,
                    RANK() OVER (ORDER BY media DESC) AS position_media,
                    RANK() OVER (ORDER BY difese DESC) AS position_difese,
                    RANK() OVER (ORDER BY media_difese DESC) AS position_media_difese,
                    RANK() OVER (ORDER BY sfide DESC) AS position_sfide
                FROM squadre
                WHERE league = ${league}
            ) s
            WHERE LOWER(squadra) = ${squadra.toLowerCase()} AND league = ${league}
        `);
        return r.rows.length > 0 ? r.rows[0] : null;
    }

    async findNoTitles(league: string): Promise<{ squadra: string; sfide: number; colore_primario: string; colore_secondario: string }[]> {
        const r = await this.client.query(sql`
            SELECT squadra, sfide, colore_primario, colore_secondario
            FROM squadre
            WHERE league = ${league} AND regni = 0 AND sfide > 0
            ORDER BY sfide DESC
        `);
        return r.rows as { squadra: string; sfide: number; colore_primario: string; colore_secondario: string }[];
    }

    async findByAlias(league: string, alias: string): Promise<string | null> {
        const r = await this.client.query(sql`
            SELECT squadra FROM squadre
            WHERE league = ${league}
              AND aliases IS NOT NULL
              AND EXISTS (
                SELECT 1 FROM jsonb_array_elements_text(aliases::jsonb) AS alias_name
                WHERE alias_name = ${alias}
              )
            LIMIT 1
        `);
        return r.rows.length > 0 ? r.rows[0].squadra as string : null;
    }

    async findColors(league: string, squadra: string): Promise<{ squadra: string; colore_primario: string; colore_secondario: string } | null> {
        const r = await this.client.query(sql`SELECT squadra, colore_primario, colore_secondario FROM squadre WHERE LOWER(squadra) = ${squadra.toLowerCase()} AND league = ${league}`);
        return r.rows.length > 0 ? r.rows[0] as { squadra: string; colore_primario: string; colore_secondario: string } : null;
    }

    async findForSitemap(league: string): Promise<{ squadra: string; league: string }[]> {
        const r = await this.client.query(sql`SELECT squadra, league FROM squadre WHERE league = ${league}`);
        return r.rows as { squadra: string; league: string }[];
    }

    async insertTeam(league: string, name: string, initial: Partial<SquadraState>): Promise<void> {
        const regni = initial.regni ?? 0;
        const sfide = initial.sfide ?? 0;
        await this.client.query(sql`
            INSERT INTO squadre (squadra, regni, durata, media, colore_primario, colore_secondario, league, sfide)
            VALUES (${name}, ${regni}, 0, 0, '#000000', '#FFFFFF', ${league}, ${sfide})
        `);
    }

    async updateTeamStats(league: string, name: string, fields: Partial<SquadraState>): Promise<void> {
        const { regni, durata, media, difese, media_difese, sfide } = fields;
        if (sfide !== undefined && regni === undefined) {
            // challenger sfide-only update
            await this.client.query(sql`UPDATE squadre SET sfide = ${sfide} WHERE squadra = ${name} AND league = ${league}`);
        } else {
            await this.client.query(sql`
                UPDATE squadre SET regni = ${regni}, durata = ${durata}, media = ${media}, difese = ${difese}, media_difese = ${media_difese}
                WHERE squadra = ${name} AND league = ${league}
            `);
        }
    }

    async updateColors(league: string, squadra: string, primario: string, secondario: string): Promise<void> {
        await this.client.query(sql`UPDATE squadre SET colore_primario = ${primario}, colore_secondario = ${secondario} WHERE LOWER(squadra) = ${squadra.toLowerCase()} AND league = ${league}`);
    }

    async updateAliases(league: string, squadra: string, aliases: string[]): Promise<void> {
        await this.client.query(sql`UPDATE squadre SET aliases = ${JSON.stringify(aliases)} WHERE LOWER(squadra) = ${squadra.toLowerCase()} AND league = ${league}`);
    }

    async insertFull(league: string, body: { squadra: string; durata: number }): Promise<void> {
        await this.client.query(sql`INSERT INTO squadre (squadra, regni, durata, media, colore_primario, colore_secondario, league, mb) VALUES (${body.squadra}, 1, ${body.durata}, ${body.durata}, '#000000', '#FFFFFF', ${league}, 'm')`);
    }

    async updateFull(league: string, body: { squadra: string; durata: number; mb: string }): Promise<boolean> {
        const r = await this.client.query(sql`
            UPDATE squadre SET regni = regni + 1, durata = durata + ${body.durata}, media = (durata + ${body.durata}) / regni, mb = ${body.mb}
            WHERE league = ${league} AND squadra = ${body.squadra}
        `);
        return (r.rowCount ?? 0) > 0;
    }

    async resetLeague(league: string): Promise<void> {
        await this.client.query(sql`UPDATE squadre SET regni = 0, durata = 0, media = 0, difese = 0, media_difese = 0, sfide = 0 WHERE league = ${league}`);
    }
}
