'use server'

import { withDb } from "@/adapters/db/client";
import { MatchRepository } from "@/adapters/db/MatchRepository";
import { NextResponse } from 'next/server';

export async function GET(request: Request, {params,}: {params: Promise<{ numero: string, league: string }>}) {

    const { numero: data, league = "serie_a" } = (await params);

    if (data === undefined || data === '') {
      return NextResponse.json({ error: 'Parametro data mancante o non valido' }, { status: 400 });
    }

    try {
        const result = await withDb(async (client) => {
            const matchRepo = new MatchRepository(client);
            return matchRepo.findPreviousDate(league, data);
        });
        return NextResponse.json(result ? [{ data: result }] : [], { status: 200 });
    } catch (error) {
        console.error('Errore durante l\'esecuzione della query:', error);
        return NextResponse.json({ error: 'Errore durante l\'esecuzione della query' }, { status: 500 });
    }
}
