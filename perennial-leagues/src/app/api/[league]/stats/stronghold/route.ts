'use server'

import { withDb } from "@/adapters/db/client";
import { StatsRepository } from "@/adapters/db/StatsRepository";
import { NextResponse } from 'next/server';

export async function GET(_request: Request, { params }: { params: Promise<{ league: string }> }) {
    const league = (await params).league || "serie_a";

    try {
        const rows = await withDb(async (client) => {
            const statsRepo = new StatsRepository(client);
            return statsRepo.findByPatternRanked(league, 'Stronghold Record%');
        });
        return NextResponse.json(rows, { status: 200 });
    } catch (error) {
        console.error('Errore durante l\'esecuzione della query:', error);
        return NextResponse.json({ error: 'Errore durante l\'esecuzione della query' }, { status: 500 });
    }
}
