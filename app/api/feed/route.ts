import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabaseService';
import type { FeedItem } from '@/lib/types';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (id) {
      console.log(`🚀 Fetching feed item with id ${id} from Supabase...`);
      const { data: themedArticle, error } = await supabase
        .from('themed_articles')
        .select(`
          id,
          title,
          summary,
          published_at,
          created_at,
          team_id,
          original_article_links (
            id,
            url,
            source_name,
            title
          )
        `)
        .eq('id', id)
        .single();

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
        articles: themedArticle.original_article_links.map(link => ({
          id: link.id,
          title: link.title,
          originalUrl: link.url,
          source: { name: link.source_name },
        })),
      };

      return NextResponse.json({ items: [feedItem] });

    } else {
      console.log('🚀 Fetching feed from Supabase...');

      const { data: themedArticles, error } = await supabase
        .from('themed_articles')
        .select(`
          id,
          title,
          summary,
          published_at,
          created_at,
          team_id,
          original_article_links (
            id,
            url,
            source_name,
            title
          )
        `)
        .order('published_at', { ascending: false });

      if (error) {
        console.error('Error fetching themed articles:', error);
        throw error;
      }

      const feedItems: FeedItem[] = themedArticles.map(article => ({
        id: article.id,
        type: 'news_group',
        title: article.title,
        aiSummary: article.summary,
        teamId: article.team_id,
        createdAt: article.created_at,
        publishedAt: article.published_at,
        articles: article.original_article_links.map(link => ({
          id: link.id,
          title: link.title,
          originalUrl: link.url,
          source: { name: link.source_name },
        })),
      }));

      console.log(`✅ Feed built successfully with ${feedItems.length} items`);
      return NextResponse.json({ items: feedItems });
    }

  } catch (error) {
    console.error('Error building feed:', error);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}
