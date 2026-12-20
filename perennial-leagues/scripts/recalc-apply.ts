/**
 * Apply a recalc snapshot to the DB.
 * Reads scripts/recalc-snapshot.json and bulk-upserts squadre + stats.
 * Colors in squadre are preserved (never overwritten).
 *
 * Usage: npm run recalc:apply
 */

import { pool, sql } from '../src/adapters/db/client';
import { readFileSync } from 'fs';
import { resolve } from 'path';

async function main() {
    const snapshotPath = resolve(__dirname, 'recalc-snapshot.json');
    const snapshot = JSON.parse(readFileSync(snapshotPath, 'utf-8'));
    const { league, squadre, stats, matchesProcessed } = snapshot;

    console.log(`Applying snapshot for league: ${league}`);
    console.log(`  matches processed: ${matchesProcessed}`);
    console.log(`  squadre rows: ${squadre.length}`);
    console.log(`  stats rows:   ${stats.length}`);
    console.log('');

    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        for (const s of squadre) {
            // INSERT new teams (e.g. challengers-only with no prior DB row), UPDATE existing ones.
            // Colors are only set on INSERT; existing rows keep their DB colors.
            await client.query(sql`
                INSERT INTO squadre (squadra, regni, durata, media, difese, media_difese, sfide, colore_primario, colore_secondario, league)
                VALUES (${s.squadra}, ${s.regni}, ${s.durata}, ${s.media}, ${s.difese}, ${s.media_difese}, ${s.sfide}, ${s.colore_primario}, ${s.colore_secondario}, ${league})
                ON CONFLICT (squadra) DO UPDATE SET
                    regni        = EXCLUDED.regni,
                    durata       = EXCLUDED.durata,
                    media        = EXCLUDED.media,
                    difese       = EXCLUDED.difese,
                    media_difese = EXCLUDED.media_difese,
                    sfide        = EXCLUDED.sfide
            `);
        }
        console.log(`squadre upserted`);

        await client.query(sql`DELETE FROM stats WHERE league = ${league}`);

        for (const st of stats) {
            await client.query(sql`
                INSERT INTO stats (squadra, data, league, statistica, valore, numero)
                VALUES (${st.squadra}, ${st.data}, ${st.league}, ${st.statistica}, ${st.valore}, ${st.numero})
            `);
        }
        console.log(`stats re-inserted`);

        await client.query('COMMIT');
        console.log('Done — changes committed.');
    } catch (err) {
        await client.query('ROLLBACK').catch(() => {});
        console.error('Error — rolled back:', err);
        process.exit(1);
    } finally {
        client.release();
    }
}

main();
