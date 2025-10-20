import { GoogleGenerativeAI, HarmCategory, HarmBlockThreshold } from '@google/generative-ai';
import { sanitizeHtml } from './sanitize';

// Define the structure for the articles we'll be processing
export interface ArticleData {
  url: string;
  title: string;
  content: string;
  sourceName: string;
  teamId: string; // Added teamId
  imageUrl?: string | null; 
}

// Define the structure for the output of the clustering function
export interface ThemedArticleGroup {
  theme: string;
  articles: ArticleData[];
  imageUrl?: string | null;
}

const API_KEY = process.env.GOOGLE_AI_API_KEY;

let genAI: GoogleGenerativeAI | null = null;

if (API_KEY) {
  genAI = new GoogleGenerativeAI(API_KEY);
} else {
  console.warn('Google AI API key not found. AI functionality will be disabled.');
}

const generationConfig = {
  // temperature: 0.7, // A bit more creative for summarization
  // topK: 1,
  // topP: 1,
  // maxOutputTokens: 4096,
};

const safetySettings = [
  { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH },
  { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH },
  { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH },
  { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH },
];

const MAX_RETRIES = 3;
const RETRY_DELAY = 5000; // 5 seconds

function hasStatus(error: unknown): error is { status: number } {
  return typeof error === 'object' && error !== null && 'status' in error && typeof (error as { status: unknown }).status === 'number';
}

async function generateContentWithGemini(prompt: string, json: boolean = false): Promise<string> {
  if (!genAI) {
    throw new Error('Gemini AI not available. Check API_KEY.');
  }

  const model = genAI.getGenerativeModel({
    model: 'gemini-flash-latest',
    generationConfig: {
      ...generationConfig,
      responseMimeType: json ? 'application/json' : 'text/plain',
    },
    safetySettings,
  });

  let lastError: unknown = null;

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const result = await model.generateContent(prompt);
      return result.response.text();
    } catch (error: unknown) {
      lastError = error;
      console.error('Detailed error:', error); // Log the full error object
      let errorMessage = 'Unknown error';
      if (error instanceof Error) {
        errorMessage = error.message;
      }

      // Check if the error is a 503 Service Unavailable or a fetch failure
      if ((hasStatus(error) && error.status === 503) || (error instanceof TypeError && errorMessage.includes('fetch failed'))) {
        console.warn(`Attempt ${attempt} failed with error: ${errorMessage}. Retrying in ${RETRY_DELAY / 1000}s...`);
        await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY));
      } else {
        // For other errors, don't retry
        throw error;
      }
    }
  }

  // If all retries failed
  console.error('All retries failed.');
  throw lastError;
}

/**
 * Takes a list of articles and groups them by common themes using an AI model.
 * @param articles An array of article data objects.
 * @returns A promise that resolves to an array of themed article groups.
 */
export async function clusterArticlesByTheme(articles: ArticleData[]): Promise<ThemedArticleGroup[]> {
  if (!genAI) {
    console.warn('AI disabled. Returning empty array for clustering.');
    return [];
  }

  const articlesInput = articles.map((a) => ({ url: a.url, title: a.title, content: a.content.substring(0, 2000) }));

  const prompt = `
    Task: Group the provided news articles by a highly specific, shared theme. 

    Rules:
    1.  **Strict Grouping:** Only group articles that cover the exact same event, protagonist, or central news story. (e.g., multiple reports on a specific player's injury).
    2.  **No Broad Themes:** Do not group articles on loosely related topics (e.g., a transfer rumor and a player injury are different themes).
    3.  **Ignore Generic Pages:** Do not group articles with generic titles like "Últimas noticias", "Home", or similar non-descriptive titles. These are likely section fronts, not actual articles.
    4.  **Fallback Category:** If an article does not share a specific theme with at least one other, assign it the theme "Noticias Varias".
    5.  **Theme Title:** Create a short, descriptive theme title in Spanish for each group.

    Output Format: 
    Return a valid JSON array of objects. Each object must have two keys:
    1. "theme": The Spanish theme title.
    2. "urls": An array of URL strings for that theme.

    Articles to Process:
    ${JSON.stringify(articlesInput)}

    JSON Output:
  `;

  try {
    const rawJson = await generateContentWithGemini(prompt, true);
    const clusters: { theme: string; urls: string[] }[] = JSON.parse(rawJson);

    // Map the clustered URLs back to the full article data
    const themedGroups: ThemedArticleGroup[] = clusters.map((cluster) => ({
      theme: cluster.theme,
      articles: cluster.urls.map((url) => articles.find((a) => a.url === url)).filter((a): a is ArticleData => !!a),
    }));

    // Assign the first available and valid image URL to the themed group
    themedGroups.forEach(group => {
      const firstArticleWithValidImage = group.articles.find(article => {
        if (!article.imageUrl) return false;
        const lowercasedUrl = article.imageUrl.toLowerCase();
        // Filter out common logo, icon, or placeholder names
        return !lowercasedUrl.includes('logo') && 
               !lowercasedUrl.includes('favicon') && 
               !lowercasedUrl.includes('icon') && 
               !lowercasedUrl.includes('placeholder') &&
               !lowercasedUrl.includes('default');
      });

      if (firstArticleWithValidImage) {
        group.imageUrl = firstArticleWithValidImage.imageUrl;
      }
    });

    return themedGroups;
  } catch (error) {
    console.error('Error clustering articles by theme:', error);
    return []; // Return empty on error
  }
}

/**
 * Filters a list of potential article links to keep only those relevant to a specific team, based on their titles.
 * @param links An array of objects, each with a URL and a title.
 * @param teamName The name of the team.
 * @returns A promise that resolves to a filtered array of relevant URLs.
 */
export async function filterRelevantLinks(links: { url: string; title: string }[], teamName: string): Promise<string[]> {
  if (!genAI) {
    console.warn('AI disabled. Assuming all links are relevant.');
    return links.map(link => link.url);
  }

  if (links.length === 0) {
    return [];
  }

  const prompt = `
    Task: From the following list of links, identify which ones are relevant to the team "${teamName}".

    A link is relevant if its title is primarily about the team "${teamName}", its players, matches, or official news.
    Ignore links with generic titles (e.g., "Home", "Deportes", "Últimas noticias") or titles about other topics.

    Links to evaluate:
    ${JSON.stringify(links)}

    Output Format:
    Return a valid JSON object with a single key "relevantUrls", which is an array of URL strings for the links that are relevant.

    JSON Output:
  `;

  try {
    const rawJson = await generateContentWithGemini(prompt, true);
    const { relevantUrls }: { relevantUrls: string[] } = JSON.parse(rawJson);
    return relevantUrls;
  } catch (error) {
    console.error('Error filtering links for relevance:', error);
    return []; // Return empty on error
  }
}

/**
 * Filters a list of articles to keep only those relevant to a specific team.
 * @param articles An array of article data objects.
 * @param teamName The name of the team.
 * @param teamKeywords Additional keywords for the team.
 * @returns A promise that resolves to a filtered array of relevant article data objects.
 */
export async function filterRelevantArticles(articles: ArticleData[], teamName: string, teamKeywords: string[]): Promise<ArticleData[]> {
  if (!genAI) {
    console.warn('AI disabled. Assuming all articles are relevant.');
    return articles; // Return all articles if AI is not available
  }

  if (articles.length === 0) {
    return [];
  }

  const articlesInput = articles.map((a) => ({ url: a.url, title: a.title, content: a.content.substring(0, 1000) }));

  const prompt = `
    Task: Identify which of the following articles are relevant to the team "${teamName}".

    An article is relevant if its content is primarily about the team "${teamName}", its players, matches, or official news.
    General sports news, betting odds, or articles where the team is only mentioned in passing are NOT relevant.

    Evaluate the relevance based on the provided 'content' for each article.

    Team Keywords: ${teamKeywords.join(', ')}

    Articles to evaluate:
    ${JSON.stringify(articlesInput)}

    Output Format:
    Return a valid JSON object with a single key "relevantUrls", which is an array of URL strings for the articles that are relevant.

    JSON Output:
  `;

  try {
    const rawJson = await generateContentWithGemini(prompt, true);
    const { relevantUrls }: { relevantUrls: string[] } = JSON.parse(rawJson);

    // Filter the original articles array based on the relevant URLs
    const relevantArticles = articles.filter((a) => relevantUrls.includes(a.url));

    return relevantArticles;
  } catch (error) {
    console.error('Error filtering articles for relevance:', error);
    return []; // Return empty on error
  }
}

/**
 * Generates a single, consolidated summary in Spanish from a group of articles on the same theme.
 * @param theme The theme of the articles.
 * @param articles The articles belonging to the theme.
 * @returns A promise that resolves to a consolidated summary string.
 */
export async function summarizeThemedArticles(theme: string, articles: ArticleData[]): Promise<{ shortSummary: string; fullSummary: string }> {
  if (!genAI) {
    console.warn('AI disabled. Returning placeholder summary.');
    return {
      shortSummary: `Este es un resumen corto para el tema "${theme}".`,
      fullSummary: `Este es un resumen de marcador de posición para el tema "${theme}".`,
    };
  }

  const articlesInput = articles.map((a) => ({ source: a.sourceName, title: a.title, content: a.content }));

  const prompt = `
    Actúa como un periodista deportivo experto. A continuación, se te proporcionan varios artículos de diferentes fuentes, todos sobre el mismo tema: "${theme}".

    Tu tarea es leer y sintetizar la información de TODOS los artículos para crear dos resúmenes en castellano y devolverlos en formato JSON.

    1.  **fullSummary**: Un resumen consolidado, coherente y bien redactado. Debe ser objetivo, tener de 3 a 5 párrafos y combinar la información de todas las fuentes sin inventar datos.
    2.  **shortSummary**: Un resumen de vista previa, mucho más corto. Debe consistir en una "bajada" (una frase introductoria potente) y un máximo de 2 párrafos cortos.

    El formato de salida debe ser un objeto JSON con las claves "fullSummary" y "shortSummary".

    Aquí están los artículos para sintetizar:
    ${JSON.stringify(articlesInput)}

    JSON Output:
  `;

  try {
    const rawJson = await generateContentWithGemini(prompt, true);
    // Basic cleanup to find the JSON object
    const startIndex = rawJson.indexOf('{');
    const endIndex = rawJson.lastIndexOf('}');
    const jsonString = rawJson.substring(startIndex, endIndex + 1);

    const summaries = JSON.parse(jsonString);

    // Sanitize the output
    summaries.fullSummary = sanitizeHtml(summaries.fullSummary || '');
    summaries.shortSummary = sanitizeHtml(summaries.shortSummary || '');

    return summaries;
  } catch (error) {
    console.error(`Error generating summary for theme "${theme}":`, error);
    return {
      shortSummary: `No se pudo generar el resumen corto para el tema "${theme}".`,
      fullSummary: `No se pudo generar el resumen para el tema "${theme}" debido a un error.`,
    };
  }
}

/**
 * Generates a vector embedding for a given text.
 * @param text The text to generate an embedding for.
 * @returns A promise that resolves to an array of numbers representing the embedding.
 */
export async function generateEmbedding(text: string): Promise<number[]> {
  if (!genAI) {
    throw new Error('Gemini AI not available. Check API_KEY.');
  }

  const model = genAI.getGenerativeModel({ model: 'text-embedding-004' });

  let lastError: unknown = null;

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const result = await model.embedContent(text);
      return result.embedding.values;
    } catch (error: unknown) {
      lastError = error;
      let errorMessage = 'Unknown error';
      if (error instanceof Error) {
        errorMessage = error.message;
      }

      if ((hasStatus(error) && error.status === 503) || (error instanceof TypeError && errorMessage.includes('fetch failed'))) {
        console.warn(`Embedding attempt ${attempt} failed with error: ${errorMessage}. Retrying in ${RETRY_DELAY / 1000}s...`);
        await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY));
      } else {
        throw error; // Don't retry on other errors
      }
    }
  }

  console.error('All embedding retries failed.');
  throw lastError;
}
