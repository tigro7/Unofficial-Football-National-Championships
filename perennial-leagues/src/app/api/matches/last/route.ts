'use server'

import { withDb } from "@/adapters/db/client";
import { MatchRepository } from "@/adapters/db/MatchRepository";
import { NextResponse } from 'next/server';

export async function GET() {

    try {
        const row = await withDb(async (client) => {
            const matchRepo = new MatchRepository(client);
            return matchRepo.findLastPlayed();
        });
        return NextResponse.json(row ? [row] : [], { status: 200 });
    } catch (error) {
        console.error('Errore durante l\'esecuzione della query:', error);
        return NextResponse.json({ error: 'Errore durante l\'esecuzione della query' }, { status: 500 });
    }
}
