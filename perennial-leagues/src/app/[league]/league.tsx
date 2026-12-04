'use client';

import { useEffect, useState } from 'react';
import normalizeLeagueName from '../utils/leaguesMap';
import getLeagueDesc from '../utils/leaguesDescMap';
import Card from '../components/Card';
import MiniTimeline from '../components/MiniTimeline';

const League = ({league = 'serie_a'} : { league: string}) => {
    const [nextMatchNumber, setNextMatchNumber] = useState<string | null>(null);
    const [lastMatchNumber, setLastMatchNumber] = useState<string | null>(null);
    const [randomMatchNumber, setRandomMatchNumber] = useState<string | null>(null);
    const [reigningChampion, setReigningChampion] = useState<string | null>(null);
    const [lastOutcome, setLastOutcome] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
      const fetchNextMatch = async () => {
        try {
            const host = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';
            const response = await fetch(`${host}/api/${league}/matches/last`);
            const data = (await response.json())[0];
            setNextMatchNumber(data.numero);
            const lastMatch = Number(data.numero) - 1;
            setLastMatchNumber(String(lastMatch));
            const randMatch = Math.floor(Math.random() * Number(data.numero));
            setRandomMatchNumber(String(randMatch));
            setReigningChampion(data.detentore);
            setLastOutcome(data.outcome);
        } catch (error) {
          console.error("Error fetching next match:", error);
        } finally {
          setIsLoading(false);
        }
      };

      fetchNextMatch();
    }, [league]);

    return (
        <>
          <h3 className="h3 w-full lg:w-1/2">{normalizeLeagueName(league)}</h3>
          <title>{normalizeLeagueName(league)} - UFNC</title>
          <span className="par w-full lg:w-1/2 text-primary mt-[var(--margin-md)] block">
            {getLeagueDesc(league)}
          </span>

          <section className="section mt-[var(--margin-big)]">
            <span className="section-label">Explore</span>
            {!isLoading && reigningChampion && (lastOutcome === 'v' || lastOutcome === 'd' || lastOutcome === 'n') && (
                <p className="par text-primary mb-[var(--margin-md)]">
                    {lastOutcome === 'n'
                        ? <>Next challenge coming up — <strong>{reigningChampion}</strong> is the defending title holder.</>
                        : <>The title is intact — <strong>{reigningChampion}</strong> successfully defended in the last match.</>
                    }
                </p>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-[var(--margin-lg)]">
              <Card imageSrc='/card_background.png' title='Titles Timeline' description='Unravel the full history of title contention' buttonText='Explore' buttonLink={`/${league}/timeline`} />
              <Card imageSrc='/card_background.png' title={isLoading ? ('Reigning Champion') : reigningChampion ? (`Reigning Champion`) : ('No available Champion')} description='Bow to the reigning champion' buttonText={isLoading ? 'Loading...' : reigningChampion ? reigningChampion : 'Uh oh! Something is missing...'} buttonLink={reigningChampion ? `/${league}/team/${reigningChampion}` : "#"} />
              <Card imageSrc='/card_background.png' title='Stats & Stuff' description='Some geeky and nerdy charts and related stats.' buttonText='Dive in!' buttonLink={`/${league}/ranks`} />
            </div>
          </section>

          <section className="section">
            <span className="section-label">Matches</span>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-[var(--margin-lg)]">
              <Card imageSrc='/card_background.png' title='Random Match' description="Let me pick an interesting match! (or a boring one, I'm a card description, not a football expert)" buttonText='Try your luck!' buttonLink={randomMatchNumber ? `/${league}/match/${randomMatchNumber}` : "#"} />
              <Card imageSrc='/card_background.png' title='Last Match' description="Was the last title challenge successful? Did the reigning champion manage to defend their title?" buttonText='Find out!' buttonLink={lastMatchNumber ? `/${league}/match/${lastMatchNumber}` : "#"} />
              <Card imageSrc='/card_background.png' title='Next Match' description="The next challenge is scheduled! Pick your favourite treat and join us in the stands." buttonText='Show me!' buttonLink={nextMatchNumber ? `/${league}/match/${nextMatchNumber}` : "#"} />
            </div>
          </section>

          <section className="section">
            <span className="section-label">Recent History</span>
            <MiniTimeline league={league} />
          </section>
        </>
      );
};

export default League;