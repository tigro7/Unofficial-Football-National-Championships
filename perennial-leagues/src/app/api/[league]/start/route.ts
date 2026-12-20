'use server'

import { withDb } from "@/adapters/db/client";
import { MatchRepository } from "@/adapters/db/MatchRepository";
import { NextResponse } from 'next/server';

export async function GET(request: Request, {params,}: {params: Promise<{ league: string }>}) {

    const league = (await params).league || "serie_a";

    try {
        const result = await withDb(async (client) => {
            const matchRepo = new MatchRepository(client);
            return matchRepo.findStartDate(league);
        });
        return NextResponse.json(result ? [{ data: result }] : [], { status: 200 });
    } catch (error) {
        console.error('Errore durante l\'esecuzione della query:', error);
        return NextResponse.json({ error: 'Errore durante l\'esecuzione della query' }, { status: 500 });
    }
}
