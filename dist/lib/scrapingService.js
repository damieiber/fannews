import * as cheerio from 'cheerio';
/**
 * Fetches a URL and returns its HTML content as a string.
 * Includes a realistic User-Agent header.
 * @param url The URL to fetch.
 * @returns The HTML content of the page.
 */
async function fetchHtml(url) {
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
export async function getLinksFromSource(sourceUrl, limit = 30, teamKey, keywords) {
    console.log(`Scraping potential links from source: ${sourceUrl}`);
    const html = await fetchHtml(sourceUrl);
    const $ = cheerio.load(html);
    const articleUrls = new Set();
    $('a').each((i, element) => {
        const href = $(element).attr('href');
        if (href) {
            try {
                const absoluteUrl = new URL(href, sourceUrl).toString();
                const isNotFragment = !absoluteUrl.includes('#');
                const isSameOrigin = new URL(absoluteUrl).origin === new URL(sourceUrl).origin;
                // Filter by teamKey relevance
                const isRelevantToTeam = teamKey ?
                    (absoluteUrl.toLowerCase().includes(teamKey.toLowerCase()) || $(element).text().toLowerCase().includes(teamKey.toLowerCase())) :
                    false; // If no teamKey, assume not relevant by default if keywords are present
                // Filter by additional keywords relevance
                const isRelevantByKeywords = (keywords && keywords.length > 0) ?
                    keywords.some(keyword => absoluteUrl.toLowerCase().includes(keyword.toLowerCase()) || $(element).text().toLowerCase().includes(keyword.toLowerCase())) :
                    false; // If no keywords, assume not relevant by default if teamKey is not present
                // A link is relevant if it matches the teamKey OR any of the provided keywords
                const isRelevant = isRelevantToTeam || isRelevantByKeywords;
                if (isNotFragment && isSameOrigin && isRelevant) {
                    articleUrls.add(absoluteUrl);
                }
            }
            catch (e) { /* Ignore invalid URLs */ }
        }
    });
    console.log(`Found ${articleUrls.size} potential links.`);
    return Array.from(articleUrls).slice(0, limit);
}
/**
 * Scrapes an article URL to extract its title and main content.
 * @param articleUrl The URL of the article to process.
 * @returns A promise that resolves to an object containing the title and content.
 */
export async function getContentFromUrl(articleUrl) {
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
