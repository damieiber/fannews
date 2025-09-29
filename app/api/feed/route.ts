import { NextResponse } from 'next/server';
import { buildMockFeed } from '@/lib/mockFeed';
import { generateEphemerisDetail } from '@/lib/aiService';
import type { FeedItem, NewsItem, EphemerisItem } from '@/lib/types';
import { promises as fs } from 'fs';
import path from 'path';

const dataPath = path.join(process.cwd(), 'lib', 'data.json');

async function readNewsData(): Promise<NewsItem[]> {
  try {
    const fileContent = await fs.readFile(dataPath, 'utf-8');
    return JSON.parse(fileContent);
  } catch (error) {
    if (error.code === 'ENOENT') {
      return []; // Si no hay noticias, devuelve un array vacío
    }
    console.error('Error reading news data:', error);
    return []; // Devuelve vacío en caso de otros errores
  }
}

export async function GET() {
  try {
    console.log('🚀 Building feed with AI-powered content...');

    // 1. Cargar noticias reales desde data.json
    const realNews = await readNewsData();

    // 2. Cargar items que no son noticias desde el mock (e.g., efemérides, foto del día)
    const mockItems = buildMockFeed();
    const otherItems = mockItems.filter((item) => item.type !== 'news' && item.type !== 'news_group');

    const feedItems: FeedItem[] = [...realNews, ...otherItems];

    // 3. Procesar y mejorar items con IA (ej: efemérides)
    const processedFeed = await Promise.all(
      feedItems.map(async (item) => {
        if (item.type === 'ephemeris') {
          console.log('🤖 Generating AI content for ephemeris:', item.title);
          try {
            const aiDetail = await generateEphemerisDetail(item.title, '1996-06-26');
            return { ...item, detail: aiDetail };
          } catch (error) {
            console.error('Error generating AI content for ephemeris:', error);
            return item; // Fallback al item original
          }
        }
        return item;
      })
    );

    // 4. Ordenar el feed por fecha de creación descendente
    processedFeed.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    console.log(`✅ Feed built successfully with ${processedFeed.length} items`);
    return NextResponse.json({ items: processedFeed });
  } catch (error) {
    console.error('Error building feed:', error);

    // Fallback a los datos mock si todo lo demás falla
    console.log('Falling back to mock data');
    return NextResponse.json({ items: buildMockFeed() });
  }
}
