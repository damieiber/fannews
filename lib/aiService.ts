import { GoogleGenerativeAI, HarmCategory, HarmBlockThreshold } from '@google/generative-ai';
import { sanitizeHtml } from './sanitize.js';

// Define the structure for the articles we'll be processing
export interface ArticleData {
  url: string;
  title: string;
  content: string;
  sourceName: string;
  teamId: string; // Added teamId
}

// Define the structure for the output of the clustering function
export interface ThemedArticleGroup {
  theme: string;
  articles: ArticleData[];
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
  { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
  { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
  { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
  { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
];

async function generateContentWithGemini(prompt: string, json: boolean = false): Promise<string> {
  if (!genAI) {
    throw new Error('Gemini AI not available. Check API_KEY.');
  }
  const model = genAI.getGenerativeModel({
    model: 'gemini-2.5-flash', // Using a more powerful model for complex tasks
    generationConfig: {
        ...generationConfig,
        responseMimeType: json ? 'application/json' : 'text/plain',
    },
    safetySettings,
  });
  const result = await model.generateContent(prompt);
  return result.response.text();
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

  const articlesInput = articles.map(a => ({ url: a.url, title: a.title, content: a.content.substring(0, 2000) }));

  const prompt = `
    You are a sports news editor for a fan website. Your task is to analyze the following list of news articles and group them by the main event or theme they cover.

    Analyze the provided articles (URL, title, and content snippet) and identify the core underlying news story or event for each one. Some articles might be about the same event (e.g., a specific match, a player transfer, an injury report).

    Group the articles that cover the same main event. For each group, create a short, descriptive theme title (in Spanish) that summarizes the event.

    Provide the output as a JSON array of objects. Each object should have two keys:
    1. "theme": A string with the theme title you created (e.g., "La lesión de Juan Pérez", "River Plate ganó la copa").
    2. "urls": An array of strings, where each string is the URL of an article belonging to that theme.

    Here is the list of articles to process:
    ${JSON.stringify(articlesInput)}

    JSON Output:
  `;

  try {
    const rawJson = await generateContentWithGemini(prompt, true);
    const clusters: { theme: string; urls: string[] }[] = JSON.parse(rawJson);

    // Map the clustered URLs back to the full article data
    const themedGroups: ThemedArticleGroup[] = clusters.map(cluster => ({
      theme: cluster.theme,
      articles: cluster.urls.map(url => articles.find(a => a.url === url)).filter((a): a is ArticleData => !!a),
    }));

    return themedGroups;
  } catch (error) {
    console.error('Error clustering articles by theme:', error);
    return []; // Return empty on error
  }
}

/**
 * Generates a single, consolidated summary in Spanish from a group of articles on the same theme.
 * @param theme The theme of the articles.
 * @param articles The articles belonging to the theme.
 * @returns A promise that resolves to a consolidated summary string.
 */
export async function summarizeThemedArticles(theme: string, articles: ArticleData[]): Promise<string> {
  if (!genAI) {
    console.warn('AI disabled. Returning placeholder summary.');
    return `Este es un resumen de marcador de posición para el tema "${theme}".`;
  }

  const articlesInput = articles.map(a => ({ source: a.sourceName, title: a.title, content: a.content }));

  const prompt = `
    Actúa como un periodista deportivo experto. A continuación, se te proporcionan varios artículos de diferentes fuentes, todos sobre el mismo tema: "${theme}".

    Tu tarea es leer y sintetizar la información de TODOS los artículos para crear un único resumen consolidado, coherente y bien redactado en **castellano**.

    El resumen debe:
    - Ser objetivo, neutral y riguroso, combinando los datos de las distintas fuentes.
    - Tener una longitud de 3 a 5 párrafos.
    - No inventar información que no esté en los textos proporcionados.
    - Estar escrito en un estilo periodístico, formal y objetivo, evitando el lenguaje coloquial.

    Aquí están los artículos para sintetizar:
    ${JSON.stringify(articlesInput)}

    Resumen consolidado en castellano:
  `;

  try {
    const rawSummary = await generateContentWithGemini(prompt);
    return sanitizeHtml(rawSummary);
  } catch (error) {
    console.error(`Error generating summary for theme "${theme}":`, error);
    return `No se pudo generar el resumen para el tema "${theme}" debido a un error.`;
  }
}