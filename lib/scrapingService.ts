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
  limit: number = 100 // Increased limit to get more potential links for AI filtering
): Promise<{ url: string; title: string }[]> {
  console.log(`Scraping potential links from source: ${source.url}`);
  const html = await fetchHtml(source.url);
  const $ = cheerio.load(html);
  const potentialLinks: { url: string; title: string }[] = [];
  const addedUrls = new Set<string>();

  const { selectors } = source;

  const processElement = (el: cheerio.Element) => {
    const element = $(el);
    let href: string | undefined;
    let title: string | undefined;

    // Determine the target element for href and title
    let linkElement = element;
    if (selectors?.url) {
      linkElement = element.find(selectors.url);
    }
    
    href = linkElement.attr('href');
    
    // Try to get a specific title, otherwise use the link's text
    if (selectors?.title) {
      title = element.find(selectors.title).text().trim();
    } else {
      title = element.text().trim();
    }

    if (href && title) {
      try {
        const absoluteUrl = new URL(href, source.url).toString();
        if (!addedUrls.has(absoluteUrl)) {
          potentialLinks.push({ url: absoluteUrl, title });
          addedUrls.add(absoluteUrl);
        }
      } catch { /* Ignore invalid URLs */ }
    }
  };

  if (selectors?.article) {
    $(selectors.article).each((i, el) => processElement(el));
  } else {
    // Smarter fallback: Look for links within the main content area
    let mainContent = $('main').first();
    if (mainContent.length === 0) {
      mainContent = $('[role="main"]').first();
    }
    if (mainContent.length === 0) {
      mainContent = $('body'); // Fallback to body if no main content area
    }

    mainContent.find('a').each((i, el) => {
       const element = $(el);
       const href = element.attr('href');
       const title = element.text().trim();

       if (href && title) {
         try {
           const absoluteUrl = new URL(href, source.url).toString();
           const isNotFragment = !absoluteUrl.includes('#');
           const isSameOrigin = new URL(absoluteUrl).origin === new URL(source.url).origin;
           const hasMinPathSegments = new URL(absoluteUrl).pathname.split('/').length > 2; // Simplified heuristic

           if (isNotFragment && isSameOrigin && hasMinPathSegments && !addedUrls.has(absoluteUrl)) {
             potentialLinks.push({ url: absoluteUrl, title });
             addedUrls.add(absoluteUrl);
           }
         } catch { /* Ignore invalid URLs */ }
       }
    });
  }

  console.log(`Found ${potentialLinks.length} potential links.`);
  return potentialLinks.slice(0, limit);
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

  let mainContentElement: cheerio.Cheerio<cheerio.Element> | null = null;

  // 1. Try a series of common selectors
  const commonSelectors = [
    'article',
    'main',
    '[role="main"]',
    '.article-body',
    '.story-content',
    '#main-content',
    '#content',
    '.post-content'
  ];

  for (const selector of commonSelectors) {
    const element = $(selector).first();
    if (element.length > 0 && element.find('p').length > 0) {
      mainContentElement = element;
      break;
    }
  }

  // 2. If no selector worked, find the element with the most paragraphs
  if (!mainContentElement) {
    let maxParagraphs = 0;
    let bestElement: cheerio.Cheerio<cheerio.Element> | null = null;
    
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
      .filter(text => text.length > 20) // Filter out short, non-content paragraphs
      .join('\n\n');
  }

  if (!content) {
     console.warn(`Could not extract significant content from ${articleUrl}.`);
     return { title, content: '', imageUrl };
  }

  return { title, content, imageUrl };
}
