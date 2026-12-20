import { IStatsRepository } from '@/domain/ports/IStatsRepository';
import { StatContext, StatModule, StatResult } from "./types";

const longestReigning: StatModule = {
    name: "longestReigning",
    recalcDedup: () => "Longest Reigning",

    compute({ allMatches, squadreMap, league }: StatContext): StatResult | null {
        const allSquadre = [...squadreMap.values()].filter(s => s.durata > 0);
        if (allSquadre.length === 0) return null;
        const longest = allSquadre.reduce((best, s) => (s.durata > best.durata ? s : best));
        const lm = [...allMatches].reverse().find(x => x.detentore === longest.squadra);
        if (!lm) return null;
        return { rows: [{ squadra: longest.squadra, data: lm.data, league, statistica: "Longest Reigning", valore: longest.durata, numero: lm.numero }] };
    },

    async persist(repo: IStatsRepository, league: string, { rows }: StatResult): Promise<void> {
        if (rows.length === 0) return;
        const r = rows[0];
        await repo.updateByStatIn(league, ['Longest Reigning', 'Longest Combined Reign'], {
            data: r.data, squadra: r.squadra, statistica: 'Longest Reigning', valore: r.valore, numero: r.numero,
        });
    },
};

export default longestReigning;
