import { NextResponse } from 'next/server';
import { supabase, saveThemedArticle, getActiveSources, handleSourceSuccess, handleSourceFailure } from '@/lib/supabaseService';
import { getLinksFromSource, getContentFromUrl } from '@/lib/scrapingService';
import { clusterArticlesByTheme, summarizeThemedArticles, filterRelevantArticles, ArticleData, generateEmbedding } from '@/lib/aiService';
import { Source } from '@/lib/types';

const MAX_LINKS_PER_SOURCE = 100;
const VALID_ARTICLES_PER_SOURCE = 30;

// The main ingestion logic, adapted from the script
async function runIngestionProcess() {
    console.log('🚀 Starting the TEAM-CENTRIC ingestion and clustering process via API...');

    // 1. Fetch all active sources
    console.log('1️⃣ Fetching active news sources...');
    let sources: Source[];
    try {
        sources = await getActiveSources();
    } catch (error) {
        console.error('Error fetching active sources:', error);
        // In a serverless function, we might not want to throw, but log and exit.
        return;
    }

    if (!sources || sources.length === 0) {
        console.log('No active sources found. Exiting.');
        return;
    }
    console.log(`Found ${sources.length} active sources.`);

    // 2. Fetch all teams to create a lookup map
    const { data: teams, error: teamsError } = await supabase.from('teams').select('id, key');
    if (teamsError) {
        console.error('Error fetching teams:', teamsError);
        return;
    }
    const teamMap = new Map(teams.map(team => [team.id, team.key]));

    // 3. Group sources by team_id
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
    console.log(`Found sources for ${Object.keys(sourcesByTeam).length} team(s).`);

    // 4. Process each team's sources
    for (const teamId in sourcesByTeam) {
        try {
            const { teamKey, sources: teamSources } = sourcesByTeam[teamId];
            console.log(`

🔥🔥🔥 Processing TEAM: ${teamKey} (ID: ${teamId}) 🔥🔥🔥`);
            const allPotentialArticlesForTeam: ArticleData[] = [];

            // 4a. Scrape and validate articles for this team
            console.log(`
2️⃣ Scraping and validating articles for this team...`);
            for (const source of teamSources) {
                try {
                    console.log(`
--- Processing source: ${source.name} ---`);
                    const potentialLinks = await getLinksFromSource(source, teamKey, MAX_LINKS_PER_SOURCE);
                    console.log(`  Found ${potentialLinks.length} potential links.`);

                    let validArticlesCount = 0;
                    console.log(`  Validating links by fetching content sequentially...`);
                    for (const link of potentialLinks) {
                        if (validArticlesCount >= VALID_ARTICLES_PER_SOURCE) {
                            console.log(`  Reached limit of ${VALID_ARTICLES_PER_SOURCE} valid articles for this source.`);
                            break;
                        }
                        try {
                            const { title, content, imageUrl } = await getContentFromUrl(link.url);
                            console.log(`    ✅ Valid article found for: ${link.url}`);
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

            console.log(`
  Collected a total of ${allPotentialArticlesForTeam.length} potential articles for team ${teamKey}.`);

            // 4b. Filter relevant articles
            console.log(`
  3️⃣ Filtering relevant articles using AI...`);
            const allValidArticlesForTeam = await filterRelevantArticles(allPotentialArticlesForTeam, teamKey, teamSources.flatMap(s => s.keywords || []));
            console.log(`  Found ${allValidArticlesForTeam.length} relevant articles after AI filtering.`);

            if (allValidArticlesForTeam.length === 0) {
                console.log('No valid articles found for this team. Skipping to next team.');
                continue;
            }

            // 4c. Cluster articles
            const articlesForClustering = allValidArticlesForTeam.slice(0, 60);
            console.log(`
  4️⃣ Clustering articles for team ${teamKey}...`);
            const themedGroups = await clusterArticlesByTheme(articlesForClustering);

            if (themedGroups.length === 0) {
                console.log('AI could not identify any themes for this team. Skipping to next team.');
                continue;
            }
            console.log(`AI identified ${themedGroups.length} unique themes for this team.`);

            // 4d. Summarize and save themes
            console.log(`
  5️⃣ Generating summaries and saving themes for team ${teamKey}...`);
            for (const group of themedGroups) {
                try {
                    console.log(`
  --- Processing theme: "${group.theme}" ---`);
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

                    console.log(`  ✅ Successfully processed theme "${group.theme}" for team ${teamKey}.`);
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

    console.log(`

🏁 Process complete.`);
}

// The API route handler
export async function POST(request: Request) {
    // 1. Security Check
    const authHeader = request.headers.get('authorization');
    if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
        return new Response('Unauthorized', { status: 401 });
    }

    // 2. Run the ingestion process (fire-and-forget)
    runIngestionProcess().catch(error => {
        console.error('Unhandled error in runIngestionProcess:', error);
    });

    // 3. Immediately respond to the client
    return NextResponse.json({ message: 'Ingestion process started successfully.' });
}
