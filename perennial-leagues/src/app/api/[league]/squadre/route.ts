'use server'

import { withDb } from "@/adapters/db/client";
import { TeamRepository } from "@/adapters/db/TeamRepository";
import { NextResponse } from 'next/server';
import { getServerSession } from "next-auth";

export async function GET(request: Request, {params,}: {params: Promise<{ league: string }>}) {

    const league = (await params).league || "serie_a";

    try {
        const rows = await withDb(async (client) => {
            const teamRepo = new TeamRepository(client);
            return teamRepo.findAllByLeague(league);
        });

        if (rows.length === 0) {
            return NextResponse.json({ error: 'Squadre non trovate' }, { status: 404 });
        }
        return NextResponse.json(rows, { status: 200 });
    } catch (error) {
        console.error('Errore durante l\'esecuzione della query:', error);
        return NextResponse.json({ error: 'Errore durante l\'esecuzione della query' }, { status: 500 });
    }
}

export async function POST(request: Request, {params,}: {params: Promise<{ league: string }>}) {

    const league = (await params).league || "serie_a";

    const session = await getServerSession();
    if (!session) {
        return NextResponse.json({ error: 'Non autorizzato' }, { status: 401 });
    }

    const body = await request.json();

    try {
        await withDb(async (client) => {
            const teamRepo = new TeamRepository(client);
            await teamRepo.insertFull(league, { squadra: body.squadra, durata: body.durata });
        });
        return NextResponse.json([], { status: 200 });
    } catch (error) {
        console.error('Errore durante l\'esecuzione della query:', error);
        return NextResponse.json({ error: 'Errore durante l\'esecuzione della query' }, { status: 500 });
    }
}

export async function PUT(request: Request, {params,}: {params: Promise<{ league: string }>}) {

    const league = (await params).league || "serie_a";

    const session = await getServerSession();
    if (!session) {
        return NextResponse.json({ error: 'Non autorizzato' }, { status: 401 });
    }

    const body = await request.json();

    try {
        const updated = await withDb(async (client) => {
            const teamRepo = new TeamRepository(client);
            return teamRepo.updateFull(league, { squadra: body.squadra, durata: body.durata, mb: body.mb });
        });

        if (!updated) {
            return NextResponse.json({ error: 'Squadra non trovata' }, { status: 404 });
        }
        return NextResponse.json([], { status: 200 });
    } catch (error) {
        console.error('Errore durante l\'esecuzione della query:', error);
        return NextResponse.json({ error: 'Errore durante l\'esecuzione della query' }, { status: 500 });
    }
}
