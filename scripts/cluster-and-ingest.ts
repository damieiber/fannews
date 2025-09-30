import { supabase, saveThemedArticle } from '../lib/supabaseService';
import { getLinksFromSource, getContentFromUrl } from '../lib/scrapingService';
import { clusterArticlesByTheme, summarizeThemedArticles, ArticleData } from '../lib/aiService';

async function main() {
  console.log('🚀 Starting the full ingestion and clustering process...');

  // 1. Fetch all sources from the database
  console.log('1️⃣ Fetching news sources from the database...');
  const { data: sources, error: sourcesError } = await supabase.from('sources').select('url, name, team_id');
  if (sourcesError) {
    console.error('Error fetching sources:', sourcesError);
    return;
  }
  if (!sources || sources.length === 0) {
    console.log('No sources found. Exiting.');
    return;
  }
  console.log(`Found ${sources.length} source(s).`);

  // 2. Scrape top 10 article links from each source
  console.log('\n2️⃣ Scraping article links from each source...');
  const allArticleUrls = new Set<string>();
  const sourceUrlMap = new Map<string, { sourceName: string; teamId: string }>();

  for (const source of sources) {
    const links = await getLinksFromSource(source.url, 10);
    links.forEach(link => {
        allArticleUrls.add(link);
        sourceUrlMap.set(link, { sourceName: source.name, teamId: source.team_id });
    });
  }
  console.log(`Found a total of ${allArticleUrls.size} unique article URLs across all sources.`);

  // 3. Fetch content for each unique article
  console.log('\n3️⃣ Fetching content for each article...');
  const articleContentPromises = Array.from(allArticleUrls).map(async (url): Promise<ArticleData | null> => {
    try {
      const { title, content } = await getContentFromUrl(url as string);
      const { sourceName, teamId } = sourceUrlMap.get(url as string)!;
      return { url: url as string, title, content, sourceName, teamId };
    } catch (error) {
      console.error(`Failed to fetch content from ${url}:`, (error as Error).message);
      return null;
    }
  });

  const allArticles = (await Promise.all(articleContentPromises)).filter((a): a is ArticleData => a !== null && !!a.content);
  console.log(`Successfully fetched content for ${allArticles.length} articles.`);

  // 4. Cluster articles by theme using AI
  console.log('\n4️⃣ Clustering articles by theme using AI...');
  // For now, we assume all sources are for the same team if we process them all at once.
  // A more advanced version could group sources by team_id first.
  const themedGroups = await clusterArticlesByTheme(allArticles);
  if (themedGroups.length === 0) {
    console.log('AI could not identify any themes, or an error occurred. Exiting.');
    return;
  }
  console.log(`AI identified ${themedGroups.length} unique themes.`);

  // 5. Summarize and save each theme
  console.log('\n5️⃣ Generating summaries and saving themed articles to the database...');
  for (const group of themedGroups) {
    console.log(`\n--- Processing theme: "${group.theme}" ---`);
    console.log(`  Articles in this theme: ${group.articles.map(a => a.url).join(', ')}`);

    // Generate summary
    const summary = await summarizeThemedArticles(group.theme, group.articles);
    console.log('  AI summary generated.');

    // Save to database
    // We'll use the team_id from the first article in the group.
    // This assumes all articles in a theme will belong to the same team.
    const teamId = group.articles[0]?.teamId;
    if (!teamId) {
        console.error(`Could not determine team_id for theme "${group.theme}". Skipping.`);
        continue;
    }

    const originalLinks = group.articles.map(a => ({
        url: a.url,
        source_name: a.sourceName,
        title: a.title
    }));

    await saveThemedArticle(group.theme, summary, teamId, originalLinks);
    console.log(`  ✅ Successfully saved theme "${group.theme}" to the database.`);
  }

  console.log('\n🏁 Process complete.');
}

main().catch(err => {
  console.error('\nAn unexpected error occurred during the process:', err);
  process.exit(1);
});
