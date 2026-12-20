import { ITeamRepository } from '@/domain/ports/ITeamRepository';
import normalizeTeamName from "./namesMap";

export async function resolveTeamName(
    raw: string,
    league: string,
    teamRepo: ITeamRepository
): Promise<string> {
    // 1. static namesMap (~2100 known historical variants)
    const mapped = normalizeTeamName(raw);
    if (mapped !== raw) return mapped;

    // 2. DB aliases — escape hatch for variants not in namesMap
    const resolved = await teamRepo.findByAlias(league, raw);
    return resolved ?? raw;
}
