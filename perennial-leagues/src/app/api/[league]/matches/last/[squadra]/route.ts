'use server'

import { withDb } from "@/adapters/db/client";
import { MatchRepository } from "@/adapters/db/MatchRepository";
import { NextResponse } from 'next/server';

export async function GET(request: Request, {params,}: {params: Promise<{league: string, squadra:string}>}) {

    const league = (await params).league || "serie_a";
    const squadra = (await params).squadra;

    if (!squadra || squadra === "undefined") {
        return NextResponse.json({ error: 'Squadra non specificata' }, { status: 400 });
    }

    try {
        const rows = await withDb(async (client) => {
            const matchRepo = new MatchRepository(client);
            return matchRepo.findLastByTeam(league, squadra, 5);
        });
        return NextResponse.json(rows, { status: 200 });
    } catch (error) {
        console.error('Errore durante l\'esecuzione della query:', error);
        return NextResponse.json({ error: 'Errore durante l\'esecuzione della query' }, { status: 500 });
    }
}
