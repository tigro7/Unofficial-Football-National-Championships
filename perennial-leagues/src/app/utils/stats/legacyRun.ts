import { IStatsRepository } from '@/domain/ports/IStatsRepository';
import { StatContext, StatModule, StatResult, StatRow } from "./types";

function tier(regni: number): string {
    if (regni > 100) return "Platinum";
    if (regni > 50) return "Gold";
    if (regni > 25) return "Silver";
    if (regni > 15) return "Bronze";
    return "Iron";
}

const legacyRun: StatModule = {
    name: "legacyRun",
    recalcDedup: (row: StatRow) => `Legacy Run:${row.squadra}`,

    compute({ match: m, squadreMap, league }: StatContext): StatResult | null {
        const state = squadreMap.get(m.detentore);
        if (!state || state.regni <= 10) return null;
        const statistica = `Legacy Run ${tier(state.regni)}`;
        return { rows: [{ squadra: m.detentore, data: m.data, league, statistica, valore: state.regni, numero: m.numero }] };
    },

    async persist(repo: IStatsRepository, league: string, { rows }: StatResult): Promise<void> {
        for (const r of rows) {
            if (await repo.existsByPatternAndTeam(league, 'Legacy Run%', r.squadra)) {
                await repo.updateByPatternAndTeam(league, 'Legacy Run%', r.squadra, {
                    data: r.data, statistica: r.statistica, valore: r.valore, numero: r.numero,
                });
            } else {
                await repo.insert(r, league);
            }
        }
    },
};

export default legacyRun;
