import { NextResponse } from 'next/server';
import { supabase, saveThemedArticle, getActiveSources, handleSourceSuccess, handleSourceFailure } from '@/lib/supabaseService';
import { getLinksFromSource, getContentFromUrl } from '@/lib/scrapingService';
import { clusterArticlesByTheme, summarizeThemedArticles, filterRelevantArticles, ArticleData, generateEmbedding } from '@/lib/aiService';
import { Source } from '@/lib/types';

const MAX_LINKS_PER_SOURCE = 100;
const VALID_ARTICLES_PER_SOURCE = 30;

async function runIngestionProcess() {
    let sources: Source[];
    try {
        sources = await getActiveSources();
    } catch (error) {
        console.error('Error fetching active sources:', error);
        return;
    }

    if (!sources || sources.length === 0) {
        return;
    }

    const { data: teams, error: teamsError } = await supabase.from('teams').select('id, key');
    if (teamsError) {
        console.error('Error fetching teams:', teamsError);
        return;
    }
    const teamMap = new Map(teams.map(team => [team.id, team.key]));

    const sourcesByTeam: Record<string, { teamKey: string; sources: Source[] }> = {};
    sources.forEach(source => {
        const teamId = source.team_id;
        const teamKey = teamMap.get(teamId);

        if (!teamId || !teamKey) {
            console.warn(`Source "${source.name}" is missing a valid team. Skipping.`);
            return;
        }

        if (!sourcesByTeam[teamId]) {
            sourcesByTeam[teamId] = { teamKey, sources: [] };
        }
        sourcesByTeam[teamId].sources.push(source);
    });
    for (const teamId in sourcesByTeam) {
        try {
            const { teamKey, sources: teamSources } = sourcesByTeam[teamId]
            const allPotentialArticlesForTeam: ArticleData[] = [];

            for (const source of teamSources) {
                try {
                    const potentialLinks = await getLinksFromSource(source, teamKey, MAX_LINKS_PER_SOURCE);

                    let validArticlesCount = 0;
                    for (const link of potentialLinks) {
                        if (validArticlesCount >= VALID_ARTICLES_PER_SOURCE) {
                            break;
                        }
                        try {
                            const { title, content, imageUrl } = await getContentFromUrl(link.url);
                            allPotentialArticlesForTeam.push({ url: link.url, title, content, sourceName: source.name, teamId, imageUrl });
                            validArticlesCount++;
                        } catch (articleError: unknown) {
                            const errorMessage = articleError instanceof Error ? articleError.message : String(articleError);
                            console.warn(`    ⚠️ Error fetching content for ${link.url}, skipping.`, errorMessage);
                        }
                    }
                    await handleSourceSuccess(source.id);
                } catch (sourceError) {
                    console.error(`
  🚨 Error processing source ${source.name} (${source.url}). Skipping.`, sourceError);
                    await handleSourceFailure(source);
                }
            }
            const allValidArticlesForTeam = await filterRelevantArticles(allPotentialArticlesForTeam, teamKey, teamSources.flatMap(s => s.keywords || []));

            if (allValidArticlesForTeam.length === 0) {
                continue;
            }


            const articlesForClustering = allValidArticlesForTeam.slice(0, 60);
            const themedGroups = await clusterArticlesByTheme(articlesForClustering);

            if (themedGroups.length === 0) {
                continue;
            }

            for (const group of themedGroups) {
                try {
                    const { fullSummary, shortSummary } = await summarizeThemedArticles(group.theme, group.articles);
                    const embedding = await generateEmbedding(`${group.theme} - ${shortSummary}`);

                    const articlesToSave = group.articles.map((a: ArticleData) => ({ url: a.url, source_name: a.sourceName, title: a.title }));

                    await saveThemedArticle(
                        group.theme,
                        fullSummary,
                        shortSummary,
                        teamId,
                        articlesToSave,
                        embedding,
                        group.imageUrl
                    );

                } catch (groupError) {
                    console.error(`
  🚨 Error processing theme group "${group.theme}". Skipping.`, groupError);
                }
            }
        } catch (teamError) {
            console.error(`

🚨🚨🚨 An unrecoverable error occurred while processing team ${teamId}. Skipping to next team. 🚨🚨🚨`, teamError);
        }
    }
}

export async function POST(request: Request) {
    const authHeader = request.headers.get('authorization');
    if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
        return new Response('Unauthorized', { status: 401 });
    }

    runIngestionProcess().catch(error => {
        console.error('Unhandled error in runIngestionProcess:', error);
    });

    return NextResponse.json({ message: 'Ingestion process started successfully.' });
}
