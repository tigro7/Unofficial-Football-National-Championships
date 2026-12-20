'use server'

import { withDb } from "@/adapters/db/client";
import { MatchRepository } from "@/adapters/db/MatchRepository";
import { NextResponse } from 'next/server';

export async function GET(request: Request, {params,}: {params: Promise<{ squadra: string, league: string, numero: string}>}) {

    const { squadra, league = "serie_a", numero: numeroStr} = await params
    const numero = Number(numeroStr);

    if (squadra == undefined || squadra == '' || !numeroStr || isNaN(numero)) {
        return NextResponse.json({ error: 'Parametro squadra o numero mancante o non valido' }, { status: 400 });
    }

    try {
        const count = await withDb(async (client) => {
            const matchRepo = new MatchRepository(client);
            return matchRepo.countReignsByTeamBeforeNumero(league, squadra, numero);
        });
        return NextResponse.json([{ regni: count }], { status: 200 });
    } catch (error) {
        console.error('Errore durante l\'esecuzione della query:', error);
        return NextResponse.json({ error: 'Errore durante l\'esecuzione della query' }, { status: 500 });
    }
}
