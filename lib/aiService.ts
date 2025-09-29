import { GoogleGenerativeAI, HarmCategory, HarmBlockThreshold } from '@google/generative-ai';
import { sanitizeHtml } from './sanitize';
import { FeedItem, NewsItem } from './types';
import { buildMockFeed } from './mockFeed';

const API_KEY = process.env.GOOGLE_AI_API_KEY;

let genAI: GoogleGenerativeAI | null = null;

if (API_KEY) {
  genAI = new GoogleGenerativeAI(API_KEY);
} else {
  console.warn('Google AI API key not found. Using mock data. Functionality will be limited.');
}

export function getGoogleGenerativeAI() {
  return genAI;
}

const generationConfig = {
  temperature: 0.9,
  topK: 1,
  topP: 1,
  maxOutputTokens: 2048,
};

const safetySettings = [
  {
    category: HarmCategory.HARM_CATEGORY_HARASSMENT,
    threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
  },
];

async function generateContentWithGemini(prompt: string): Promise<string> {
  if (!genAI) {
    throw new Error('Gemini AI not available. Check API_KEY.');
  }
  const model = genAI.getGenerativeModel({
    model: 'gemini-2.5-flash',
    generationConfig,
    safetySettings,
  });
  const result = await model.generateContent(prompt);
  return result.response.text();
}

export async function extractNewsDataFromHtml(html: string): Promise<Partial<NewsItem>> {
  // AI is disabled, returning placeholder data
  console.warn('AI is disabled for news extraction. Returning placeholder data.');
  return {
    title: 'Título de Noticia de Prueba (AI Desactivada)',
    aiSummary: 'Este es un resumen de prueba porque la IA está desactivada. El contenido real se extraería con IA.',
    // source: 'Fuente de Prueba',
  };
}

async function getSummary(title: string, existingContent: string = ''): Promise<string> {
  // AI is disabled, returning existing content or title as fallback.
  console.warn('AI is disabled for summary generation. Returning existing content or title.');
  return existingContent || title;
}

async function getCategory(title: string): Promise<string> {
  // AI is disabled, returning 'General' as fallback.
  console.warn("AI is disabled for category generation. Returning 'General'.");
  return 'General'; // Fallback
}

export async function getEnhancedFeed(feed: FeedItem[]): Promise<FeedItem[]> {
  // AI is disabled, returning the feed as is.
  console.warn('AI is disabled for feed enhancement. Returning feed without AI processing.');
  return feed;
}

export async function generateEphemerisDetail(title: string, date: string): Promise<string> {
  // AI is disabled, returning fallback string
  console.warn('AI is disabled for ephemeris detail generation. Returning fallback string.');
  return `Detalle de efeméride de prueba para: ${title} en la fecha ${date} (IA Desactivada).`;
}
