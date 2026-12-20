'use server'

import { withDb } from "@/adapters/db/client";
import { MatchRepository } from "@/adapters/db/MatchRepository";
import { NextResponse } from 'next/server';

export async function GET(request: Request, {params,}: {params: Promise<{league: string}>}) {

    const league = (await params).league || "serie_a";

    try {
        const matches = await withDb(async (client) => {
            const matchRepo = new MatchRepository(client);
            return matchRepo.findAllByLeagueAsc(league);
        });

        const regni : {squadra: string, start: string, end: string }[] = [];
        let currentStart: string | null = null;
        let currentDetentore: string | null = null;

        for (const match of matches) {
            if (currentDetentore == null && currentStart == null) {
                currentDetentore = match.detentore;
                currentStart = match.data;
            } else if (currentDetentore != null && match.outcome === "s") {
                if (currentStart) {
                    regni.push({
                        squadra: currentDetentore.toLowerCase(),
                        start: currentStart,
                        end: match.data,
                    });
                }
                currentDetentore = match.detentore;
                currentStart = match.data;
            }
        }

        if (currentStart && currentDetentore) {
            regni.push({
                squadra: currentDetentore.toLowerCase(),
                start: currentStart,
                end: new Date().toISOString(),
            });
        }

        return NextResponse.json(regni, { status: 200 });
    } catch (error) {
        console.error('Errore durante l\'esecuzione della query:', error);
        return NextResponse.json({ error: 'Errore durante l\'esecuzione della query' }, { status: 500 });
    }
}
