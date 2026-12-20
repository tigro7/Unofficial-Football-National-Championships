import { IStatsRepository } from '@/domain/ports/IStatsRepository';
import { StatContext, StatModule, StatResult, StatRow } from "./types";

const consolationPrize: StatModule = {
    name: "consolationPrize",
    recalcDedup: (row: StatRow) => row.statistica,

    compute({ allMatches, squadreMap, league }: StatContext): StatResult | null {
        const rows: StatRow[] = [];
        const sorted = [...squadreMap.values()]
            .filter(s => s.regni === 0 && s.sfide > 0)
            .sort((a, b) => b.sfide - a.sfide);
        sorted.slice(0, 10).forEach((s, idx) => {
            const lastMatch = [...allMatches].reverse().find(m => m.sfidante === s.squadra || m.detentore === s.squadra);
            rows.push({
                squadra: s.squadra,
                data: lastMatch?.data ?? null,
                league,
                statistica: `Consolation Prize ${idx + 1}`,
                valore: s.sfide,
                numero: lastMatch?.numero ?? null,
            });
        });
        return rows.length > 0 ? { rows, deletePattern: "Consolation Prize%" } : null;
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

export default consolationPrize;
