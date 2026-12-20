'use server'

import { withDb } from "@/adapters/db/client";
import { TeamRepository } from "@/adapters/db/TeamRepository";
import { NextResponse } from 'next/server';
import { getServerSession } from "next-auth";

export async function GET(request: Request, {params,}: {params: Promise<{ squadra: string, league: string}>}) {

    const {squadra, league = "serie_a"} = await params;

    if (squadra == undefined || squadra == '') {
        return NextResponse.json({ error: 'Parametro squadra mancante o non valido' }, { status: 400 });
    }

    try {
        const row = await withDb(async (client) => {
            const teamRepo = new TeamRepository(client);
            return teamRepo.findWithRankings(league, squadra);
        });

        if (!row) {
            return NextResponse.json({ error: 'Squadra non trovata' }, { status: 404 });
        }
        return NextResponse.json([row], { status: 200 });
    } catch (error) {
        console.error('Errore durante l\'esecuzione della query:', error);
        return NextResponse.json({ error: 'Errore durante l\'esecuzione della query' }, { status: 500 });
    }
}

export async function PUT(request: Request, {params,}: {params: Promise<{ squadra: string, league: string}>}) {
    const session = await getServerSession();
    if (!session) {
        return NextResponse.json({ error: 'Non autorizzato' }, { status: 401 });
    }

    const {squadra, league = "serie_a"} = await params;
    const { aliases } = await request.json() as { aliases: string[] };

    if (!Array.isArray(aliases)) {
        return NextResponse.json({ error: 'aliases must be an array of strings' }, { status: 400 });
    }

    try {
        await withDb(async (client) => {
            const teamRepo = new TeamRepository(client);
            await teamRepo.updateAliases(league, squadra, aliases);
        });
        return NextResponse.json({ squadra, aliases }, { status: 200 });
    } catch (error) {
        console.error('Errore durante l\'esecuzione della query:', error);
        return NextResponse.json({ error: 'Errore durante l\'esecuzione della query' }, { status: 500 });
    }
}
