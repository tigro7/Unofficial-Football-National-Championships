export const maxDuration = 300;

import { withDb } from "@/adapters/db/client";
import { MatchRepository } from "@/adapters/db/MatchRepository";
import { TeamRepository } from "@/adapters/db/TeamRepository";
import { StatsRepository } from "@/adapters/db/StatsRepository";
import { NextResponse } from 'next/server';
import { getServerSession } from "next-auth";
import updateStats from "@/app/utils/statsCalc";
import { Match } from "@/app/utils/stats/types";

async function processMatches(
    teamRepo: TeamRepository,
    matchRepo: MatchRepository,
    statsRepo: StatsRepository,
    league: string,
    matches: Match[],
    prevMatch: Match | null
) {
    for (let i = 0; i < matches.length; i++) {
        const m = matches[i];
        const prev = i > 0 ? matches[i - 1] : prevMatch;
        const previousDuration = (prev?.durata as number) ?? 0;
        const previousDate = prev?.data ? new Date(prev.data).toISOString().split('T')[0] : null;
        const dataStr = new Date(m.data).toISOString().split('T')[0];
        const updatedPreviousDuration = previousDuration + (
            new Date(dataStr).getDate() - (previousDate ? new Date(previousDate).getDate() : 0)
        );
        const durata = m.outcome !== 's' ? updatedPreviousDuration : 0;

        await updateStats(
            teamRepo, matchRepo, statsRepo, league,
            m.home, m.away,
            m.detentore, m.sfidante,
            m.risultato ?? '', m.outcome,
            previousDuration, updatedPreviousDuration, durata,
            dataStr, m.numero
        );
    }
}

export async function POST(request: Request, { params }: { params: Promise<{ league: string }> }) {

    const league = (await params).league || "serie_a";

    const session = await getServerSession();
    const authHeader = request.headers.get('Authorization');
    const automationSecret = process.env.AUTOMATION_SECRET;
    const isAutomated = automationSecret && authHeader === `Bearer ${automationSecret}`;

    if (!session && !isAutomated) {
        return NextResponse.json({ error: 'Non autorizzato' }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const mode: 'hard' | 'soft' = body?.mode === 'soft' ? 'soft' : 'hard';

    try {
        return await withDb(async (client) => {
            const matchRepo = new MatchRepository(client);
            const teamRepo = new TeamRepository(client);
            const statsRepo = new StatsRepository(client);

            if (mode === 'soft') {
                const checkpointNumero = await statsRepo.getCheckpoint(league);

                if (checkpointNumero === null) {
                    return NextResponse.json(
                        { error: 'No checkpoint found — run a hard recalc first' },
                        { status: 400 }
                    );
                }

                const prevMatch = await matchRepo.findByNumero(league, checkpointNumero);
                const newMatches = await matchRepo.findPlayedAfter(league, checkpointNumero);

                if (newMatches.length === 0) {
                    return NextResponse.json(
                        { ok: true, league, mode, matchesProcessed: 0, checkpoint: checkpointNumero },
                        { status: 200 }
                    );
                }

                await processMatches(teamRepo, matchRepo, statsRepo, league, newMatches, prevMatch);

                const lastNumero = newMatches[newMatches.length - 1].numero;
                await statsRepo.saveCheckpoint(league, lastNumero);

                return NextResponse.json(
                    { ok: true, league, mode, matchesProcessed: newMatches.length, checkpoint: lastNumero },
                    { status: 200 }
                );

            } else {
                // Hard recalc: full reset and replay
                const matches = await matchRepo.findPlayedByLeague(league);

                await teamRepo.resetLeague(league);
                await statsRepo.deleteByLeague(league);

                await processMatches(teamRepo, matchRepo, statsRepo, league, matches, null);

                const lastNumero = matches.length > 0 ? matches[matches.length - 1].numero : 0;
                await statsRepo.saveCheckpoint(league, lastNumero);

                return NextResponse.json(
                    { ok: true, league, mode, matchesProcessed: matches.length, checkpoint: lastNumero },
                    { status: 200 }
                );
            }
        });
    } catch (error) {
        console.error('Errore durante il recalc:', error);
        return NextResponse.json({ error: 'Errore durante il recalc' }, { status: 500 });
    }
}
