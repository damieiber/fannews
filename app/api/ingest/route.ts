import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabaseService'; // Using path alias
import { getActiveSources, handleSourceSuccess, handleSourceFailure, saveThemedArticle, findSimilarTheme, addArticlesToTheme } from '@/lib/supabaseService';
import { getLinksFromSource, getContentFromUrl } from '@/lib/scrapingService';
import { clusterArticlesByTheme, summarizeThemedArticles, ArticleData, generateEmbedding } from '@/lib/aiService';
import { Source } from '@/lib/types';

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
    throw new Error('Failed to fetch active sources.');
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
    throw new Error('Failed to fetch teams.');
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

  // 3. Process each team's sources
  for (const teamId in sourcesByTeam) {
    try {
      const { teamKey, sources: teamSources } = sourcesByTeam[teamId];
      console.log(`

🔥🔥🔥 Processing TEAM: ${teamKey} (ID: ${teamId}) 🔥🔥🔥`);
      const allValidArticlesForTeam: ArticleData[] = [];

      // 4a. Scrape, AI-filter links, then get content
      for (const source of teamSources) {
        try {
          console.log(`
--- Processing source: ${source.name} ---`);
          // Step 1: Get relevant links directly using AI
          const relevantLinks = await getLinksFromSource(source, teamKey, 40); // The limit is now handled inside
          console.log(`  AI identified ${relevantLinks.length} relevant links from source.`);

          // Step 2: Scrape content from the relevant links
          let validArticlesCount = 0;
          for (const link of relevantLinks) {
            if (validArticlesCount >= 40) break; // Limit is also applied inside getLinksFromSource, but this is a safeguard.
            try {
              const { content, imageUrl } = await getContentFromUrl(link.url);
              if (content && content.length > 500) {
                allValidArticlesForTeam.push({
                  url: link.url,
                  title: link.title, // Use title from the AI-extracted link
                  content,
                  sourceName: source.name,
                  teamId,
                  imageUrl,
                });
                validArticlesCount++;
              }
            } catch {
              console.warn(`    ⚠️ Error fetching content for ${link.url}, skipping.`);
            }
          }
          await handleSourceSuccess(source.id);
          console.log(`  Successfully processed source ${source.name}.`);
        } catch (sourceError) {
          console.error(`
  🚨 Error processing source ${source.name}.`, sourceError);
          await handleSourceFailure(source);
        }
      }

      if (allValidArticlesForTeam.length === 0) {
        console.log(`No valid articles found for team ${teamKey}. Moving to next team.`);
        continue;
      }

      // 4b. Cluster articles
      const articlesForClustering = allValidArticlesForTeam.slice(0, 80); // Increased limit

      const themedGroups = await clusterArticlesByTheme(articlesForClustering);
      if (themedGroups.length === 0) continue;

      // 3d. Process themes (deduplicate, summarize, and save)
      console.log(`\n  4️⃣ Processing ${themedGroups.length} themes (deduplicating, summarizing, saving)...`);
      for (const group of themedGroups) {
        try {
          // Generate an embedding for the current theme title
          const embedding = await generateEmbedding(group.theme);

          // Find if a similar theme already exists, with a slightly lower threshold
          const similarTheme = await findSimilarTheme(embedding, teamId, 0.85);

          const newArticles = group.articles.map(a => ({ url: a.url, source_name: a.sourceName, title: a.title }));

          if (similarTheme) {
            // If a similar theme is found, just add the new articles to it
            console.log(`  Found similar theme "${similarTheme.title}" (Similarity: ${similarTheme.similarity.toFixed(2)}). Adding articles.`);
            await addArticlesToTheme(similarTheme.id, newArticles);
          } else {
            // If no similar theme is found, create a new one
            console.log(`  No similar theme found for "${group.theme}". Creating new theme.`);
            const { fullSummary, shortSummary } = await summarizeThemedArticles(group.theme, group.articles);
            await saveThemedArticle(
              group.theme,
              fullSummary,
              shortSummary,
              teamId,
              newArticles,
              embedding, // Pass the embedding to be saved
              group.imageUrl
            );
          }
        } catch (groupError) {
          console.error(`
  🚨 Error processing theme group "${group.theme}".`, groupError);
        }
      }
    } catch (teamError) {
      console.error(`
🚨🚨🚨 Unrecoverable error for team ${teamId}.`, teamError);
    }
  }
  console.log(`

🏁 Ingestion process finished.`);
}

// The API route handler
export async function POST(request: Request) {
  // 1. Security Check
  const authHeader = request.headers.get('authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return new Response('Unauthorized', { status: 401 });
  }

  // 2. Run the ingestion process
  try {
    // IMPORTANT: Do NOT await this if it's a long process. 
    // Fire-and-forget to avoid timeout.
    runIngestionProcess();

    // Immediately respond to the client
    return NextResponse.json({ message: 'Ingestion process started successfully.' });

  } catch (error) {
    console.error('Failed to start ingestion process:', error);
    return NextResponse.json({ error: 'Failed to start ingestion process.' }, { status: 500 });
  }
}
