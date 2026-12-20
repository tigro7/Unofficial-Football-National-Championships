'use server'

import { withDb } from "@/adapters/db/client";
import { MatchRepository } from "@/adapters/db/MatchRepository";
import { NextResponse } from 'next/server';

export async function GET(request: Request, {params,}: {params: Promise<{ detentore: string, sfidante: string, numero: string, league: string}>}) {

    const { detentore, sfidante, numero, league = "serie_a"} = await params;

    if (detentore === undefined || detentore === '' || sfidante === undefined || sfidante === '') {
      return NextResponse.json({ error: 'Parametri mancanti o non validi' }, { status: 400 });
    }

    try {
        const rows = await withDb(async (client) => {
            const matchRepo = new MatchRepository(client);
            return matchRepo.findH2H(league, detentore, sfidante, numero);
        });
        return NextResponse.json([rows], { status: 200 });
    } catch (error) {
        console.error('Errore durante l\'esecuzione della query:', error);
        return NextResponse.json({ error: 'Errore durante l\'esecuzione della query' }, { status: 500 });
    }
}
