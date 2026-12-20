import { MetadataRoute } from 'next';
import { withDb } from '@/adapters/db/client';
import { MatchRepository } from '@/adapters/db/MatchRepository';
import { TeamRepository } from '@/adapters/db/TeamRepository';
import { BlogRepository } from '@/adapters/db/BlogRepository';

const leagues = ['serie_a', 'premier_league'];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const baseUrl = (process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000').replace(/\/$/, '') + '/';

    const staticPages = ['', 'about', 'blog'];

    let matchRows: { numero: number; league: string }[] = [];
    let teamRows: { squadra: string; league: string }[] = [];
    let blogRows: { id: number }[] = [];

    try {
        await withDb(async (client) => {
            const matchRepo = new MatchRepository(client);
            const teamRepo = new TeamRepository(client);
            const blogRepo = new BlogRepository(client);

            for (const league of leagues) {
                const [matches, teams] = await Promise.all([
                    matchRepo.findForSitemap(league),
                    teamRepo.findForSitemap(league),
                ]);
                matchRows = [...matchRows, ...matches];
                teamRows = [...teamRows, ...teams];
            }
            blogRows = await blogRepo.findIdsForSitemap();
        });
    } catch (error) {
        console.error('sitemap: DB query failed', error);
    }

    const dynamicPages = [
        ...leagues.flatMap(league => [
            `${league}`,
            `${league}/timeline`,
            `${league}/ranks`,
        ]),
        ...matchRows.map(m => `${m.league}/match/${m.numero}`),
        ...teamRows.map(t => `${t.league}/team/${t.squadra}`),
        ...blogRows.map(b => `blog/${b.id}`),
    ];

    return [...staticPages, ...dynamicPages].map(page => ({
        url: `${baseUrl}${page}`,
        lastModified: new Date().toISOString(),
        changeFrequency: 'weekly',
        priority: 0.8,
    }));
}
