"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.purgeOldArticles = exports.reactivateSource = exports.getQuarantinedSources = exports.handleSourceFailure = exports.handleSourceSuccess = exports.getActiveSources = exports.supabase = void 0;
exports.getOrCreateTeamId = getOrCreateTeamId;
exports.saveThemedArticle = saveThemedArticle;
exports.getThemedArticleWithOriginals = getThemedArticleWithOriginals;
exports.findSimilarTheme = findSimilarTheme;
exports.addArticlesToTheme = addArticlesToTheme;
const supabase_js_1 = require("@supabase/supabase-js");
const uuid_1 = require("uuid");
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
if (!supabaseUrl || !supabaseAnonKey) {
    console.error('Supabase URL or Anon Key is not set.');
}
exports.supabase = (0, supabase_js_1.createClient)(supabaseUrl, supabaseAnonKey); // Non-null assertion as we check above
async function getOrCreateTeamId(teamKey) {
    // First, try to get the team_id
    const { data: team, error: selectError } = await exports.supabase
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
    const { data: newTeam, error: insertError } = await exports.supabase
        .from('teams')
        .insert({ id: (0, uuid_1.v4)(), key: teamKey })
        .select('id')
        .single();
    if (insertError) {
        console.error('Error inserting new team:', insertError);
        throw insertError;
    }
    return newTeam.id;
}
async function saveThemedArticle(title, summary, // full summary
shortSummary, teamId, originalArticles, embedding, imageUrl) {
    console.log(`Attempting to save themed article: "${title}" for team: ${teamId}`);
    // Step 1: Check if a themed article with the same title and team_id already exists
    const { data: existingThemedArticle } = await exports.supabase
        .from('themed_articles')
        .select('id')
        .eq('title', title)
        .eq('team_id', teamId)
        .single();
    let themedArticleId;
    if (existingThemedArticle) {
        themedArticleId = existingThemedArticle.id;
        console.log(`Themed article "${title}" already exists with ID: ${themedArticleId}. Adding new original links.`);
        // If it exists, we should update its summary/short_summary/image_url if they are different
        // For now, we'll just add new original links.
        await exports.supabase
            .from('themed_articles')
            .update({
            summary,
            short_summary: shortSummary,
            embedding,
            image_url: imageUrl,
            updated_at: new Date().toISOString(),
        })
            .eq('id', themedArticleId);
    }
    else {
        // If it doesn't exist, insert a new themed article
        const { data: newThemedArticle, error: insertError } = await exports.supabase
            .from('themed_articles')
            .insert({
            title,
            summary, // full summary
            short_summary: shortSummary,
            team_id: teamId,
            published_at: new Date().toISOString(),
            embedding: embedding, // Save the embedding vector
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
    // Step 2: Add the original articles to the themed article (either new or existing)
    await addArticlesToTheme(themedArticleId, originalArticles);
    console.log(`Successfully processed themed article "${title}" and its original links.`);
}
async function getThemedArticleWithOriginals(id) {
    console.log(`Fetching themed article with ID: ${id}`);
    const { data: themedArticle, error: themedArticleError } = await exports.supabase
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
    const { data: originalLinks, error: linksError } = await exports.supabase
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
async function findSimilarTheme(embedding, teamId, similarityThreshold = 0.9) {
    const { data, error } = await exports.supabase.rpc('find_similar_theme', {
        query_embedding: embedding,
        p_team_id: teamId,
        similarity_threshold: similarityThreshold,
    });
    if (error) {
        console.error('Error finding similar theme:', error);
        return null;
    }
    return data && data.length > 0 ? data[0] : null;
}
async function addArticlesToTheme(themeId, originalArticles) {
    // 1. Get URLs that already exist for this theme
    const { data: existingLinks, error: fetchError } = await exports.supabase
        .from('original_article_links')
        .select('url')
        .eq('themed_article_id', themeId);
    if (fetchError) {
        console.error(`Error fetching existing links for theme ${themeId}:`, fetchError);
        throw fetchError;
    }
    const existingUrlSet = new Set(existingLinks.map(link => link.url));
    // 2. Filter out articles that are already linked
    const newArticlesToInsert = originalArticles.filter(article => !existingUrlSet.has(article.url));
    if (newArticlesToInsert.length === 0) {
        console.log(`No new articles to add to theme ID: ${themeId}.`);
        return; // Nothing to do
    }
    console.log(`Adding ${newArticlesToInsert.length} new articles to existing theme ID: ${themeId}`);
    const linksToInsert = newArticlesToInsert.map(article => ({
        themed_article_id: themeId,
        url: article.url,
        source_name: article.source_name,
        title: article.title,
        raw_content: article.raw_content,
    }));
    const { error } = await exports.supabase.from('original_article_links').insert(linksToInsert);
    if (error) {
        console.error(`Error adding articles to theme ${themeId}:`, error);
        throw error;
    }
}
/**
 * Fetches all sources that are currently marked as 'active'.
 */
const getActiveSources = async () => {
    const { data, error } = await exports.supabase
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
    return data;
};
exports.getActiveSources = getActiveSources;
/**
 * Resets the consecutive failure count for a source upon successful processing.
 * @param sourceId The ID of the source to update.
 */
const handleSourceSuccess = async (sourceId) => {
    const { error } = await exports.supabase
        .from('sources')
        .update({ consecutive_failures: 0 })
        .eq('id', sourceId);
    if (error) {
        console.error(`Error resetting failure count for source ${sourceId}:`, error);
        // We don't throw here to avoid stopping the entire ingestion process
    }
};
exports.handleSourceSuccess = handleSourceSuccess;
/**
 * Increments the failure count for a source and quarantines it if the threshold is met.
 * @param source The source object that failed.
 */
const handleSourceFailure = async (source) => {
    const newFailureCount = (source.consecutive_failures || 0) + 1;
    const updateData = {
        consecutive_failures: newFailureCount,
    };
    console.log(`Source ${source.name} failed. New failure count: ${newFailureCount}. Threshold: ${source.quarantine_threshold}`);
    if (newFailureCount >= source.quarantine_threshold) {
        updateData.status = 'quarantined';
        console.warn(`Source ${source.name} has been quarantined after ${newFailureCount} consecutive failures.`);
    }
    const { error } = await exports.supabase
        .from('sources')
        .update(updateData)
        .eq('id', source.id);
    if (error) {
        console.error(`Error updating failure count for source ${source.id}:`, error);
        // We don't throw here to avoid stopping the entire ingestion process
    }
};
exports.handleSourceFailure = handleSourceFailure;
/**
 * Fetches all sources that are currently marked as 'quarantined'.
 */
const getQuarantinedSources = async () => {
    const { data, error } = await exports.supabase
        .from('sources')
        .select('*')
        .eq('status', 'quarantined');
    if (error) {
        console.error('Error fetching quarantined sources:', error);
        throw error;
    }
    return data;
};
exports.getQuarantinedSources = getQuarantinedSources;
/**
 * Reactivates a quarantined source by setting its status to 'active' and resetting its failure count.
 * @param sourceId The ID of the source to reactivate.
 */
const reactivateSource = async (sourceId) => {
    const { error } = await exports.supabase
        .from('sources')
        .update({ status: 'active', consecutive_failures: 0 })
        .eq('id', sourceId);
    if (error) {
        console.error(`Error reactivating source ${sourceId}:`, error);
        throw error;
    }
};
exports.reactivateSource = reactivateSource;
/**
 * Deletes themed articles and their associated links older than a specified number of days.
 * @param daysOld The age in days to be considered old.
 * @returns The result of the delete operation.
 */
const purgeOldArticles = async (daysOld) => {
    console.log(`🗑️ Starting purge of articles older than ${daysOld} days...`);
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysOld);
    const { error, count } = await exports.supabase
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
exports.purgeOldArticles = purgeOldArticles;
