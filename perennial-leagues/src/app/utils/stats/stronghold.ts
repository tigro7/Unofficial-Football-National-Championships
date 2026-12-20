import { IStatsRepository } from '@/domain/ports/IStatsRepository';
import { StatContext, StatModule, StatResult, StatRow, computeReigns } from "./types";

const stronghold: StatModule = {
    name: "stronghold",
    recalcDedup: (row: StatRow) => row.statistica,

    compute({ allMatches, league }: StatContext): StatResult | null {
        const reigns = computeReigns(allMatches);
        const top = [...reigns].sort((a, b) => b.partite - a.partite).slice(0, 10);
        const rows: StatRow[] = [];
        top.forEach((r, idx) => {
            const lm = allMatches.find(x => x.detentore === r.detentore && x.data === r.fineRegno);
            if (lm) {
                rows.push({ squadra: r.detentore, data: r.fineRegno, league, statistica: `Stronghold Record ${idx + 1}`, valore: r.partite, numero: lm.numero });
            }
        });
        return rows.length > 0 ? { rows, deletePattern: "Stronghold%" } : null;
    },

    async persist(repo: IStatsRepository, league: string, { rows, deletePattern }: StatResult): Promise<void> {
        if (deletePattern) {
            await repo.deleteByPattern(league, deletePattern);
        }
        for (const r of rows) {
            await repo.insert(r, league);
        }
    },
};

export default stronghold;
