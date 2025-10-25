import * as cheerio from 'cheerio';
import { Element } from 'domhandler';
import { extractRelevantLinksFromHtml } from './aiService';
import { Source } from './types.js';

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

  // --- New Robust Content Extraction Logic ---

  let mainContentElement: cheerio.Cheerio<Element> | null = null;

  // 1. Try a series of common selectors
  const commonSelectors = ['article', 'main', '[role="main"]', '.article-body', '.story-content', '#main-content', '#content', '.post-content'];

  for (const selector of commonSelectors) {
    const element = $(selector).first() as cheerio.Cheerio<Element>;
    if (element.length > 0 && element.find('p').length > 0) {
      mainContentElement = element;
      break;
    }
  }

  // 2. If no selector worked, find the element with the most paragraphs
  if (!mainContentElement) {
    let maxParagraphs = 0;
    let bestElement: cheerio.Cheerio<Element> | null = null;

    $('div, section').each((i, el) => {
      const element = $(el);
      const paragraphCount = element.find('p').length;
      if (paragraphCount > maxParagraphs) {
        maxParagraphs = paragraphCount;
        bestElement = element;
      }
    });

    if (bestElement) {
      mainContentElement = bestElement;
    }
  }

  // 3. Extract content from the determined element
  let content = '';
  if (mainContentElement) {
    content = mainContentElement
      .find('p')
      .map((i, el) => $(el).text().trim())
      .get()
      .filter((text) => text.length > 20) // Filter out short, non-content paragraphs
      .join('\n\n');
  }

  if (!content) {
    console.warn(`Could not extract significant content from ${articleUrl}.`);
    return { title, content: '', imageUrl };
  }

  return { title, content, imageUrl };
}
