'use server'

import { withDb } from "@/adapters/db/client";
import { MatchRepository } from "@/adapters/db/MatchRepository";
import { NextResponse } from 'next/server';

export async function GET(request: Request, {params,}: {params: Promise<{ numero: string, league: string }>}) {

    const {numero: numeroStr, league = "serie_a"} = await params;
    const numero = Number(numeroStr);

    if (!numeroStr || isNaN(numero)) {
      return NextResponse.json({ error: 'Parametro numero mancante o non valido' }, { status: 400 });
    }

    try {
        const rows = await withDb(async (client) => {
            const matchRepo = new MatchRepository(client);
            return matchRepo.findByNumeroWithNavigation(league, numero);
        });
        return NextResponse.json(rows ? [rows] : [], { status: 200 });
    } catch (error) {
        console.error('Errore durante l\'esecuzione della query:', error);
        return NextResponse.json({ error: 'Errore durante l\'esecuzione della query' }, { status: 500 });
    }
}
