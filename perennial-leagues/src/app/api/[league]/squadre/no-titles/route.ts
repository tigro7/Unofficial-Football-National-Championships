'use server'

import { withDb } from "@/adapters/db/client";
import { TeamRepository } from "@/adapters/db/TeamRepository";
import { NextResponse } from 'next/server';

export async function GET(_request: Request, { params }: { params: Promise<{ league: string }> }) {
    const league = (await params).league || "serie_a";

    try {
        const rows = await withDb(async (client) => {
            const teamRepo = new TeamRepository(client);
            return teamRepo.findNoTitles(league);
        });
        return NextResponse.json(rows, { status: 200 });
    } catch (error) {
        console.error('Errore durante l\'esecuzione della query:', error);
        return NextResponse.json({ error: 'Errore durante l\'esecuzione della query' }, { status: 500 });
    }
}
