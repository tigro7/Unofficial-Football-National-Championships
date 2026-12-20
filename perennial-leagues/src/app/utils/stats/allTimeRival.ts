import { IStatsRepository } from '@/domain/ports/IStatsRepository';
import { StatContext, StatModule, StatResult, StatRow } from "./types";

const allTimeRival: StatModule = {
    name: "allTimeRival",
    recalcDedup: (row: StatRow) => `All Time Rivals:${row.squadra}:${row.statistica}`,

    compute({ match: m, allMatches, league }: StatContext): StatResult | null {
        if (m.outcome !== "s") return null;
        const rivalCount = allMatches.filter(x =>
            x.outcome === "s" && x.sfidante === m.sfidante && x.detentore === m.detentore
        ).length;
        if (rivalCount < 5) return null;
        return { rows: [{ squadra: m.detentore, data: m.data, league, statistica: `All Time Rival vs ${m.sfidante}`, valore: rivalCount, numero: m.numero }] };
    },

    async persist(repo: IStatsRepository, league: string, { rows }: StatResult): Promise<void> {
        for (const r of rows) {
            if (await repo.existsByStatAndTeam(league, r.statistica, r.squadra)) {
                await repo.updateByStatAndTeam(league, r.statistica, r.squadra, {
                    data: r.data, valore: r.valore, numero: r.numero,
                });
            } else {
                await repo.insert(r, league);
            }
        }
    },
};

export default allTimeRival;
