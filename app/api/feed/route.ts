import { NextResponse } from 'next/server';
import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { cookies } from 'next/headers';
import type { FeedItem, GroupedNewsItem } from '@/lib/types';
import { OriginalArticleLink } from '@/lib/supabaseService';

interface ThemedArticleDB {
  id: string;
  title: string;
  summary: string;
  short_summary: string;
  published_at: string;
  created_at: string;
  team_id: string;
  image_url: string | null;
  rival_sentiment: 'NEGATIVE' | 'NEUTRAL' | 'POSITIVE';
  original_article_links: OriginalArticleLink[];
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const mode = searchParams.get('mode');

    const cookieStore = await cookies();
    const supabaseClient = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(name: string) {
            return cookieStore.get(name)?.value;
          },
          set(_name: string, _value: string, _options: CookieOptions) {
          },
          remove(_name: string, _options: CookieOptions) {
          },
        },
      }
    );

    if (id) {
      const { data, error } = await supabaseClient
        .from('themed_articles')
        .select(`
          id,
          title,
          summary,
          published_at,
          created_at,
          team_id,
          rival_sentiment,
          original_article_links (
            id,
            url,
            source_name,
            title
          )
        `)
        .eq('id', id)
        .single();
      
      const themedArticle = data as unknown as ThemedArticleDB;

      if (error) {
        console.error(`Error fetching themed article with id ${id}:`, error);
        throw error;
      }

      if (!themedArticle) {
        return new NextResponse('Not Found', { status: 404 });
      }

      const feedItem: FeedItem = {
        id: themedArticle.id,
        type: 'news_group',
        title: themedArticle.title,
        aiSummary: themedArticle.summary,
        teamId: themedArticle.team_id,
        createdAt: themedArticle.created_at,
        publishedAt: themedArticle.published_at,
        articles: themedArticle.original_article_links.map((link) => ({
          id: (link as unknown as { id: string }).id, 
          title: link.title,
          originalUrl: link.url,
          source: { name: link.source_name },
        })),
      };

      return NextResponse.json({ items: [feedItem] });

    } else {
      const { data: { session } } = await supabaseClient.auth.getSession();
      let teamIdFilter: string | null = null;
      let rivalTeamIds: string[] = [];
      let hasRivalAccess = false;
      if (session?.user) {
        const { data: profile } = await supabaseClient
          .from('user_profiles')
          .select('primary_team_id, subscription_status')
          .eq('id', session.user.id)
          .single();

        teamIdFilter = profile?.primary_team_id || null;

        if (mode === 'rivals' && teamIdFilter) {
          const { data: featureAccess } = await supabaseClient
            .from('subscription_features')
            .select('feature:features!inner(key)')
            .eq('subscription_status', profile?.subscription_status || 'free')
            .eq('features.key', 'rival_mode');

          hasRivalAccess = !!(featureAccess && featureAccess.length > 0);

          if (hasRivalAccess) {
            const { data: rivalries } = await supabaseClient
              .from('rivalries')
              .select('rival_team_id')
              .eq('team_id', teamIdFilter);

            rivalTeamIds = (rivalries || []).map((r) => (r as unknown as { rival_team_id: string }).rival_team_id);
          } else {
          }
        }
      } else {
      }

      let query = supabaseClient
        .from('themed_articles')
        .select('id, title, summary, short_summary, published_at, created_at, team_id, image_url, rival_sentiment, original_article_links(id, url, source_name, title)');
      if (mode === 'rivals') {
        if (!hasRivalAccess) {
          return NextResponse.json({ 
            items: [], 
            mode: 'rivals',
            hasRivalAccess: false,
            message: 'Necesitás una suscripción premium para usar Modo Rival'
          });
        }
        
        if (rivalTeamIds.length === 0) {
          return NextResponse.json({ 
            items: [], 
            mode: 'rivals',
            hasRivalAccess: true,
            message: 'No hay rivales configurados para tu equipo'
          });
        }
        
        query = query.in('team_id', rivalTeamIds);
      } else if (teamIdFilter) {
        query = query.eq('team_id', teamIdFilter);
      }

      const { data: themedArticlesData, error } = await query
        .order('published_at', { ascending: false })
        .limit(50);
        
      const themedArticles = themedArticlesData as unknown as ThemedArticleDB[];

      if (error) {
        console.error('Error fetching themed articles:', error);
        throw error;
      }

      if (!themedArticles || themedArticles.length === 0) {
        return NextResponse.json({ items: [], mode: mode || 'normal' });
      }

      let sortedThemedArticles = themedArticles;

      if (mode === 'rivals' && hasRivalAccess) {
        const sentimentOrder = { 'NEGATIVE': 0, 'NEUTRAL': 1, 'POSITIVE': 2 };
        sortedThemedArticles = [...themedArticles].sort((a, b) => {
          const sentimentA = sentimentOrder[a.rival_sentiment] ?? 1;
          const sentimentB = sentimentOrder[b.rival_sentiment] ?? 1;
          if (sentimentA !== sentimentB) {
            return sentimentA - sentimentB;
          }
          return new Date(b.published_at).getTime() - new Date(a.published_at).getTime();
        });
      } else {
        const mostRecentDate = new Date(themedArticles[0].published_at).toDateString();
        const articlesFromMostRecentDay = themedArticles.filter(
          (article) => new Date(article.published_at).toDateString() === mostRecentDate
        );
        const featuredArticle = articlesFromMostRecentDay.reduce((prev, current) => 
          (prev.original_article_links.length > current.original_article_links.length) ? prev : current
        );
        const otherArticles = themedArticles.filter(article => article.id !== featuredArticle.id);
        sortedThemedArticles = [featuredArticle, ...otherArticles];
      }

      const groupedNewsItems: GroupedNewsItem[] = sortedThemedArticles.map((article) => ({
        id: article.id,
        type: 'news_group',
        title: article.title,
        aiSummary: article.summary,
        shortSummary: article.short_summary,
        publishedAt: article.published_at,
        teamId: article.team_id,
        createdAt: article.created_at,
        imageUrl: article.image_url || undefined,
        rivalSentiment: article.rival_sentiment,
        articles: article.original_article_links.map((link) => ({
          id: (link as unknown as { id: string }).id,
          title: link.title,
          originalUrl: link.url,
          source: {
            name: link.source_name,
          },
        })),
      }));

      return NextResponse.json({ 
        items: groupedNewsItems, 
        mode: mode || 'normal',
        hasRivalAccess 
      });
    }

  } catch (error) {
    console.error('Error building feed:', error);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}
