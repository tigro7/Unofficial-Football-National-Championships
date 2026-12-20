'use server'

import { withDb } from "@/adapters/db/client";
import { StatsRepository } from "@/adapters/db/StatsRepository";
import { NextResponse } from 'next/server';

export async function GET(request: Request, {params,}: {params: Promise<{ league: string, numero: string }>}) {

    const {numero: numeroStr, league = "serie_a"} = await params;
    const numero = Number(numeroStr);

    if (!numeroStr || isNaN(numero)) {
      return NextResponse.json({ error: 'Parametro numero mancante o non valido' }, { status: 400 });
    }

    try {
        const rows = await withDb(async (client) => {
            const statsRepo = new StatsRepository(client);
            return statsRepo.findByMatchNumero(league, numero);
        });
        return NextResponse.json(rows, { status: 200 });
    } catch (error) {
        console.error('Errore durante l\'esecuzione della query:', error);
        return NextResponse.json({ error: 'Errore durante l\'esecuzione della query' }, { status: 500 });
    }
}
