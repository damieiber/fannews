import { createClient } from '@supabase/supabase-js';
import cheerio from 'cheerio';
import dotenv from 'dotenv';
import path from 'path';

// Load environment variables from .env.local
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('Supabase URL or Anon Key is not set in .env.local');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseAnonKey);

const INGEST_API_URL = 'http://localhost:3000/api/ingest-url';

async function ingestUrl(url) {
  try {
    const response = await fetch(INGEST_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ url }),
    });

    const result = await response.json();

    if (!response.ok) {
      console.error(`Failed to ingest ${url}: ${result.message || 'Unknown error'}`);
      return;
    }

    console.log(`Successfully requested ingestion for ${url}: ${result.message}`);
  } catch (error) {
    console.error(`Error calling ingest API for ${url}:`, error);
  }
}

async function main() {
  console.log('Fetching sources from the database...');
  const { data: sources, error } = await supabase.from('sources').select('url, name');

  if (error) {
    console.error('Error fetching sources:', error);
    return;
  }

  if (!sources || sources.length === 0) {
    console.log('No sources found in the database.');
    return;
  }

  console.log(`Found ${sources.length} source(s).`);

  for (const source of sources) {
    console.log(`
Processing source: ${source.name} (${source.url})`);
    try {
      const response = await fetch(source.url);
      if (!response.ok) {
        console.error(`Failed to fetch source URL ${source.url}: ${response.statusText}`);
        continue;
      }
      const html = await response.text();
      const $ = cheerio.load(html);

      const articleUrls = new Set(); // Use a Set to avoid duplicate URLs

      // This selector is generic and will likely need to be adjusted per source.
      // It finds all links and tries to resolve them to absolute URLs.
      $('a').each((i, link) => {
        const href = $(link).attr('href');
        if (href) {
          try {
            const absoluteUrl = new URL(href, source.url).toString();
            // Simple filter to avoid ingesting the source URL itself or fragment links
            if (absoluteUrl !== source.url && !absoluteUrl.startsWith(source.url + '#')) {
               articleUrls.add(absoluteUrl);
            }
          } catch (e) {
            // Ignore invalid URLs
          }
        }
      });

      console.log(`Found ${articleUrls.size} potential articles.`);

      for (const url of articleUrls) {
        await ingestUrl(url);
      }

    } catch (err) {
      console.error(`Failed to process source ${source.name}:`, err);
    }
  }

  console.log('
Finished processing all sources.');
}

main();
