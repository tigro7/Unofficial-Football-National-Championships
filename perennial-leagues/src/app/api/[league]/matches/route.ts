'use server'

import { withDb } from "@/adapters/db/client";
import { MatchRepository } from "@/adapters/db/MatchRepository";
import { TeamRepository } from "@/adapters/db/TeamRepository";
import { StatsRepository } from "@/adapters/db/StatsRepository";
import { NextResponse } from 'next/server';
import { getServerSession } from "next-auth";
import updateStats from "@/app/utils/statsCalc";
import { resolveTeamName } from "@/app/utils/resolveTeamName";

// ---- validation ----

const VALID_OUTCOMES = new Set(['n', 'v', 's', 'd']);
const SCORE_RE = /^\d+-\d+$/;

function validateMatchPayload(body: Record<string, unknown>): { field: string; error: string } | null {
    const { home, away, detentore, risultato, data, outcome } = body;

    if (!home || typeof home !== 'string' || !home.trim())
        return { field: 'home', error: 'home team name is required' };
    if (!away || typeof away !== 'string' || !away.trim())
        return { field: 'away', error: 'away team name is required' };
    if (detentore !== 'home' && detentore !== 'away')
        return { field: 'detentore', error: 'detentore must be "home" or "away"' };
    if (!outcome || !VALID_OUTCOMES.has(outcome as string))
        return { field: 'outcome', error: 'outcome must be one of: n, v, s, d' };

    if (!data || typeof data !== 'string')
        return { field: 'data', error: 'data is required' };
    const parsed = new Date(data);
    if (isNaN(parsed.getTime()))
        return { field: 'data', error: 'data is not a valid date' };

    if (outcome !== 'n') {
        if (!risultato || typeof risultato !== 'string' || !SCORE_RE.test(risultato))
            return { field: 'risultato', error: 'risultato must be in "X-Y" format with non-negative integers' };
        const [a, b] = risultato.split('-').map(Number);
        if (a < 0 || b < 0)
            return { field: 'risultato', error: 'score values must be non-negative' };
    }

    return null;
}

function getClientIp(request: Request): string {
    return (
        request.headers.get('x-forwarded-for')?.split(',')[0].trim() ??
        request.headers.get('x-real-ip') ??
        'unknown'
    );
}

export async function GET(request: Request, {params,}: {params: Promise<{league: string}>}) {

    const league = (await params).league || "serie_a";

    try {
        const rows = await withDb(async (client) => {
            const matchRepo = new MatchRepository(client);
            return matchRepo.findAllByLeagueDesc(league);
        });
        return NextResponse.json(rows, { status: 200 });
    } catch (error) {
        console.error('Errore durante l\'esecuzione della query:', error);
        return NextResponse.json({ error: 'Errore durante l\'esecuzione della query' }, { status: 500 });
    }
}

export async function POST(request: Request, {params,}: {params: Promise<{league: string}>}) {

    const league = (await params).league || "serie_a";

    // Accept NextAuth session OR a pre-shared bearer token for CI automation
    const session = await getServerSession();
    const authHeader = request.headers.get('Authorization');
    const automationSecret = process.env.AUTOMATION_SECRET;
    const isAutomated = automationSecret && authHeader === `Bearer ${automationSecret}`;

    console.info('session:', session, 'isAutomated:', isAutomated);
    if (!session && !isAutomated) {
        return NextResponse.json({ error: 'Non autorizzato' }, { status: 401 });
    }

    const body = await request.json();
    const ip = getClientIp(request);

    const validationError = validateMatchPayload(body);
    if (validationError) {
        console.warn('[match-validation] rejected', { ip, field: validationError.field, home: body.home, away: body.away, data: body.data });
        return NextResponse.json({ error: validationError.error, field: validationError.field }, { status: 400 });
    }

    const { home, away, detentore, risultato, note, data, outcome } = body as Record<string, string>;
    const rawDetentoreName = detentore === "home" ? home : away;
    const rawSfidanteName = detentore === "home" ? away : home;
    const noteValue = note || league.replace(/_/g, " ");

    try {
        await withDb(async (client) => {
            const matchRepo = new MatchRepository(client);
            const teamRepo = new TeamRepository(client);
            const statsRepo = new StatsRepository(client);

            // Normalize team names: namesMap first, then DB aliases fallback
            const detentoreName = await resolveTeamName(rawDetentoreName, league, teamRepo);
            const sfidanteName = await resolveTeamName(rawSfidanteName, league, teamRepo);

            // Warn if a resolved name is not yet in squadre (new team first appearance)
            const knownTeams = await teamRepo.findAllByLeague(league);
            const knownSet = new Set(knownTeams.map((r) => r.squadra));
            for (const name of [detentoreName, sfidanteName]) {
                if (!knownSet.has(name)) {
                    console.warn('[match-validation] unknown team (new or unresolved)', { ip, team: name, raw: rawDetentoreName === name ? rawDetentoreName : rawSfidanteName, league });
                }
            }

            const existingMatch = await matchRepo.findExisting(league, home, away, data);
            console.info('existingMatch', existingMatch);
            const operationType = existingMatch ? "update" : "insert";
            const previousMatch = await matchRepo.findPreviousPlayed(league, data);
            console.info(operationType, previousMatch);
            const previousDuration = previousMatch?.durata ?? 0;
            const previousDate = previousMatch?.data ?? null;
            const numero = existingMatch ? existingMatch.numero : (previousMatch ? previousMatch.numero + 1 : 1);

            const updatedPreviousDuration = previousDuration + (new Date(data).getDate() - (previousDate ? new Date(previousDate).getDate() : 0));

            let durata = 0;
            if (outcome !== "s") {
                durata += updatedPreviousDuration;
            }

            if (operationType === "update") {
                console.info('update');
                await matchRepo.update(league, home, away, data, numero, {
                    durata, outcome, risultato: risultato ?? '', note: noteValue, detentore: detentoreName, sfidante: sfidanteName,
                });
            } else {
                console.info('insert');
                if (outcome === "n") {
                    durata = 0;
                }
                await matchRepo.insert({
                    detentore: detentoreName, sfidante: sfidanteName, risultato: risultato ?? '', note: noteValue,
                    data, durata, league, home, away, outcome, numero,
                });
            }

            if (operationType === "update" && outcome !== "n") {
                console.info('update previous duration');
                await matchRepo.updatePreviousDuration(league, numero, updatedPreviousDuration);
            }

            console.info(league, home, away, detentoreName, sfidanteName, risultato, outcome, previousDuration, updatedPreviousDuration, durata, data, numero);
            await updateStats(teamRepo, matchRepo, statsRepo, league, home, away, detentoreName, sfidanteName, risultato ?? '', outcome, previousDuration, updatedPreviousDuration, durata, data, numero);
        });

        return NextResponse.json([], { status: 200 });
    } catch (error) {
        console.error('Errore durante l\'esecuzione della query:', error);
        return NextResponse.json({ error: 'Errore durante l\'esecuzione della query' }, { status: 500 });
    }
}
