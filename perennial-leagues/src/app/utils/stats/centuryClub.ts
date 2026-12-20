import { IStatsRepository } from '@/domain/ports/IStatsRepository';
import { StatContext, StatModule, StatResult, StatRow } from "./types";

function tier(durata: number): string {
    if (durata > 3650) return "Gold";
    if (durata > 1826) return "Silver";
    return "Bronze";
}

const centuryClub: StatModule = {
    name: "centuryClub",
    recalcDedup: (row: StatRow) => `Century Club:${row.squadra}`,

    compute({ match: m, squadreMap, league }: StatContext): StatResult | null {
        const state = squadreMap.get(m.detentore);
        if (!state || state.durata <= 365) return null;
        const statistica = `Century Club ${tier(state.durata)}`;
        return { rows: [{ squadra: m.detentore, data: m.data, league, statistica, valore: state.durata, numero: m.numero }] };
    },

    async persist(repo: IStatsRepository, league: string, { rows }: StatResult): Promise<void> {
        for (const r of rows) {
            if (await repo.existsByPatternAndTeam(league, 'Century Club%', r.squadra)) {
                await repo.updateByPatternAndTeam(league, 'Century Club%', r.squadra, {
                    data: r.data, statistica: r.statistica, valore: r.valore, numero: r.numero,
                });
            } else {
                await repo.insert(r, league);
            }
        }
    },
};

export default centuryClub;
