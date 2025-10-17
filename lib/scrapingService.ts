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


//... (rest of the file is the same until the function definition)

export async function getLinksFromSource(
  source: { url: string; name: string; selectors?: { article: string; title: string; url?: string } | null },
  limit: number = 30
): Promise<string[]> {
  console.log(`Scraping potential links from source: ${source.url}`);
  const html = await fetchHtml(source.url);
  const $ = cheerio.load(html);
  const articleUrls = new Set<string>();

  const { selectors } = source;

  // If specific selectors are provided, use them.
  if (selectors?.article) {
    $(selectors.article).each((i, element) => {
      let href = $(element).attr('href');
      
      // If a URL selector is provided within the article selector, use it
      if (selectors.url) {
        href = $(element).find(selectors.url).attr('href');
      }

      if (href) {
        try {
          const absoluteUrl = new URL(href, source.url).toString();
          articleUrls.add(absoluteUrl);
        } catch { /* Ignore invalid URLs */ }
      }
    });
  } else {
    // Fallback to the generic method if no specific selectors are provided
    $('a').each((i, element) => {
      const href = $(element).attr('href');
      if (href) {
        try {
          const absoluteUrl = new URL(href, source.url).toString();
          const isNotFragment = !absoluteUrl.includes('#');
          const isSameOrigin = new URL(absoluteUrl).origin === new URL(source.url).origin;

          if (isNotFragment && isSameOrigin) {
            articleUrls.add(absoluteUrl);
          }
        } catch { /* Ignore invalid URLs */ }
      }
    });
  }

  console.log(`Found ${articleUrls.size} potential links.`);
  return Array.from(articleUrls).slice(0, limit);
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
     return { title, content: bodyText, imageUrl };
  }

  return { title, content, imageUrl };
}
