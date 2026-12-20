import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import type { IMatchRepository } from "@/domain/ports/IMatchRepository";
import type { ITeamRepository } from "@/domain/ports/ITeamRepository";
import type { IStatsRepository } from "@/domain/ports/IStatsRepository";
import type { Match, SquadraState, StatRow } from "@/app/utils/stats/types";
import updateStats from "../statsCalc";

const LEAGUE = "serie_a";
const DATA = "2024-05-10";

const CURR_MATCH: Match = {
  numero: 100, detentore: "Juventus", sfidante: "Milan",
  outcome: "s", data: DATA, durata: 0, league: LEAGUE,
  home: "Juventus", away: "Milan", risultato: "1-0",
};

const mkSquadraState = (squadra: string, overrides: Partial<SquadraState> = {}): SquadraState => ({
  squadra, regni: 1, durata: 0, media: 0,
  colore_primario: "#000000", colore_secondario: "#FFFFFF",
  league: LEAGUE, difese: 0, media_difese: 0, sfide: 0,
  ...overrides,
});

interface FakeOptions {
  holderState?: SquadraState | null;
  sfidanteState?: SquadraState | null;
  allMatches?: Match[];
  allSquadre?: SquadraState[];
  existsByStat?: boolean;
  existsByPatternAndTeam?: boolean;
  existsByStatAndTeam?: boolean;
}

function createFakeMocks(options?: FakeOptions) {
  const teamCalls: {
    insertTeam: [string, string, Partial<SquadraState>][];
    updateTeamStats: [string, string, Partial<SquadraState>][];
  } = { insertTeam: [], updateTeamStats: [] };

  const statsCalls: {
    insert: [StatRow, string][];
    deleteByPattern: [string, string][];
    deleteByStatAndTeam: [string, string, string][];
    updateByStat: [string, string, Partial<StatRow>][];
    updateByStatAndTeam: [string, string, string, Partial<StatRow>][];
    updateByPatternAndTeam: [string, string, string, Partial<StatRow>][];
    updateByStatIn: [string, string[], Partial<StatRow>][];
  } = {
    insert: [], deleteByPattern: [], deleteByStatAndTeam: [],
    updateByStat: [], updateByStatAndTeam: [], updateByPatternAndTeam: [], updateByStatIn: [],
  };

  let findByNameCount = 0;

  const teamRepo: ITeamRepository = {
    findByName: vi.fn(async () => {
      const idx = findByNameCount++;
      if (idx === 0) return options?.holderState !== undefined ? options.holderState : null;
      return options?.sfidanteState !== undefined ? options.sfidanteState : null;
    }),
    findAllByLeague: vi.fn(async () => options?.allSquadre ?? []),
    insertTeam: vi.fn(async (league, name, initial) => { teamCalls.insertTeam.push([league, name, initial]); }),
    updateTeamStats: vi.fn(async (league, name, fields) => { teamCalls.updateTeamStats.push([league, name, fields]); }),
    findWithRankings: vi.fn(async () => null),
    findNoTitles: vi.fn(async () => []),
    findByAlias: vi.fn(async () => null),
    findColors: vi.fn(async () => null),
    findForSitemap: vi.fn(async () => []),
    updateColors: vi.fn(async () => {}),
    updateAliases: vi.fn(async () => {}),
    insertFull: vi.fn(async () => {}),
    updateFull: vi.fn(async () => false),
    resetLeague: vi.fn(async () => {}),
  };

  const matchRepo: IMatchRepository = {
    findPlayedByLeague: vi.fn(async () => options?.allMatches ?? []),
    findAllByLeagueAsc: vi.fn(async () => []),
    findAllByLeagueDesc: vi.fn(async () => []),
    findByNumeroWithNavigation: vi.fn(async () => null),
    findByNumero: vi.fn(async () => null),
    findPreviousPlayed: vi.fn(async () => null),
    findExisting: vi.fn(async () => null),
    findLast: vi.fn(async () => null),
    findLastPlayed: vi.fn(async () => null),
    findLastByTeam: vi.fn(async () => []),
    findStartDate: vi.fn(async () => null),
    findNextDate: vi.fn(async () => null),
    findPreviousDate: vi.fn(async () => null),
    findH2H: vi.fn(async () => ({ wond: 0, draw: 0, wons: 0 })),
    findLastDetentore: vi.fn(async () => []),
    countReignsByTeamBeforeNumero: vi.fn(async () => 0),
    findPlayedAfter: vi.fn(async () => []),
    findForSitemap: vi.fn(async () => []),
    insert: vi.fn(async () => {}),
    update: vi.fn(async () => {}),
    updatePreviousDuration: vi.fn(async () => {}),
  };

  const statsRepo: IStatsRepository = {
    insert: vi.fn(async (row, league) => { statsCalls.insert.push([row, league]); }),
    deleteByPattern: vi.fn(async (league, pattern) => { statsCalls.deleteByPattern.push([league, pattern]); }),
    deleteByStatAndTeam: vi.fn(async (league, squadra, stat) => { statsCalls.deleteByStatAndTeam.push([league, squadra, stat]); }),
    existsByStat: vi.fn(async () => options?.existsByStat ?? false),
    existsByStatAndTeam: vi.fn(async () => options?.existsByStatAndTeam ?? false),
    existsByPatternAndTeam: vi.fn(async () => options?.existsByPatternAndTeam ?? false),
    updateByStat: vi.fn(async (league, stat, fields) => { statsCalls.updateByStat.push([league, stat, fields]); }),
    updateByStatAndTeam: vi.fn(async (league, stat, squadra, fields) => { statsCalls.updateByStatAndTeam.push([league, stat, squadra, fields]); }),
    updateByPatternAndTeam: vi.fn(async (league, pattern, squadra, fields) => { statsCalls.updateByPatternAndTeam.push([league, pattern, squadra, fields]); }),
    updateByStatIn: vi.fn(async (league, stats, fields) => { statsCalls.updateByStatIn.push([league, stats, fields]); }),
    countByTeam: vi.fn(async () => []),
    findByTeam: vi.fn(async () => []),
    findByMatchNumero: vi.fn(async () => []),
    findByPattern: vi.fn(async () => []),
    findByPatternRanked: vi.fn(async () => []),
    findAllByLeague: vi.fn(async () => []),
    deleteByLeague: vi.fn(async () => {}),
    getCheckpoint: vi.fn(async () => null),
    saveCheckpoint: vi.fn(async () => {}),
  };

  return { teamRepo, matchRepo, statsRepo, teamCalls, statsCalls };
}

function run(
  mocks: ReturnType<typeof createFakeMocks>,
  o: {
    outcome: string;
    holder?: string;
    challenger?: string;
    previousDuration?: number;
    updatedPreviousDuration?: number;
    durata?: number;
  }
) {
  const holder = o.holder ?? "Juventus";
  const challenger = o.challenger ?? "Milan";
  return updateStats(
    mocks.teamRepo, mocks.matchRepo, mocks.statsRepo,
    LEAGUE, holder, challenger, holder, challenger, "1-0", o.outcome,
    o.previousDuration ?? 0, o.updatedPreviousDuration ?? 0, o.durata ?? 0, DATA, 100
  );
}

beforeEach(() => {
  vi.spyOn(console, "info").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("updateStats", () => {
  it("does nothing when the match has not been played (outcome 'n')", async () => {
    const mocks = createFakeMocks();
    await run(mocks, { outcome: "n" });
    expect(mocks.teamRepo.findByName).not.toHaveBeenCalled();
  });

  it("title stolen ('s'): new holder gains a reign and the reign duration is added", async () => {
    const mocks = createFakeMocks({
      holderState: mkSquadraState("Juventus", { regni: 4, durata: 100, difese: 7, sfide: 0 }),
    });
    await run(mocks, { outcome: "s", durata: 30 });

    const holderUpdate = mocks.teamCalls.updateTeamStats.find(([, name]) => name === "Juventus");
    // regni+1=5, durata+30=130, media=floor(130/5)=26, difese unchanged=7, media_difese=round(7/5*100)/100=1.4
    expect(holderUpdate![2]).toEqual({ regni: 5, durata: 130, media: 26, difese: 7, media_difese: 1.4 });
  });

  it("title stolen ('s'): challenger's sfide is not touched", async () => {
    const mocks = createFakeMocks({
      holderState: mkSquadraState("Juventus", { regni: 4, durata: 100, difese: 7 }),
    });
    await run(mocks, { outcome: "s", durata: 30 });
    expect(mocks.teamCalls.updateTeamStats.some(([, name]) => name === "Milan")).toBe(false);
  });

  it("title defended ('v'): holder keeps reigns, gains a defence and the extended duration", async () => {
    const mocks = createFakeMocks({
      holderState: mkSquadraState("Juventus", { regni: 4, durata: 100, difese: 7, sfide: 2 }),
      sfidanteState: mkSquadraState("Milan", { sfide: 2 }),
    });
    await run(mocks, { outcome: "v", previousDuration: 10, updatedPreviousDuration: 25 });

    const holderUpdate = mocks.teamCalls.updateTeamStats.find(([, name]) => name === "Juventus");
    // durata 100 + (25 - 10) = 115, difese 7 + 1 = 8, media_difese 8 / 4 = 2
    expect(holderUpdate![2]).toEqual({ regni: 4, durata: 115, media: 28, difese: 8, media_difese: 2 });
  });

  it("title defended ('v'): challenger's sfide is incremented", async () => {
    const mocks = createFakeMocks({
      holderState: mkSquadraState("Juventus", { regni: 4, durata: 100, difese: 7, sfide: 2 }),
      sfidanteState: mkSquadraState("Milan", { sfide: 2 }),
    });
    await run(mocks, { outcome: "v" });

    const sfidanteUpdate = mocks.teamCalls.updateTeamStats.find(([, name]) => name === "Milan");
    expect(sfidanteUpdate![2]).toEqual({ sfide: 3 });
  });

  it("draw ('d'): title stays with the holder (no extra reign) and counts as a defence", async () => {
    const mocks = createFakeMocks({
      holderState: mkSquadraState("Juventus", { regni: 2, durata: 60, difese: 1, sfide: 0 }),
      sfidanteState: mkSquadraState("Milan"),
    });
    await run(mocks, { outcome: "d" });

    const holderUpdate = mocks.teamCalls.updateTeamStats.find(([, name]) => name === "Juventus");
    expect(holderUpdate![2].regni).toBe(2);  // unchanged
    expect(holderUpdate![2].durata).toBe(60); // unchanged
    expect(holderUpdate![2].difese).toBe(2);  // incremented
  });

  it("inserts an unknown holder with a first reign and default colours", async () => {
    const mocks = createFakeMocks(); // holderState: null by default

    await run(mocks, { outcome: "s", holder: "Parma" });

    expect(mocks.teamCalls.insertTeam.some(([league, name]) => name === "Parma" && league === LEAGUE)).toBe(true);
    expect(mocks.teamCalls.updateTeamStats).toHaveLength(0);
  });

  it("inserts an unknown challenger with 0 reigns and 1 challenge on a non-steal", async () => {
    const mocks = createFakeMocks({
      holderState: mkSquadraState("Juventus", { regni: 1, durata: 10, difese: 0 }),
      sfidanteState: null,
    });
    await run(mocks, { outcome: "v", challenger: "Parma" });

    const challengerInsert = mocks.teamCalls.insertTeam.find(([, name]) => name === "Parma");
    expect(challengerInsert).toBeTruthy();
    expect(challengerInsert![2]).toMatchObject({ sfide: 1 });
  });

  it("records a 'Millenial' stat for a holder whose first title appears in allMatches (year ≥ 2000)", async () => {
    const mocks = createFakeMocks({
      holderState: mkSquadraState("Juventus", { regni: 0, durata: 0, difese: 0, sfide: 3 }),
      allMatches: [CURR_MATCH],
    });
    await run(mocks, { outcome: "s", durata: 5 });

    expect(mocks.statsCalls.insert.filter(([row]) => row.statistica === "Millenial")).toHaveLength(1);
    expect(mocks.statsCalls.deleteByStatAndTeam.filter(([,, stat]) => stat === "Boomer")).toHaveLength(1);
  });

  describe("regressions", () => {
    it("treats NULL difese/sfide as 0 instead of producing NaN/NULL", async () => {
      const holderRow = mkSquadraState("Juventus", { regni: 2, durata: 40, difese: null as unknown as number, sfide: null as unknown as number });
      const mocks = createFakeMocks({
        holderState: holderRow,
        sfidanteState: mkSquadraState("Milan", { sfide: null as unknown as number }),
      });
      await run(mocks, { outcome: "v" });
      const holderUpdate = mocks.teamCalls.updateTeamStats.find(([, name]) => name === "Juventus");
      expect(holderUpdate![2]).toEqual({ regni: 2, durata: 40, media: 20, difese: 1, media_difese: 0.5 });
      const sfidanteUpdate = mocks.teamCalls.updateTeamStats.find(([, name]) => name === "Milan");
      expect(sfidanteUpdate![2]).toEqual({ sfide: 1 });

      const steal = createFakeMocks({ holderState: holderRow });
      await run(steal, { outcome: "s", durata: 10 });
      const stealUpdate = steal.teamCalls.updateTeamStats.find(([, name]) => name === "Juventus");
      expect(stealUpdate![2].difese).toBe(0);
      expect(Number.isNaN(stealUpdate![2].media_difese)).toBe(false);
    });

    it("does not divide by zero for a holder with no reigns on a defence", async () => {
      const mocks = createFakeMocks({
        holderState: mkSquadraState("Juventus", { regni: 0, durata: 0, difese: 0 }),
        sfidanteState: mkSquadraState("Milan"),
      });
      await run(mocks, { outcome: "v" });
      const holderUpdate = mocks.teamCalls.updateTeamStats.find(([, name]) => name === "Juventus");
      expect(holderUpdate![2]).toMatchObject({ regni: 0, durata: 0, media: 0, difese: 1, media_difese: 0 });
    });

    it("does not crash when allMatches is empty (modules skip gracefully)", async () => {
      const mocks = createFakeMocks();
      await expect(run(mocks, { outcome: "s" })).resolves.toBeUndefined();
      expect(mocks.statsCalls.updateByStat).toHaveLength(0);
      expect(mocks.statsCalls.insert.filter(([row]) => String(row.statistica).startsWith("Decade Dominator"))).toHaveLength(0);
      expect(mocks.statsCalls.updateByStat.some(([, stat]) => stat === "Shortest Reign")).toBe(false);
    });

    it("updates the 'Longest Reigning' stat (also matching the legacy name)", async () => {
      const mocks = createFakeMocks({
        allMatches: [CURR_MATCH],
        allSquadre: [mkSquadraState("Juventus", { durata: 100 })],
      });
      await run(mocks, { outcome: "s" });
      const longestUpdate = mocks.statsCalls.updateByStatIn.find(([, stats]) => stats.includes("Longest Reigning"));
      expect(longestUpdate).toBeTruthy();
      expect(longestUpdate![1]).toContain("Longest Combined Reign");
    });

    it("inserts (rather than always updating) Century Club / Legacy Run stats when absent", async () => {
      // 5 previous steals + CURR_MATCH = 6 total (≥5 for AllTimeRival)
      const rivalMatches: Match[] = Array.from({ length: 5 }, (_, i) => ({
        numero: i + 1, detentore: "Juventus", sfidante: "Milan",
        outcome: "s", data: `2020-0${i + 1}-01`, durata: 0,
        league: LEAGUE, home: "Juventus", away: "Milan", risultato: "0-1",
      }));
      rivalMatches.push(CURR_MATCH);
      const mocks = createFakeMocks({
        allMatches: rivalMatches,
        // durata=400 → Bronze; regni=12 → Iron
        allSquadre: [mkSquadraState("Juventus", { regni: 12, durata: 400 })],
        existsByPatternAndTeam: false,
      });
      await run(mocks, { outcome: "s" });
      expect(mocks.statsCalls.insert.some(([row]) => row.statistica === "Century Club Bronze")).toBe(true);
      expect(mocks.statsCalls.insert.some(([row]) => row.statistica === "Legacy Run Iron")).toBe(true);
      expect(mocks.statsCalls.updateByPatternAndTeam).toHaveLength(0);
    });

    it("updates existing Century Club stat when one already exists", async () => {
      const mocks = createFakeMocks({
        allMatches: [CURR_MATCH],
        allSquadre: [mkSquadraState("Juventus", { durata: 2000 })], // 2000 > 1826 → Silver
        existsByPatternAndTeam: true,
      });
      await run(mocks, { outcome: "s" });
      const ccUpdate = mocks.statsCalls.updateByPatternAndTeam.find(([, pattern]) => pattern.startsWith("Century Club"));
      expect(ccUpdate).toBeTruthy();
      expect(ccUpdate![3].statistica).toBe("Century Club Silver");
    });

    it("stores the match gap (wait_matches) for the second Back to Back query", async () => {
      // prevMatch: Juventus steals from Roma at numero=97 (gap=3 matches, >30 days apart)
      const prevMatch: Match = {
        numero: 97, detentore: "Roma", sfidante: "Juventus", outcome: "s",
        data: "2024-01-01", durata: 0, league: LEAGUE, home: "Roma", away: "Juventus", risultato: "0-1",
      };
      const mocks = createFakeMocks({ allMatches: [prevMatch, CURR_MATCH] });
      await run(mocks, { outcome: "s" });
      const b2b = mocks.statsCalls.insert.filter(([row]) => row.statistica === "Back to Back");
      expect(b2b).toHaveLength(1);
      expect(b2b[0][0]).toMatchObject({ squadra: "Juventus", data: DATA, league: LEAGUE, statistica: "Back to Back", valore: 3, numero: 100 });
    });

    it("records 'Back to Back' when team reclaims the title within 30 days (days variant)", async () => {
      // prevMatch: Juventus steals from Roma 20 days before CURR_MATCH
      const prevMatch: Match = {
        numero: 97, detentore: "Roma", sfidante: "Juventus", outcome: "s",
        data: "2024-04-20", durata: 0, league: LEAGUE, home: "Roma", away: "Juventus", risultato: "0-1",
      };
      const mocks = createFakeMocks({ allMatches: [prevMatch, CURR_MATCH] });
      await run(mocks, { outcome: "s" });
      const b2b = mocks.statsCalls.insert.filter(([row]) => row.statistica === "Back to Back");
      expect(b2b).toHaveLength(1);
      expect(b2b[0][0]).toMatchObject({ squadra: "Juventus", data: DATA, league: LEAGUE, statistica: "Back to Back", valore: 20, numero: 100 });
    });

    it("updates an existing Decade Dominator record rather than inserting", async () => {
      // Juventus loses the title twice in 2020s → count=2 > 1 → fires
      const match95: Match = {
        numero: 95, detentore: "Juventus", sfidante: "Roma", outcome: "s",
        data: "2022-01-01", durata: 0, league: LEAGUE, home: "Juventus", away: "Roma", risultato: "0-1",
      };
      const match98: Match = {
        numero: 98, detentore: "Roma", sfidante: "Juventus", outcome: "s",
        data: "2023-01-01", durata: 0, league: LEAGUE, home: "Roma", away: "Juventus", risultato: "0-1",
      };
      const mocks = createFakeMocks({
        allMatches: [match95, match98, CURR_MATCH],
        existsByStat: true,
      });
      await run(mocks, { outcome: "s" });
      expect(mocks.statsCalls.updateByStat.some(([, stat]) => stat.startsWith("Decade Dominator"))).toBe(true);
      expect(mocks.statsCalls.insert.filter(([row]) => String(row.statistica).startsWith("Decade Dominator"))).toHaveLength(0);
    });

    it("records a 'Title Avenger' stat when the team wins back the title it previously lost", async () => {
      // t1: Milan was detentore, Juventus stole. Then Milan steals back (CURR_MATCH).
      const t1Match: Match = {
        numero: 90, detentore: "Milan", sfidante: "Juventus", outcome: "s",
        data: "2024-01-01", durata: 0, league: LEAGUE, home: "Milan", away: "Juventus", risultato: "0-1",
      };
      const mocks = createFakeMocks({ allMatches: [t1Match, CURR_MATCH] });
      await run(mocks, { outcome: "s" });
      const avenger = mocks.statsCalls.insert.filter(([row]) => row.statistica?.startsWith("Title Avenger"));
      expect(avenger).toHaveLength(1);
      // valore=0 steals between t1 and current; numero=100 (current match)
      expect(avenger[0][0]).toMatchObject({ squadra: "Juventus", data: DATA, league: LEAGUE, statistica: "Title Avenger vs Milan", valore: 0, numero: 100 });
    });

    it("records a 'Sleeping Giant' stat when a team wins after a 10-year absence", async () => {
      const oldMatch: Match = {
        numero: 5, detentore: "Juventus", sfidante: "Roma", outcome: "s",
        data: "2014-01-01", durata: 0, league: LEAGUE, home: "Juventus", away: "Roma", risultato: "0-1",
      };
      const midMatch: Match = {
        numero: 50, detentore: "Roma", sfidante: "Milan", outcome: "v",
        data: "2015-01-01", durata: 0, league: LEAGUE, home: "Roma", away: "Milan", risultato: "1-0",
      };
      const mocks = createFakeMocks({ allMatches: [oldMatch, midMatch, CURR_MATCH] });
      await run(mocks, { outcome: "s" });
      const sg = mocks.statsCalls.insert.filter(([row]) => row.statistica === "Sleeping Giant");
      expect(sg).toHaveLength(1);
      expect(sg[0][0].squadra).toBe("Juventus");
      expect(Number(sg[0][0].valore)).toBeGreaterThan(3650); // ~10 years in days
    });

    it("records a 'Newbie' stat on a team's very first match appearance", async () => {
      const mocks = createFakeMocks({ allMatches: [CURR_MATCH] });
      await run(mocks, { outcome: "s" });
      const newbies = mocks.statsCalls.insert.filter(([row]) => row.statistica === "Newbie");
      expect(newbies.length).toBeGreaterThanOrEqual(1);
      expect(newbies.some(([row]) => row.squadra === "Juventus")).toBe(true);
    });

    it("always deletes and re-inserts Stronghold, Consolation Prize, and King Slayer stats", async () => {
      const rankMatches: Match[] = [
        { numero: 1, detentore: "Roma", sfidante: "Juventus", outcome: "s", data: "2015-01-01", durata: 0, league: LEAGUE, home: "Roma", away: "Juventus", risultato: "0-1" },
        { numero: 2, detentore: "Juventus", sfidante: "Roma", outcome: "v", data: "2015-06-01", durata: 0, league: LEAGUE, home: "Juventus", away: "Roma", risultato: "1-0" },
        { numero: 3, detentore: "Juventus", sfidante: "Roma", outcome: "v", data: "2016-01-01", durata: 0, league: LEAGUE, home: "Juventus", away: "Roma", risultato: "1-0" },
        { numero: 4, detentore: "Juventus", sfidante: "Milan", outcome: "s", data: "2020-01-01", durata: 0, league: LEAGUE, home: "Juventus", away: "Milan", risultato: "0-1" },
        { numero: 5, detentore: "Milan", sfidante: "Juventus", outcome: "v", data: "2021-01-01", durata: 0, league: LEAGUE, home: "Milan", away: "Juventus", risultato: "1-0" },
        { numero: 6, detentore: "Milan", sfidante: "Juventus", outcome: "s", data: "2022-01-01", durata: 0, league: LEAGUE, home: "Milan", away: "Juventus", risultato: "0-1" },
        CURR_MATCH,
      ];
      const mocks = createFakeMocks({
        allMatches: rankMatches,
        allSquadre: [
          mkSquadraState("Juventus"),
          mkSquadraState("Roma", { regni: 0, sfide: 3 }),
          mkSquadraState("Milan", { regni: 1, durata: 30 }),
        ],
      });
      await run(mocks, { outcome: "s" });
      expect(mocks.statsCalls.deleteByPattern.some(([, p]) => p.startsWith("Stronghold"))).toBe(true);
      expect(mocks.statsCalls.deleteByPattern.some(([, p]) => p.startsWith("Consolation Prize"))).toBe(true);
      expect(mocks.statsCalls.deleteByPattern.some(([, p]) => p.startsWith("King Slayer"))).toBe(true);
    });

    it("updates an existing Legacy Run record rather than inserting", async () => {
      const mocks = createFakeMocks({
        allMatches: [CURR_MATCH],
        allSquadre: [mkSquadraState("Juventus", { regni: 12 })], // 10 < 12 ≤ 15 → Iron
        existsByPatternAndTeam: true,
      });
      await run(mocks, { outcome: "s" });
      const legacyUpdate = mocks.statsCalls.updateByPatternAndTeam.find(([, pattern]) => pattern.startsWith("Legacy Run"));
      expect(legacyUpdate).toBeTruthy();
      expect(legacyUpdate![3].statistica).toBe("Legacy Run Iron");
      expect(mocks.statsCalls.insert.filter(([row]) => row.statistica === "Legacy Run Iron")).toHaveLength(0);
    });

    it("inserts a Dynasty Builder 'Class of' stat when no record exists for the decade", async () => {
      // durata > 0 is required for classOf to produce a non-zero totalDurata and pick a best team
      const classMatch: Match = { ...CURR_MATCH, durata: 100 };
      const mocks = createFakeMocks({ allMatches: [classMatch] });
      await run(mocks, { outcome: "s", durata: 100 });
      expect(mocks.statsCalls.insert.some(([row]) => String(row.statistica).startsWith("Class of"))).toBe(true);
    });

    it("updates existing Class of rows for both decades of a cross-decade reign", async () => {
      const matches: Match[] = [
        { ...CURR_MATCH, numero: 99, data: "2019-12-20", durata: 0 },
        { ...CURR_MATCH, outcome: "v", durata: 1603 },
      ];
      const mocks = createFakeMocks({
        allMatches: matches,
        existsByStat: true,
      });
      await run(mocks, { outcome: "v", updatedPreviousDuration: 1603 });
      const classOfUpdates = mocks.statsCalls.updateByStat.filter(([, stat]) => stat.startsWith("Class of"));
      expect(classOfUpdates.map(([, stat, fields]) => [fields.data, fields.valore, fields.squadra, fields.numero, LEAGUE, stat]))
        .toEqual([
          [DATA, 12, "Juventus", 100, LEAGUE, "Class of 2010"],
          [DATA, 1591, "Juventus", 100, LEAGUE, "Class of 2020"],
        ]);
      expect(mocks.statsCalls.insert.filter(([row]) => String(row.statistica).startsWith("Class of"))).toHaveLength(0);
    });

    it("brand-new team (first time in DB) also receives the 'Millenial' stat on first steal", async () => {
      const atalantaMatch: Match = { ...CURR_MATCH, detentore: "Atalanta", home: "Atalanta" };
      const mocks = createFakeMocks({ allMatches: [atalantaMatch] });
      await run(mocks, { outcome: "s", holder: "Atalanta" });
      expect(mocks.statsCalls.insert.some(([row]) => row.statistica === "Millenial")).toBe(true);
    });

    it("updates the 'Shortest Reign' stat after every match", async () => {
      const mocks = createFakeMocks({
        allMatches: [CURR_MATCH],
        allSquadre: [mkSquadraState("Juventus", { durata: 50 })],
      });
      await run(mocks, { outcome: "s" });
      const shortestUpdate = mocks.statsCalls.updateByStat.find(([, stat]) => stat === "Shortest Reign");
      expect(shortestUpdate).toBeTruthy();
      expect(shortestUpdate![2].squadra).toBe("Juventus");
      expect(shortestUpdate![0]).toBe(LEAGUE);
    });

    it("does not emit All-Time Rivals when the pair has fewer than 5 steals", async () => {
      // 3 previous + CURR_MATCH = 4 total; rivalCount < 5 → no stat
      const rivalMatches: Match[] = Array.from({ length: 3 }, (_, i) => ({
        numero: i + 1, detentore: "Juventus", sfidante: "Milan",
        outcome: "s", data: `2020-0${i + 1}-01`, durata: 0,
        league: LEAGUE, home: "Juventus", away: "Milan", risultato: "0-1",
      }));
      rivalMatches.push(CURR_MATCH);
      const mocks = createFakeMocks({ allMatches: rivalMatches });
      await run(mocks, { outcome: "s" });
      expect(mocks.statsCalls.insert.filter(([row]) => row.statistica === "All Time Rival vs Milan")).toHaveLength(0);
      expect(mocks.statsCalls.updateByStatAndTeam.filter(([, stat]) => stat === "All Time Rival vs Milan")).toHaveLength(0);
    });
  });
});
