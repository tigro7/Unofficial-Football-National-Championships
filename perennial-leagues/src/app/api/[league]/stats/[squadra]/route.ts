'use server'

import { withDb } from "@/adapters/db/client";
import { StatsRepository } from "@/adapters/db/StatsRepository";
import { NextResponse } from 'next/server';

export async function GET(request: Request, {params,}: {params: Promise<{ league: string, squadra: string }>}) {

    const league = (await params).league || "serie_a";
    const squadra = (await params).squadra;

    if (squadra == undefined || squadra == '') {
        return NextResponse.json({ error: 'Parametro squadra mancante o non valido' }, { status: 400 });
    }

    try {
        const rows = await withDb(async (client) => {
            const statsRepo = new StatsRepository(client);
            return statsRepo.findByTeam(league, squadra);
        });
        return NextResponse.json(rows, { status: 200 });
    } catch (error) {
        console.error('Errore durante l\'esecuzione della query:', error);
        return NextResponse.json({ error: 'Errore durante l\'esecuzione della query' }, { status: 500 });
    }
}
