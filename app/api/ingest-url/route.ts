import { NextResponse } from 'next/server';
import { NewsItem } from '@/lib/types';
import { getSummary } from '@/lib/aiService';
import { extractTitleAndContent } from '@/lib/htmlProcessor';
import { supabase, getOrCreateTeamId } from '@/lib/supabaseService';
import { v4 as uuidv4 } from 'uuid';


export async function POST(request: Request) {
  try {
    const { url } = await request.json();
    if (!url) {
      return NextResponse.json({ message: 'URL is required' }, { status: 400 });
    }

    console.log(`Ingesting URL: ${url}`);

    // 1. Fetch HTML from the URL
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
      },
    });
    if (!response.ok) {
      throw new Error(`Failed to fetch URL: ${response.statusText}`);
    }
    const html = await response.text();

    // 2. Extract title and content from HTML
    const { title: extractedTitle, content: extractedContent } = extractTitleAndContent(html);

    if (!extractedTitle || !extractedContent) {
      throw new Error('Failed to extract title or content from HTML.');
    }

    // 3. Generate AI summary
    const aiSummary = await getSummary(extractedTitle, extractedContent);

    // 4. Check for existing URL in Supabase
    const { data: existingArticle, error: fetchError } = await supabase
      .from('articles')
      .select('id')
      .eq('original_url', url)
      .single();

    if (fetchError && fetchError.code !== 'PGRST116') { // PGRST116 means no rows found
      console.error('Error checking for existing article:', fetchError);
      throw fetchError;
    }

    if (existingArticle) {
      return NextResponse.json({ message: 'URL already ingested' });
    }

    // 5. Get or create team_id for 'river-plate'
    const teamId = await getOrCreateTeamId('river-plate');

    // 6. Insert new item into Supabase
    const { data: newArticle, error: insertError } = await supabase
      .from('articles')
      .insert({
        id: uuidv4(),
        title: extractedTitle,
        summary_ai: aiSummary,
        original_url: url,
        source_name: new URL(url).hostname, // Use hostname as source name for now
        published_at: new Date().toISOString(),
        team_id: teamId,
      })
      .select()
      .single();

    if (insertError) {
      console.error('Error inserting new article:', insertError);
      throw insertError;
    }

    return NextResponse.json({ message: `Successfully ingested ${url}`, item: newArticle });

  } catch (error) {
    console.error('Ingest failed:', error);
    const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
    return NextResponse.json({ message: 'Ingest failed', error: errorMessage }, { status: 500 });
  }
}
