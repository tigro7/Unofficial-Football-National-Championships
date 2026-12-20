'use server'

import { withDb } from "@/adapters/db/client";
import { TeamRepository } from "@/adapters/db/TeamRepository";
import { StatsRepository } from "@/adapters/db/StatsRepository";
import { NextResponse } from 'next/server';

export async function GET(_request: Request, { params }: { params: Promise<{ league: string }> }) {

    const league = (await params).league || "serie_a";

    try {
        const result = await withDb(async (client) => {
            const teamRepo = new TeamRepository(client);
            const statsRepo = new StatsRepository(client);
            const squadre = await teamRepo.findAllByLeague(league);
            const stats = await statsRepo.findAllByLeague(league);
            return { squadre, stats };
        });

        return NextResponse.json({
            league,
            capturedAt: new Date().toISOString(),
            squadre: result.squadre.sort((a, b) => (b.regni ?? 0) - (a.regni ?? 0)),
            stats: result.stats,
        }, { status: 200 });
    } catch (error) {
        console.error('Errore durante il checkpoint:', error);
        return NextResponse.json({ error: 'Errore durante il checkpoint' }, { status: 500 });
    }
}
