import { IStatsRepository } from '@/domain/ports/IStatsRepository';
import { StatContext, StatModule, StatResult } from "./types";

const millenial: StatModule = {
    name: "millenial",

    compute({ match: m, allMatches, league }: StatContext): StatResult | null {
        const isFirstTitle = !allMatches.slice(0, -1).some(x => x.detentore === m.detentore);
        if (!isFirstTitle) return null;
        if (new Date(m.data).getFullYear() < 2000) return null;
        return { rows: [{ squadra: m.detentore, data: m.data, league, statistica: "Millenial", valore: null, numero: m.numero }] };
    },

    async persist(repo: IStatsRepository, league: string, { rows }: StatResult): Promise<void> {
        for (const r of rows) {
            await repo.deleteByStatAndTeam(league, r.squadra, 'Boomer');
            await repo.insert(r, league);
        }
    },
};

export default millenial;
