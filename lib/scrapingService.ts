import * as cheerio from 'cheerio';
import { Element } from 'domhandler';
import { extractRelevantLinksFromHtml } from './aiService';
import { Source } from './types';

/**
 * Fetches a URL and returns its HTML content as a string.
 * Includes a realistic User-Agent header.
 * @param url The URL to fetch.
 * @returns The HTML content of the page.
 */
async function fetchHtml(url: string): Promise<string> {
  const response = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
    },
  });
  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}: ${response.statusText}`);
  }
  return response.text();
}

/**
 * Scrapes a source URL to find and return a list of unique article links.
 * @param sourceUrl The URL of the source page (e.g., a news category page).
 * @param limit The maximum number of article links to return.
 * @returns A promise that resolves to an array of unique, absolute article URLs.
 */

//... (rest of the file is the same until the function definition)

export async function getLinksFromSource(
  source: Source,
  teamKey: string,
  limit: number = 40 // Limit applied after AI gives us the links
): Promise<{ url: string; title: string }[]> {
  console.log(`AI-driven link extraction from source: ${source.url}`);
  try {
    // 1. Fetch the raw HTML from the source page
    const html = await fetchHtml(source.url);

    // 2. Use the AI service to extract relevant links from the HTML
    const relevantLinks = await extractRelevantLinksFromHtml(html, teamKey);

    console.log(`AI identified ${relevantLinks.length} relevant links.`);

    // 3. Ensure all URLs are absolute
    const absoluteLinks = relevantLinks
      .map((link) => {
        try {
          return {
            ...link,
            url: new URL(link.url, source.url).toString(),
          };
        } catch {
          return null; // Ignore invalid URLs
        }
      })
      .filter((link): link is { url: string; title: string } => link !== null);

    // 4. Remove duplicates
    const uniqueLinks: { url: string; title: string }[] = [];
    const addedUrls = new Set<string>();
    for (const link of absoluteLinks) {
      if (!addedUrls.has(link.url)) {
        uniqueLinks.push(link);
        addedUrls.add(link.url);
      }
    }

    return uniqueLinks.slice(0, limit);
  } catch (error) {
    console.error(`Failed to get links from source ${source.name} using AI.`, error);
    // In case of failure, we return an empty array to avoid breaking the whole process.
    return [];
  }
}

/**
 * Scrapes an article URL to extract its title, main content, and image URL.
 * @param articleUrl The URL of the article to process.
 * @returns A promise that resolves to an object containing the title, content, and imageUrl.
 */
export async function getContentFromUrl(articleUrl: string): Promise<{ title: string; content: string; imageUrl: string | null }> {
  console.log(`Scraping content from article: ${articleUrl}`);
  const html = await fetchHtml(articleUrl);
  const $ = cheerio.load(html);

  // Extract the image URL from the 'og:image' meta tag
  const imageUrl = $('meta[property="og:image"]').attr('content') || null;

  // Remove non-content elements to clean up the text
  $('script, style, nav, header, footer, aside').remove();

  const title = $('title').text().trim() || $('h1').first().text().trim();

  // Extract the main content from the body, trying to get clean text
  const content = $('body').text().trim();

  return { title, content, imageUrl };
}
