import { createClient } from '@supabase/supabase-js';
import { v4 as uuidv4 } from 'uuid';
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
if (!supabaseUrl || !supabaseAnonKey) {
    console.error('Supabase URL or Anon Key is not set.');
}
export const supabase = createClient(supabaseUrl, supabaseAnonKey); // Non-null assertion as we check above
export async function getOrCreateTeamId(teamKey) {
    // First, try to get the team_id
    const { data: team, error: selectError } = await supabase
        .from('teams')
        .select('id')
        .eq('key', teamKey)
        .single();
    if (team) {
        return team.id;
    }
    if (selectError && selectError.code !== 'PGRST116') { // PGRST116 means no rows found
        console.error('Error fetching team:', selectError);
        throw selectError;
    }
    // If team not found, create it.
    const { data: newTeam, error: insertError } = await supabase
        .from('teams')
        .insert({ id: uuidv4(), key: teamKey })
        .select('id')
        .single();
    if (insertError) {
        console.error('Error inserting new team:', insertError);
        throw insertError;
    }
    return newTeam.id;
}
export async function saveThemedArticle(title, summary, // full summary
shortSummary, teamId, originalArticles) {
    console.log(`Saving themed article to database: "${title}"`);
    // Step 1: Insert the main themed article
    const { data: themedArticle, error: themedArticleError } = await supabase
        .from('themed_articles')
        .insert({
        title,
        summary, // full summary
        short_summary: shortSummary,
        team_id: teamId,
        published_at: new Date().toISOString(),
    })
        .select('id')
        .single();
    if (themedArticleError) {
        console.error('Error saving themed article:', themedArticleError);
        throw themedArticleError;
    }
    const themedArticleId = themedArticle.id;
    console.log(`Themed article saved with ID: ${themedArticleId}`);
    // Step 2: Prepare the links to the original articles
    const linksToInsert = originalArticles.map(article => ({
        themed_article_id: themedArticleId,
        url: article.url,
        source_name: article.source_name,
        title: article.title,
    }));
    // Step 3: Insert all the original article links
    const { error: linksError } = await supabase
        .from('original_article_links')
        .insert(linksToInsert);
    if (linksError) {
        // If this fails, we have an orphaned themed_article.
        // For a more robust system, this should be a transaction or an RPC call.
        console.error('Error saving original article links:', linksError);
        // We might want to delete the orphaned themed_article here as a cleanup step.
        // await supabase.from('themed_articles').delete().eq('id', themedArticleId);
        throw linksError;
    }
    console.log(`Successfully saved ${linksToInsert.length} original article links for "${title}".`);
}
export async function getThemedArticleWithOriginals(id) {
    console.log(`Fetching themed article with ID: ${id}`);
    const { data: themedArticle, error: themedArticleError } = await supabase
        .from('themed_articles')
        .select('*')
        .eq('id', id)
        .single();
    if (themedArticleError) {
        console.error('Error fetching themed article:', themedArticleError);
        if (themedArticleError.code === 'PGRST116')
            return null; // Not found
        throw themedArticleError;
    }
    if (!themedArticle) {
        console.log(`No themed article found for ID: ${id}`);
        return null;
    }
    console.log(`Found themed article: "${themedArticle.title}". Now fetching original links.`);
    const { data: originalLinks, error: linksError } = await supabase
        .from('original_article_links')
        .select('*')
        .eq('themed_article_id', themedArticle.id);
    if (linksError) {
        console.error('Error fetching original article links:', linksError);
        // We still have the main article, so we could potentially return it with empty links
        throw linksError;
    }
    console.log(`Found ${originalLinks?.length || 0} original links.`);
    return {
        ...themedArticle,
        original_article_links: originalLinks || [],
    };
}
