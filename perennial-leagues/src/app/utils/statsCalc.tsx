import { IMatchRepository } from '@/domain/ports/IMatchRepository';
import { IStatsRepository } from '@/domain/ports/IStatsRepository';
import { ITeamRepository } from '@/domain/ports/ITeamRepository';
import { ALL_STAT_MODULES, Match, SquadraState, StatContext } from "./stats";

const updateStats = async (
    teamRepo: ITeamRepository,
    matchRepo: IMatchRepository,
    statsRepo: IStatsRepository,
    league: string, _home: string, _away: string,
    detentoreName: string, sfidanteName: string, _risultato: string, outcome: string,
    previousDuration: number, updatedPreviousDuration: number, _durata: number,
    _data: string, numero: number
) => {
    if (outcome === "n") return;

    // ---- squadre: detentore ----
    const existing = await teamRepo.findByName(league, detentoreName);
    if (!existing) {
        await teamRepo.insertTeam(league, detentoreName, { regni: 1, durata: 0, media: 0, difese: 0, media_difese: 0 });
    } else {
        const currentRegni = existing.regni ?? 0;
        const currentDurata = existing.durata ?? 0;
        const currentDifese = existing.difese ?? 0;
        const regni = outcome === "s" ? currentRegni + 1 : currentRegni;
        const reignDuration = outcome === "s" ? currentDurata + _durata : currentDurata + (updatedPreviousDuration - previousDuration);
        const reignDefences = outcome === "s" ? currentDifese : currentDifese + 1;
        const defAverage = regni > 0 ? Math.round((reignDefences / regni) * 100) / 100 : 0;
        await teamRepo.updateTeamStats(league, detentoreName, {
            regni,
            durata: reignDuration,
            media: regni > 0 ? Math.floor(reignDuration / regni) : 0,
            difese: reignDefences,
            media_difese: defAverage,
        });
    }

    // ---- squadre: sfidante (only when outcome != 's') ----
    if (outcome !== "s") {
        const rivalExisting = await teamRepo.findByName(league, sfidanteName);
        if (!rivalExisting) {
            await teamRepo.insertTeam(league, sfidanteName, { sfide: 1 });
        } else {
            await teamRepo.updateTeamStats(league, sfidanteName, { sfide: (rivalExisting.sfide ?? 0) + 1 });
        }
    }

    // ---- build StatContext ----
    const allMatches: Match[] = await matchRepo.findPlayedByLeague(league);

    const allSquadre = await teamRepo.findAllByLeague(league);
    const squadreMap = new Map<string, SquadraState>(allSquadre.map(s => [s.squadra, s]));

    const match = allMatches.find(m => m.numero === numero);
    if (!match) {
        console.warn("statsCalc: current match not found in allMatches, numero=", numero);
        return;
    }

    const ctx: StatContext = { league, match, allMatches, squadreMap };

    // ---- run all stat modules ----
    for (const mod of ALL_STAT_MODULES) {
        try {
            const result = mod.compute(ctx);
            if (result && result.rows.length > 0) {
                await mod.persist(statsRepo, league, result);
            }
        } catch (err) {
            console.error(`statsCalc: module ${mod.name} failed`, err);
        }
    }

    console.info("statsCalc done for match", numero, league);
};

export default updateStats;
