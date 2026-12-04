'use client'

import Jersey from "@/app/components/Jersey";
import TimelineByDecades from "@/app/components/TimelineByDecades";
import TeamLink from "@/app/components/TeamLink";
import StatContainer from "@/app/components/StatContainer";
import Link from "next/link";
import normalizeLeagueName from "@/app/utils/leaguesMap";

const maxDate = (date1: Date, date2: Date) => {
  return date1 > date2 ? date1 : date2;
};

const minDate = (date1: Date, date2: Date) => {
  return date1 < date2 ? date1 : date2;
};

const generateTimelineByDecade = (squadre: {squadra: string, colors: {primary: string, secondary: string}}[], regni:{ start: string, end: string, squadra: string}[]) => {
  // Trova la prima e l'ultima data
  const firstDate = new Date(regni[0].start);
  const lastDate = new Date(regni[regni.length - 1].end);

  const segments = [];
  let currentEnd = new Date(lastDate);
  let currentStart = new Date(currentEnd);

  // Suddividi per segmenti di 10 anni
  while (currentEnd > firstDate) {
    currentStart.setFullYear(currentEnd.getFullYear() - 10);
    if (currentStart < firstDate) {
      currentStart = new Date(firstDate); // Assicura di non andare oltre la prima data
    }

    const regniFiltered = regni
      .filter(
        (regno) =>
          new Date(regno.start) < currentEnd && new Date(regno.end) >= currentStart
      )
      .map((regno) => ({
        squadra: regno.squadra,
        start: maxDate(currentStart, new Date(regno.start)).toISOString(), // Assicura che la data di inizio sia almeno quella del segmento
        startsbefore: new Date(regno.start) < currentStart,
        end: minDate(currentEnd, new Date(regno.end)).toISOString(), // Assicura che la data di fine sia al massimo quella del segmento
        endsafter: new Date(regno.end) > currentEnd,
        colors: squadre.find(squadra => squadra.squadra == regno.squadra)?.colors || {primary: '#000000', secondary: '#ffffff'},
        realduration: Math.ceil(
          (new Date(regno.end).getTime() - new Date(regno.start).getTime()) /
            (1000 * 60 * 60 * 24)
        ),
        duration: Math.ceil(
          (minDate(currentEnd, new Date(regno.end)).getTime() - maxDate(currentStart, new Date(regno.start)).getTime()) /
            (1000 * 60 * 60 * 24)
        ),
      }));

    segments.push({
      start: new Date(currentStart),
      end: new Date(currentEnd),
      regni: regniFiltered,
    });

    currentEnd = new Date(currentStart);
  }

  return segments; // Ordina i segmenti dal più vecchio al più recente
};

function calculateDateDifference(startDate: Date, endDate: Date) {
  const start = new Date(startDate);
  const end = new Date(endDate);

  let years = end.getFullYear() - start.getFullYear();
  let months = end.getMonth() - start.getMonth();
  let days = end.getDate() - start.getDate();
  let hours = end.getHours() - start.getHours();

  if (hours < 0) {
    hours += 24;
    days--;
  }

  if (days < 0) {
    const previousMonth = new Date(end.getFullYear(), end.getMonth(), 0);
    days += previousMonth.getDate();
    months--;
  }

  if (months < 0) {
    months += 12;
    years--;
  }

  return { years, months, days, hours };
}
  

const Timeline = ({squadre, regni, startDate, league = "serie_a"}: {squadre: {squadra: string, colors: {primary: string, secondary: string}}[], regni:{ start: string, end: string, squadra: string}[], startDate: string, league: string}) => {

    if (!squadre || !regni || !startDate) {
      return <div>Errore: dati non disponibili</div>;
    }
  
    const timeLineData = generateTimelineByDecade(squadre, regni);

    const attualeCampione = regni[regni.length - 1].squadra;

    const duration = (reign : {start: string, end: string, squadra: string}) => Math.ceil((new Date(reign.end).getTime() - new Date(reign.start).getTime()) / (1000 * 60 * 60 * 24));

    const longestReign = regni.reduce((prev, curr) => (duration(prev) > duration(curr) ? prev : curr));
    const shortestReign = regni.reduce((prev, curr) => (duration(prev) < duration(curr) ? prev : curr));
    const longChamp = squadre.find(squadra => squadra.squadra == longestReign.squadra);
    const shortChamp = squadre.find(squadra => squadra.squadra == shortestReign.squadra);
    const actualChamp = squadre.find(squadra => squadra.squadra == attualeCampione);
    
    const totalSpan = calculateDateDifference(new Date(startDate), new Date());
  
    return(
      <>
        <title>Titles Timeline - {normalizeLeagueName(league)} - UFNC</title>
        <h3 className="h3 w-full lg:w-1/2">
          <Link href={`/${league}`} className="opacity-60 hover:opacity-100">{normalizeLeagueName(league)}</Link>
          {' / '}Titles Timeline
        </h3>

        <section className="section mt-[var(--margin-big)]">
          <span className="section-label">Overview</span>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-[var(--margin-lg)]">
            <StatContainer statName="Reigns" statValue={regni.length} positionPrefix="Total teams: " position={squadre.length} className="w-full" />
            <StatContainer statName="Total length" statValue={`${totalSpan.years} Years`} position={`${totalSpan.months} Months, ${totalSpan.days} Days`} className="w-full" />
            <StatContainer statName="Average length" statValue={`${Math.floor(((new Date().getTime() - new Date(startDate).getTime()) / (1000 * 60 * 60 * 24))/regni.length)} Days`} position="About 10 matches" className="w-full" />
          </div>
        </section>

        <section className="section">
          <span className="section-label">Records</span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-[var(--margin-lg)]">
            <StatContainer statName="Longest Reign" statValue={<><TeamLink league={league} teamName={longChamp?.squadra || ''} />: {duration(longestReign)} Days</>} position={`${(new Date(longestReign.start)).toLocaleDateString()} – ${(new Date(longestReign.end)).toLocaleDateString()}`} className="w-full" />
            <StatContainer statName="Shortest Reign" statValue={<><TeamLink league={league} teamName={shortChamp?.squadra || ''} />: {duration(shortestReign)} Days</>} position={`${(new Date(shortestReign.start)).toLocaleDateString()} – ${(new Date(shortestReign.end)).toLocaleDateString()}`} className="w-full" />
          </div>
        </section>

        <section className="section">
          <span className="section-label">Reigning Champion</span>
          <div className="flex flex-col items-center gap-[var(--margin-md)]">
            <p className="h3"><TeamLink league={league} teamName={actualChamp?.squadra || ''} /></p>
            <Jersey colors={actualChamp?.colors || {primary: '#000000', secondary: '#ffffff'}} icon={null} ariaLabel={actualChamp?.squadra} />
          </div>
        </section>

        <section className="section">
          <span className="section-label">History by Decade</span>
          <TimelineByDecades segments={timeLineData} league={league} />
        </section>
      </>
    );
  }
  
  export default Timeline;