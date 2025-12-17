import { createClient } from '@supabase/supabase-js';
import { v4 as uuidv4 } from 'uuid';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('Supabase URL or Anon Key is not set.');
}

export const supabase = createClient(supabaseUrl!, supabaseAnonKey!); // Non-null assertion as we check above

export async function getOrCreateTeamId(teamKey: string): Promise<string> {
  // First, try to get the team_id
  const { data: team, error: selectError } = await supabase.from('teams').select('id').eq('key', teamKey).single();

  if (team) {
    return team.id;
  }

  if (selectError && selectError.code !== 'PGRST116') {
    // PGRST116 means no rows found
    console.error('Error fetching team:', selectError);
    throw selectError;
  }

  // If team not found, create it.
  const { data: newTeam, error: insertError } = await supabase.from('teams').insert({ id: uuidv4(), key: teamKey }).select('id').single();

  if (insertError) {
    console.error('Error inserting new team:', insertError);
    throw insertError;
  }

  return newTeam!.id;
}

interface OriginalArticleLink {
  url: string;
  source_name: string;
  title: string;
}

export async function findSimilarTheme(queryEmbedding: number[], teamId: string, similarityThreshold: number = 0.85): Promise<{ id: string; title: string; published_at: string; similarity: number } | null> {
  const { data, error } = await supabase.rpc('find_similar_theme', {
    query_embedding: queryEmbedding,
    p_team_id: teamId,
    similarity_threshold: similarityThreshold,
  });

  if (error) {
    console.error('Error calling find_similar_theme:', error);
    return null;
  }

  return data && data.length > 0 ? data[0] : null;
}

export async function saveThemedArticle(
  title: string,
  summary: string, // full summary
  shortSummary: string,
  teamId: string,
  originalArticles: Omit<OriginalArticleLink, 'raw_content'>[],
  embedding: number[],
  imageUrl: string | null | undefined
): Promise<void> {
  console.log(`Attempting to save themed article: "${title}" for team: ${teamId}`);

  const SIMILARITY_THRESHOLD = 0.8; // Lowered threshold for more aggressive merging
  const similarTheme = await findSimilarTheme(embedding, teamId, SIMILARITY_THRESHOLD);
  let themedArticleId: string | undefined = undefined;

  if (similarTheme) {
    const themeDate = new Date(similarTheme.published_at);
    const threeDaysAgo = new Date();
    threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);

    if (themeDate >= threeDaysAgo) {
      themedArticleId = similarTheme.id;
      console.log(`Found recent similar theme: "${similarTheme.title}" (Similarity: ${similarTheme.similarity}). Merging articles.`);

      // Update the existing theme with the new data
      const { error: updateError } = await supabase
        .from('themed_articles')
        .update({
          summary: summary, // Update with new summary
          short_summary: shortSummary, // Update with new short summary
          image_url: imageUrl, // Update with new image
          updated_at: new Date().toISOString(),
        })
        .eq('id', themedArticleId);

      if (updateError) {
        console.error(`Error updating theme ${themedArticleId}:`, updateError);
      }
    } else {
        console.log(`Similar theme "${similarTheme.title}" is older than 3 days. Creating a new theme.`);
    }
  }

  // If no recent similar theme was found, create a new one
  if (!themedArticleId) {
    console.log('No recent similar theme found. Creating a new themed article.');
    const { data: newThemedArticle, error: insertError } = await supabase
      .from('themed_articles')
      .insert({
        title,
        summary,
        short_summary: shortSummary,
        team_id: teamId,
        published_at: new Date().toISOString(),
        embedding: embedding,
        image_url: imageUrl,
      })
      .select('id')
      .single();

    if (insertError) {
      console.error('Error saving new themed article:', insertError);
      throw insertError;
    }
    themedArticleId = newThemedArticle.id;
    console.log(`New themed article saved with ID: ${themedArticleId}`);
  }

  if (themedArticleId) {
    await addArticlesToTheme(themedArticleId as string, originalArticles);
  } else {
    console.error(`Could not determine a theme ID for "${title}". Skipping adding articles.`);
  }
}
export async function getThemedArticleWithOriginals(id: string) {
  console.log(`Fetching themed article with ID: ${id}`);

  const { data: themedArticle, error: themedArticleError } = await supabase.from('themed_articles').select('*').eq('id', id).single();

  if (themedArticleError) {
    console.error('Error fetching themed article:', themedArticleError);
    if (themedArticleError.code === 'PGRST116') return null; // Not found
    throw themedArticleError;
  }

  if (!themedArticle) {
    console.log(`No themed article found for ID: ${id}`);
    return null;
  }

  console.log(`Found themed article: "${themedArticle.title}". Now fetching original links.`);

  const { data: originalLinks, error: linksError } = await supabase.from('original_article_links').select('*').eq('themed_article_id', themedArticle.id);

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

export async function addArticlesToTheme(themeId: string, originalArticles: Omit<OriginalArticleLink, 'raw_content'>[]): Promise<void> {
  // 1. Get URLs that already exist for this theme
  const { data: existingLinks, error: fetchError } = await supabase.from('original_article_links').select('url').eq('themed_article_id', themeId);

  if (fetchError) {
    console.error(`Error fetching existing links for theme ${themeId}:`, fetchError);
    throw fetchError;
  }

  const existingUrlSet = new Set(existingLinks.map((link) => link.url));

  // 2. Filter out articles that are already linked
  const newArticlesToInsert = originalArticles.filter((article) => !existingUrlSet.has(article.url));

  if (newArticlesToInsert.length === 0) {
    console.log(`No new articles to add to theme ID: ${themeId}.`);
    return; // Nothing to do
  }

  console.log(`Adding ${newArticlesToInsert.length} new articles to existing theme ID: ${themeId}`);

  const linksToInsert = newArticlesToInsert.map((article) => ({
    themed_article_id: themeId,
    url: article.url,
    source_name: article.source_name,
    title: article.title,
  }));

  const { error } = await supabase.from('original_article_links').insert(linksToInsert);

  if (error) {
    console.error(`Error adding articles to theme ${themeId}:`, error);
    throw error;
  }
}

// --- Source Health Management ---

import { Source } from './types'; // Make sure to import the Source type

/**
 * Fetches all sources that are currently marked as 'active'.
 */
export const getActiveSources = async (): Promise<Source[]> => {
  const { data, error } = await supabase
    .from('sources')
    .select('*') // Select all source fields, avoid the fragile join for now
    .eq('status', 'active');

  if (error) {
    console.error('Error fetching active sources:', error);
    throw error;
  }

  // The return type from Supabase might not match our Source type exactly,
  // especially with the nested team object. We need to handle this.
  // For now, we cast it, but a proper transformation might be needed.
  return data as Source[];
};

/**
 * Resets the consecutive failure count for a source upon successful processing.
 * @param sourceId The ID of the source to update.
 */
export const handleSourceSuccess = async (sourceId: string): Promise<void> => {
  const { error } = await supabase.from('sources').update({ consecutive_failures: 0 }).eq('id', sourceId);

  if (error) {
    console.error(`Error resetting failure count for source ${sourceId}:`, error);
    // We don't throw here to avoid stopping the entire ingestion process
  }
};

/**
 * Increments the failure count for a source and quarantines it if the threshold is met.
 * @param source The source object that failed.
 */
export const handleSourceFailure = async (source: Source): Promise<void> => {
  const newFailureCount = (source.consecutive_failures || 0) + 1;

  const updateData: { consecutive_failures: number; status?: 'quarantined' } = {
    consecutive_failures: newFailureCount,
  };

  console.log(`Source ${source.name} failed. New failure count: ${newFailureCount}. Threshold: ${source.quarantine_threshold}`);

  if (newFailureCount >= source.quarantine_threshold) {
    updateData.status = 'quarantined';
    console.warn(`Source ${source.name} has been quarantined after ${newFailureCount} consecutive failures.`);
  }

  const { error } = await supabase.from('sources').update(updateData).eq('id', source.id);

  if (error) {
    console.error(`Error updating failure count for source ${source.id}:`, error);
    // We don't throw here to avoid stopping the entire ingestion process
  }
};

/**
 * Fetches all sources that are currently marked as 'quarantined'.
 */
export const getQuarantinedSources = async (): Promise<Source[]> => {
  const { data, error } = await supabase.from('sources').select('*').eq('status', 'quarantined');

  if (error) {
    console.error('Error fetching quarantined sources:', error);
    throw error;
  }

  return data as Source[];
};

/**
 * Reactivates a quarantined source by setting its status to 'active' and resetting its failure count.
 * @param sourceId The ID of the source to reactivate.
 */
export const reactivateSource = async (sourceId: string): Promise<void> => {
  const { error } = await supabase.from('sources').update({ status: 'active', consecutive_failures: 0 }).eq('id', sourceId);

  if (error) {
    console.error(`Error reactivating source ${sourceId}:`, error);
    throw error;
  }
};

/**
 * Deletes themed articles and their associated links older than a specified number of days.
 * @param daysOld The age in days to be considered old.
 * @returns The result of the delete operation.
 */
export const purgeOldArticles = async (daysOld: number) => {
  console.log(`🗑️ Starting purge of articles older than ${daysOld} days...`);

  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - daysOld);

  const { error, count } = await supabase
    .from('themed_articles')
    .delete({ count: 'exact' }) // Request the count of deleted rows
    .lt('published_at', cutoffDate.toISOString());

  if (error) {
    console.error('Error purging old articles:', error);
    // We throw the error to be handled by the calling API route
    throw error;
  }

  console.log(`✅ Purge complete. Count of deleted rows: ${count}`);
  return { count };
};

// --- User Profiles ---

import { UserProfile } from './types';

export async function getUserProfile(userId: string): Promise<UserProfile | null> {
  const { data, error } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('id', userId)
    .single();

  if (error) {
    console.error('Error fetching user profile:', error);
    return null;
  }
  
  return data;
}

export async function updateUserProfile(userId: string, updates: Partial<UserProfile>): Promise<void> {
  const { error } = await supabase
    .from('user_profiles')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', userId);

  if (error) {
    console.error('Error updating user profile:', error);
    throw error;
  }
}

