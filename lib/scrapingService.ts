import * as cheerio from 'cheerio';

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
export async function getLinksFromSource(sourceUrl: string, limit: number = 10): Promise<string[]> {
  console.log(`Scraping links from source: ${sourceUrl}`);
  const html = await fetchHtml(sourceUrl);
  const $ = cheerio.load(html);
  const articleUrls = new Set<string>();

  // This selector is generic. For better results, it might need to be
  // customized per source to target the specific list of articles.
  $('a').each((i, element) => {
    if (articleUrls.size >= limit) {
      return; // Stop if we have reached the limit
    }
    const href = $(element).attr('href');
    if (href) {
      try {
        const absoluteUrl = new URL(href, sourceUrl).toString();
        // Basic filter to avoid non-article links. This could be improved.
        // e.g., check if the path has more than 2 segments.
        const pathSegments = new URL(absoluteUrl).pathname.split('/').filter(Boolean);
        if (absoluteUrl !== sourceUrl && pathSegments.length > 1) {
          articleUrls.add(absoluteUrl);
        }
      } catch (e) {
        // Ignore invalid URLs
      }
    }
  });

  console.log(`Found ${articleUrls.size} unique article links.`);
  return Array.from(articleUrls);
}

/**
 * Scrapes an article URL to extract its title and main content.
 * @param articleUrl The URL of the article to process.
 * @returns A promise that resolves to an object containing the title and content.
 */
export async function getContentFromUrl(articleUrl: string): Promise<{ title: string; content: string }> {
  console.log(`Scraping content from article: ${articleUrl}`);
  const html = await fetchHtml(articleUrl);
  const $ = cheerio.load(html);

  // Remove non-content elements to clean up the text
  $('script, style, nav, header, footer, aside').remove();

  const title = $('title').text().trim() || $('h1').first().text().trim();

  // Try to find the main content in common container elements
  let mainContentElement = $('article').first();
  if (mainContentElement.length === 0) {
    mainContentElement = $('main').first();
  }
  if (mainContentElement.length === 0) {
    // As a fallback, use the whole body
    mainContentElement = $('body');
  }

  // Get text from all paragraphs within the main content, and join them.
  const content = mainContentElement
    .find('p')
    .map((i, el) => $(el).text().trim())
    .get()
    .filter(text => text.length > 20) // Filter out short, non-content paragraphs
    .join('\n\n');

  if (!content) {
     console.warn(`Could not extract significant content from ${articleUrl}. Falling back to body text.`);
     const bodyText = $('body').text().replace(/\s\s+/g, ' ').trim();
     return { title, content: bodyText };
  }

  return { title, content };
}
