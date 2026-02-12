import { createClient } from '@supabase/supabase-js';
import { v4 as uuidv4 } from 'uuid';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('Supabase URL or Anon Key is not set.');
}

export const supabase = createClient(supabaseUrl!, supabaseAnonKey!);

export async function getOrCreateTeamId(teamKey: string): Promise<string> {
  const { data: team, error: selectError } = await supabase.from('teams').select('id').eq('key', teamKey).single();

  if (team) {
    return team.id;
  }

  if (selectError && selectError.code !== 'PGRST116') {
    console.error('Error fetching team:', selectError);
    throw selectError;
  }
  const { data: newTeam, error: insertError } = await supabase.from('teams').insert({ id: uuidv4(), key: teamKey }).select('id').single();

  if (insertError) {
    console.error('Error inserting new team:', insertError);
    throw insertError;
  }

  return newTeam!.id;
}

export interface OriginalArticleLink {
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
  summary: string,
  shortSummary: string,
  teamId: string,
  originalArticles: Omit<OriginalArticleLink, 'raw_content'>[],
  embedding: number[],
  imageUrl: string | null | undefined
): Promise<void> {


  const SIMILARITY_THRESHOLD = 0.8; 
  const similarTheme = await findSimilarTheme(embedding, teamId, SIMILARITY_THRESHOLD);
  let themedArticleId: string | undefined = undefined;

  if (similarTheme) {
    const themeDate = new Date(similarTheme.published_at);
    const threeDaysAgo = new Date();
    threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);

    if (themeDate >= threeDaysAgo) {
      themedArticleId = similarTheme.id;

      const { error: updateError } = await supabase
        .from('themed_articles')
        .update({
          summary: summary,
          short_summary: shortSummary,
          image_url: imageUrl,
          updated_at: new Date().toISOString(),
        })
        .eq('id', themedArticleId);

      if (updateError) {
        console.error(`Error updating theme ${themedArticleId}:`, updateError);
      }
    }
  }

  if (!themedArticleId) {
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
  }

  if (themedArticleId) {
    await addArticlesToTheme(themedArticleId as string, originalArticles);
  } else {
    console.error(`Could not determine a theme ID for "${title}". Skipping adding articles.`);
  }
}
export async function getThemedArticleWithOriginals(id: string) {
  const { data: themedArticle, error: themedArticleError } = await supabase.from('themed_articles').select('*').eq('id', id).single();

  if (themedArticleError) {
    console.error('Error fetching themed article:', themedArticleError);
    if (themedArticleError.code === 'PGRST116') return null;
    throw themedArticleError;
  }

  if (!themedArticle) {
    return null;
  }

  const { data: originalLinks, error: linksError } = await supabase.from('original_article_links').select('*').eq('themed_article_id', themedArticle.id);

  if (linksError) {
    console.error('Error fetching original article links:', linksError);
    throw linksError;
  }

  return {
    ...themedArticle,
    original_article_links: originalLinks || [],
  };
}

export async function addArticlesToTheme(themeId: string, originalArticles: Omit<OriginalArticleLink, 'raw_content'>[]): Promise<void> {
  const { data: existingLinks, error: fetchError } = await supabase.from('original_article_links').select('url').eq('themed_article_id', themeId);

  if (fetchError) {
    console.error(`Error fetching existing links for theme ${themeId}:`, fetchError);
    throw fetchError;
  }

  const existingUrlSet = new Set(existingLinks.map((link) => link.url));

  const newArticlesToInsert = originalArticles.filter((article) => !existingUrlSet.has(article.url));

  if (newArticlesToInsert.length === 0) {
    return;
  }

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

import { Source } from './types';

export const getActiveSources = async (): Promise<Source[]> => {
  const { data, error } = await supabase
    .from('sources')
    .select('*')
    .eq('status', 'active');

  if (error) {
    console.error('Error fetching active sources:', error);
    throw error;
  }

  return data as Source[];
};

export const handleSourceSuccess = async (sourceId: string): Promise<void> => {
  const { error } = await supabase.from('sources').update({ consecutive_failures: 0 }).eq('id', sourceId);

  if (error) {
    console.error(`Error resetting failure count for source ${sourceId}:`, error);
  }
};

export const handleSourceFailure = async (source: Source): Promise<void> => {
  const newFailureCount = (source.consecutive_failures || 0) + 1;

  const updateData: { consecutive_failures: number; status?: 'quarantined' } = {
    consecutive_failures: newFailureCount,
  };



  if (newFailureCount >= source.quarantine_threshold) {
    updateData.status = 'quarantined';
    console.warn(`Source ${source.name} has been quarantined after ${newFailureCount} consecutive failures.`);
  }

  const { error } = await supabase.from('sources').update(updateData).eq('id', source.id);

  if (error) {
    console.error(`Error updating failure count for source ${source.id}:`, error);
  }
};

export const getQuarantinedSources = async (): Promise<Source[]> => {
  const { data, error } = await supabase.from('sources').select('*').eq('status', 'quarantined');

  if (error) {
    console.error('Error fetching quarantined sources:', error);
    throw error;
  }

  return data as Source[];
};

export const reactivateSource = async (sourceId: string): Promise<void> => {
  const { error } = await supabase.from('sources').update({ status: 'active', consecutive_failures: 0 }).eq('id', sourceId);

  if (error) {
    console.error(`Error reactivating source ${sourceId}:`, error);
    throw error;
  }
};

export const purgeOldArticles = async (daysOld: number) => {


  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - daysOld);

  const { error, count } = await supabase
    .from('themed_articles')
    .delete({ count: 'exact' })
    .lt('published_at', cutoffDate.toISOString());

  if (error) {
    console.error('Error purging old articles:', error);
    throw error;
  }

  return { count };
};

import { UserProfile, Team, Feature, SubscriptionStatus } from './types';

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

export async function getAllTeams(): Promise<Team[]> {
  const { data, error } = await supabase
    .from('teams')
    .select('*')
    .order('key', { ascending: true });

  if (error) {
    console.error('Error fetching teams:', error);
    throw error;
  }

  return data || [];
}

export async function isUserPremium(userId: string): Promise<boolean> {
  const profile = await getUserProfile(userId);
  
  if (!profile) {
    return false;
  }

  if (['standard', 'plus', 'premium'].includes(profile.subscription_status)) {
    if (profile.subscription_expires_at) {
      return new Date(profile.subscription_expires_at) > new Date();
    }
    return true;
  }

  if (profile.subscription_status === 'trial' && profile.subscription_expires_at) {
    return new Date(profile.subscription_expires_at) > new Date();
  }

  return false;
}

export async function getAllFeatures(): Promise<Feature[]> {
  const { data, error } = await supabase
    .from('features')
    .select('*')
    .order('name', { ascending: true });

  if (error) {
    console.error('Error fetching features:', error);
    throw error;
  }

  return data || [];
}

export async function getSubscriptionFeatures(subscriptionStatus: SubscriptionStatus): Promise<Feature[]> {
  const { data, error } = await supabase
    .from('subscription_features')
    .select('feature:features(*)')
    .eq('subscription_status', subscriptionStatus);

  if (error) {
    console.error('Error fetching subscription features:', error);
    throw error;
  }

  const features = (data as unknown[])
    ?.map((item) => (item as { feature: Feature | null }).feature)
    .filter((f): f is Feature => f !== null && typeof f === 'object' && 'is_active' in f && f.is_active) || [];

  return features;
}

export async function getUserFeatures(userId: string): Promise<Feature[]> {
  const profile = await getUserProfile(userId);
  
  if (!profile) {
    return [];
  }

  return getSubscriptionFeatures(profile.subscription_status);
}

export async function hasFeature(userId: string, featureKey: string): Promise<boolean> {
  const features = await getUserFeatures(userId);
  return features.some(f => f.key === featureKey && f.is_active);
}

export async function getAvailableTeams(): Promise<Team[]> {
  const { data, error } = await supabase
    .from('teams')
    .select('*')
    .eq('is_available', true)
    .order('key', { ascending: true });

  if (error) {
    console.error('Error fetching available teams:', error);
    throw error;
  }

  return data || [];
}

export interface Rivalry {
  team_id: string;
  rival_team_id: string;
  rank: number;
  rival_team?: Team;
}

export async function getTeamRivalries(teamId: string): Promise<Rivalry[]> {
  const { data, error } = await supabase
    .from('rivalries')
    .select(`
      team_id,
      rival_team_id,
      rank,
      rival_team:teams!rival_team_id (id, key, is_available)
    `)
    .eq('team_id', teamId)
    .order('rank', { ascending: true });

  if (error) {
    console.error('Error fetching team rivalries:', error);
    throw error;
  }

  return (data || []).map((r) => {
    const rTyped = r as { team_id: string; rival_team_id: string; rank: number; rival_team: Team | Team[] };
    const rivalTeamData = Array.isArray(rTyped.rival_team) ? rTyped.rival_team[0] : rTyped.rival_team;
    return {
      team_id: rTyped.team_id,
      rival_team_id: rTyped.rival_team_id,
      rank: rTyped.rank,
      rival_team: rivalTeamData,
    };
  });
}

export async function getRivalTeamIds(teamId: string): Promise<string[]> {
  const rivalries = await getTeamRivalries(teamId);
  return rivalries.map(r => r.rival_team_id);
}

export async function updateArticleSentiment(
  articleId: string, 
  sentiment: 'NEGATIVE' | 'NEUTRAL' | 'POSITIVE'
): Promise<void> {
  const { error } = await supabase
    .from('themed_articles')
    .update({ rival_sentiment: sentiment })
    .eq('id', articleId);

  if (error) {
    console.error(`Error updating sentiment for article ${articleId}:`, error);
    throw error;
  }
}

export async function getTeamKey(teamId: string): Promise<string | null> {
  const { data, error } = await supabase
    .from('teams')
    .select('key')
    .eq('id', teamId)
    .single();

  if (error) {
    console.error('Error fetching team key:', error);
    return null;
  }

  return data?.key || null;
}


