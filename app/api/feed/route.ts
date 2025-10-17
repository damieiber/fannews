import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabaseService';
import type { FeedItem, GroupedNewsItem } from '@/lib/types';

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
      .select('id, title, summary, short_summary, published_at, created_at, team_id, image_url, original_article_links(id, url, source_name, title)')
      .order('published_at', { ascending: false })
      .limit(50);

    if (error) {
      console.error('Error fetching themed articles:', error);
      throw error;
    }

    if (!themedArticles || themedArticles.length === 0) {
      return NextResponse.json({ items: [] });
    }

    // New logic to select the featured article
    const mostRecentDate = new Date(themedArticles[0].published_at).toDateString();

    const articlesFromMostRecentDay = themedArticles.filter(
      (article) => new Date(article.published_at).toDateString() === mostRecentDate
    );

    // Find the article with the most sources from that day
    const featuredArticle = articlesFromMostRecentDay.reduce((prev, current) => 
      (prev.original_article_links.length > current.original_article_links.length) ? prev : current
    );

    // Create the final sorted list
    const otherArticles = themedArticles.filter(article => article.id !== featuredArticle.id);
    const sortedThemedArticles = [featuredArticle, ...otherArticles];

    console.log(`✅ Feed built successfully with ${sortedThemedArticles.length} items`);

    // Map to the GroupedNewsItem type
    const groupedNewsItems: GroupedNewsItem[] = sortedThemedArticles.map(article => ({
      id: article.id,
      type: 'news_group',
      title: article.title,
      aiSummary: article.summary, // This is the full summary
      shortSummary: article.short_summary, // This is the new short summary
      publishedAt: article.published_at,
      teamId: article.team_id,
      createdAt: article.created_at, // Add the missing createdAt property
      imageUrl: article.image_url, // Pass the image URL
      articles: article.original_article_links.map(link => ({
        id: link.id,
        title: link.title,
        originalUrl: link.url,
        source: {
          name: link.source_name,
        },
      })),
    }));

    return NextResponse.json({ items: groupedNewsItems });
    }

  } catch (error) {
    console.error('Error building feed:', error);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}
