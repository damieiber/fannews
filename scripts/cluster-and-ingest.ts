import { supabase, saveThemedArticle } from '../lib/supabaseService.js';
import { getLinksFromSource, getContentFromUrl } from '../lib/scrapingService.js';
import { clusterArticlesByTheme, summarizeThemedArticles, filterRelevantArticles, ArticleData, generateEmbedding } from '../lib/aiService.js';
import { Source } from '../lib/types.js';

const MAX_LINKS_PER_SOURCE = 100;
const VALID_ARTICLES_PER_SOURCE = 30;
const MIN_CONTENT_LENGTH = 500;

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

// Global unhandled promise rejection handler
process.on('unhandledRejection', (reason, promise) => {
    console.error('🚨 Unhandled Rejection at:', promise, 'reason:', reason);
    // process.exit(1); // Optionally exit if this is a fatal unhandled rejection
});

// Global uncaught exception handler
process.on('uncaughtException', (error) => {
    console.error('🚨 Uncaught Exception:', error);
    // process.exit(1); // Optionally exit if this is a fatal uncaught exception
});

async function main() {
    console.log('🚀 Starting the TEAM-CENTRIC ingestion and clustering process...');

    // 1. Fetch all sources from the database
    console.log('1️⃣ Fetching news sources...');
    const { data: fetchedSources, error: sourcesError } = await supabase.from('sources').select('url, name, team_id, teams(key), keywords, selectors');

    if (sourcesError) {
        console.error('Error fetching sources:', sourcesError);
        return;
    }

    if (!fetchedSources || fetchedSources.length === 0) {
        console.log('No sources found. Exiting.');
        return;
    }
    console.log('Raw sources data fetched from Supabase:', JSON.stringify(fetchedSources, null, 2)); // Debug log

    // Cast fetchedSources to the new interface
    const sources: FetchedSource[] = fetchedSources as any;

    // 2. Group sources by team_id
    const sourcesByTeam: { [teamId: string]: TeamData } = {};
    sources.forEach(source => {
        const teamId = source.team_id;
        let teamKey: string | undefined;

        // Handle both array and object possibilities for source.teams
        if (Array.isArray(source.teams)) {
            teamKey = source.teams[0]?.key; // If it's an array, get key from first element
        } else if (source.teams && typeof source.teams === 'object' && 'key' in source.teams) {
            teamKey = (source.teams as { key: string }).key; // If it's an object, get key directly
        }

        if (!teamId || !teamKey) return; // Skip sources without a team or teamKey

        if (!sourcesByTeam[teamId]) {
            sourcesByTeam[teamId] = { teamKey: teamKey, sources: [] };
        }
        sourcesByTeam[teamId].sources.push(source);
    });

    console.log(`Found sources for ${Object.keys(sourcesByTeam).length} team(s).`);

    // 3. Process each team's sources separately
    for (const teamId in sourcesByTeam) {
        try { // <-- Start of team-level try/catch
            const teamData = sourcesByTeam[teamId]; // Get teamData here
            console.log(`

🔥🔥🔥 Processing TEAM: ${teamData.teamKey} (ID: ${teamId}) 🔥🔥🔥`);
            const teamSources = teamData.sources;
            let allPotentialArticlesForTeam: ArticleData[] = [];

            // 3a. Scrape and validate articles for this team
            console.log(`
2️⃣ Scraping and validating articles for this team...`);
            for (const source of teamSources) {
                try { // <-- Start of source-level try/catch
                    console.log(`
--- Processing source: ${source.name} ---`);
                    const potentialLinks = await getLinksFromSource(source as unknown as Source, teamData.teamKey, MAX_LINKS_PER_SOURCE);
                    console.log(`  Found ${potentialLinks.length} potential links.`);

                    let validArticlesCount = 0;
                    console.log(`  Validating links by fetching content sequentially (slower but more stable)...`);
                    for (const link of potentialLinks) {
                        if (validArticlesCount >= VALID_ARTICLES_PER_SOURCE) {
                            console.log(`  Reached limit of ${VALID_ARTICLES_PER_SOURCE} valid articles for this source.`);
                            break;
                        }
                        try {
                            const { title, content } = await getContentFromUrl(link.url);
                            if (content && content.length > MIN_CONTENT_LENGTH) {
                                console.log(`    ✅ Valid content found for: ${link.url}`);
                                allPotentialArticlesForTeam.push({ url: link.url, title, content, sourceName: source.name, teamId });
                                validArticlesCount++;
                            }
                        } catch (articleError: any) {
                            console.warn(`    ⚠️ Error fetching content for ${link.url}, skipping.`, articleError.message);
                        }
                    }
                } catch (sourceError) {
                    console.error(`
  🚨 Error processing source ${source.name} (${source.url}). Skipping.`, sourceError);
                }
            }

            console.log(`
  Collected a total of ${allPotentialArticlesForTeam.length} potential articles for team ${teamId}.`);

            // 3b. Filter relevant articles in a single batch
            console.log(`
  3️⃣ Filtering relevant articles using AI...`);
            const allValidArticlesForTeam = await filterRelevantArticles(allPotentialArticlesForTeam, teamData.teamKey, teamSources.flatMap(s => s.keywords || []));
            console.log(`  Found ${allValidArticlesForTeam.length} relevant articles after AI filtering.`);

            if (allValidArticlesForTeam.length === 0) {
                console.log('No valid articles found for this team. Skipping to next team.');
                continue;
            }

            // Limit articles to prevent overly large clustering requests
            const articlesForClustering = allValidArticlesForTeam.slice(0, 60);
            if (allValidArticlesForTeam.length > 60) {
                console.warn(`  ⚠️ Too many articles (${allValidArticlesForTeam.length}). Clustering only the first 60.`);
            }

            // 3c. Cluster articles for this team
            console.log(`
  4️⃣ Clustering articles for team ${teamId}...`);
            const themedGroups = await clusterArticlesByTheme(articlesForClustering);

            if (themedGroups.length === 0) {
                console.log('AI could not identify any themes for this team. Skipping to next team.');
                continue;
            }
            console.log(`AI identified ${themedGroups.length} unique themes for this team.`);

            // 3d. Summarize and save themes for this team
            console.log(`
  5️⃣ Generating summaries and saving themes for team ${teamId}...`);
            for (const group of themedGroups) {
                try { // <-- Start of group-level try/catch
                    console.log(`
  --- Processing theme: "${group.theme}" ---`);
                    const { fullSummary, shortSummary } = await summarizeThemedArticles(group.theme, group.articles);
                    const embedding = await generateEmbedding(`${group.theme} - ${shortSummary}`);

                    // 5. Save the themed article and its original links to the database
                    await saveThemedArticle(
                        group.theme,
                        fullSummary,
                        shortSummary,
                        teamId,
                        group.articles.map((a: ArticleData) => ({ url: a.url, source_name: a.sourceName, title: a.title })),
                        embedding,
                        group.imageUrl
                    );
                    console.log(`  ✅ Successfully saved theme "${group.theme}" to the database for team ${teamId}.`);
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

main().catch(err => {
    console.error(`
An unexpected fatal error occurred during the process:`, err);
    process.exit(1);
});
