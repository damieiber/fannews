import { supabase, saveThemedArticle } from '../lib/supabaseService';
import { getLinksFromSource, getContentFromUrl } from '../lib/scrapingService';
import { clusterArticlesByTheme, summarizeThemedArticles, filterRelevantArticles, ArticleData, generateEmbedding } from '../lib/aiService';
import { Source } from '../lib/types';

const MAX_LINKS_PER_SOURCE = 100;
const VALID_ARTICLES_PER_SOURCE = 30;

interface FetchedSource {
    url: string;
    name: string;
    team_id: string;
    teams: {
        key: string;
    } | {
        key: string;
    }[];
    keywords: string[] | null;
    selectors: string | null;
}

interface TeamData {
    teamKey: string;
    sources: FetchedSource[];
}

process.on('unhandledRejection', (reason, promise) => {
    console.error('🚨 Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (error) => {
    console.error('🚨 Uncaught Exception:', error);
});

async function main() {
    const { data: fetchedSources, error: sourcesError } = await supabase.from('sources').select('url, name, team_id, teams(key), keywords, selectors');

    if (sourcesError) {
        console.error('Error fetching sources:', sourcesError);
        return;
    }

    if (!fetchedSources || fetchedSources.length === 0) {

        return;
    }

    const sources: FetchedSource[] = fetchedSources as any;
    const sourcesByTeam: { [teamId: string]: TeamData } = {};
    sources.forEach(source => {
        const teamId = source.team_id;
        let teamKey: string | undefined;

        if (Array.isArray(source.teams)) {
            teamKey = source.teams[0]?.key;
        } else if (source.teams && typeof source.teams === 'object' && 'key' in source.teams) {
            teamKey = (source.teams as { key: string }).key;
        }

        if (!teamId || !teamKey) return;

        if (!sourcesByTeam[teamId]) {
            sourcesByTeam[teamId] = { teamKey: teamKey, sources: [] };
        }
        sourcesByTeam[teamId].sources.push(source);
    });

    for (const teamId in sourcesByTeam) {
        try {
            const teamData = sourcesByTeam[teamId];
            const teamSources = teamData.sources;
            let allPotentialArticlesForTeam: ArticleData[] = [];

            for (const source of teamSources) {
                try {
                    const potentialLinks = await getLinksFromSource(source as unknown as Source, teamData.teamKey, MAX_LINKS_PER_SOURCE);

                    let validArticlesCount = 0;
                    for (const link of potentialLinks) {
                        if (validArticlesCount >= VALID_ARTICLES_PER_SOURCE) {
                            break;
                        }
                        try {
                            const { title, content, imageUrl } = await getContentFromUrl(link.url);
                            allPotentialArticlesForTeam.push({ url: link.url, title, content, sourceName: source.name, teamId, imageUrl });
                            validArticlesCount++;
                        } catch (articleError: any) {
                            console.warn(`    ⚠️ Error fetching content for ${link.url}, skipping.`, articleError.message);
                        }
                    }
                } catch (sourceError) {
                    console.error(`
  🚨 Error processing source ${source.name} (${source.url}). Skipping.`, sourceError);
                }
            }
            const allValidArticlesForTeam = await filterRelevantArticles(allPotentialArticlesForTeam, teamData.teamKey, teamSources.flatMap(s => s.keywords || []));

            if (allValidArticlesForTeam.length === 0) {

                continue;
            }

            const articlesForClustering = allValidArticlesForTeam.slice(0, 60);
            if (allValidArticlesForTeam.length > 60) {
                console.warn(`  ⚠️ Too many articles (${allValidArticlesForTeam.length}). Clustering only the first 60.`);
            }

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

main().catch(err => {
    console.error(`
An unexpected fatal error occurred during the process:`, err);
    process.exit(1);
});
