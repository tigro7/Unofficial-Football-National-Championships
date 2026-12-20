'use server'

import { withDb } from "@/adapters/db/client";
import { StatsRepository } from "@/adapters/db/StatsRepository";
import { NextResponse } from 'next/server';

export async function GET(_request: Request, { params }: { params: Promise<{ league: string }> }) {
    const league = (await params).league || "serie_a";

    try {
        const rows = await withDb(async (client) => {
            const statsRepo = new StatsRepository(client);
            return statsRepo.findByPattern(league, 'Decade Dominator%');
        });
        return NextResponse.json(rows, { status: 200 });
    } catch (error) {
        console.error('Error fetching decade dominator stats:', error);
        return NextResponse.json({ error: 'Error fetching decade dominator stats' }, { status: 500 });
    }
}
