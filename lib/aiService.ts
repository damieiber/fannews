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
  const prompt = `
    Eres un experto en análisis de contenido web y estructuración de datos.
    Analiza el siguiente contenido HTML de una noticia y extrae la información en formato JSON.
    El JSON debe tener la siguiente estructura: { "title": "...", "summary": "...", "imageUrl": "...", "source": "..." }.

    - title: El título principal de la noticia.
    - summary: Un resumen de 2 o 3 frases del contenido principal.
    - imageUrl: La URL de la imagen principal del artículo. Debe ser una URL absoluta.
    - source: El nombre del medio o sitio web (ej: "Diario Olé", "TyC Sports").

    HTML:
    """
    ${html}
    """

    JSON:
  `;

  try {
    const jsonString = await generateContentWithGemini(prompt);
    // Limpia el string de respuesta de Gemini, quitando los ```json y ```
    const cleanedJsonString = jsonString.replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(cleanedJsonString);
    return {
      title: parsed.title,
      aiSummary: parsed.summary,
      // imageUrl: parsed.imageUrl, // imageUrl is not a direct property of NewsItem in types.ts
      source: parsed.source,
    };
  } catch (error) {
    console.error('Error parsing JSON from Gemini:', error);
    // Devuelve un objeto vacío si hay un error para no bloquear el proceso
    return {};
  }
}

async function getSummary(title: string, existingContent: string = ''): Promise<string> {
  const prompt = `Eres un periodista deportivo experto en fútbol argentino, especializado en River Plate. Resume la siguiente noticia en un máximo de 3 frases cortas, manteniendo un tono neutro y objetivo. Noticia: "${title}". Contenido adicional: "${existingContent}"`;
  try {
    const summary = await generateContentWithGemini(prompt);
    return sanitizeHtml(summary);
  } catch (error) {
    console.error('Error generating summary with Gemini:', error);
    return existingContent || title; // Fallback
  }
}

async function getCategory(title: string): Promise<string> {
  const prompt = `Eres un experto en clasificación de noticias de fútbol. Categoriza la siguiente noticia en una de estas opciones: "Fichajes", "Partido", "Entrenamiento", "Institucional", "Ex-River". Noticia: "${title}"`;
  try {
    const category = await generateContentWithGemini(prompt);
    return sanitizeHtml(category.trim());
  } catch (error) {
    console.error('Error generating category with Gemini:', error);
    return 'General'; // Fallback
  }
}

export async function getEnhancedFeed(feed: FeedItem[]): Promise<FeedItem[]> {
  if (!genAI) {
    console.warn('AI Service not available. Returning mock feed.');
    return buildMockFeed();
  }

  const enhancedNews: NewsItem[] = await Promise.all(
    feed
      .filter((item): item is NewsItem => item.type === 'news')
      .map(async (newsItem: NewsItem) => {
        const [aiSummary, category] = await Promise.all([getSummary(newsItem.title, newsItem.aiSummary), getCategory(newsItem.title)]);
        return { ...newsItem, aiSummary, category };
      })
  );

  return enhancedNews;
}

export async function generateEphemerisDetail(title: string, date: string): Promise<string> {
  const prompt = `Eres un experto en efemérides deportivas. Genera un detalle conciso y relevante (máximo 4-5 frases) sobre la efeméride "${title}" ocurrida en la fecha "${date}". Enfócate en los aspectos más importantes y el impacto del evento.`;
  try {
    const detail = await generateContentWithGemini(prompt);
    return sanitizeHtml(detail);
  } catch (error) {
    console.error('Error generating ephemeris detail with Gemini:', error);
    return `No se pudo generar el detalle para la efeméride: ${title} en la fecha ${date}.`; // Fallback
  }
}
