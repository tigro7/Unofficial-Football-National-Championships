'use server'

import { withDb } from "@/adapters/db/client";
import { TeamRepository } from "@/adapters/db/TeamRepository";
import { NextResponse } from 'next/server';
import { getServerSession } from "next-auth";

export async function PUT(request: Request, {params,}: {params: Promise<{ squadra: string, league: string, primario: string, secondario: string}>}) {

    const {squadra, league = "serie_a", primario = "000000", secondario = "FFFFFF"} = await params;

    const session = await getServerSession();
    if (!session) {
        return NextResponse.json({ error: 'Non autorizzato' }, { status: 401 });
    }

    console.info(`PUT /api/${league}/squadre/${squadra}/${primario}/${secondario}`);

    if (squadra == undefined || squadra == '') {
        return NextResponse.json({ error: 'Parametro squadra mancante o non valido' }, { status: 400 });
    }

    try {
        const existing = await withDb(async (client) => {
            const teamRepo = new TeamRepository(client);
            const found = await teamRepo.findColors(league, squadra);
            if (!found) return null;
            await teamRepo.updateColors(league, squadra, primario, secondario);
            return true;
        });

        if (!existing) {
            return NextResponse.json({ error: 'Squadra non trovata' }, { status: 404 });
        }
        return NextResponse.json([], { status: 200 });
    } catch (error) {
        console.error('Errore durante l\'esecuzione della query:', error);
        return NextResponse.json({ error: 'Errore durante l\'esecuzione della query' }, { status: 500 });
    }
}
