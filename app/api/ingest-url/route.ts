import { NextResponse } from 'next/server';
import { NewsItem } from '@/lib/types';
import { extractNewsDataFromHtml } from '@/lib/aiService';
import { promises as fs } from 'fs';
import path from 'path';

// This is the same data handling logic from the file I just deleted.
const dataPath = path.join(process.cwd(), 'lib', 'data.json');

async function readData(): Promise<NewsItem[]> {
  try {
    const fileContent = await fs.readFile(dataPath, 'utf-8');
    if (!fileContent.trim() || fileContent.trim() === '[]') {
      return [];
    }
    return JSON.parse(fileContent);
  } catch (error) {
    if (error.code === 'ENOENT') {
      return [];
    }
    console.error('Error reading data.json:', error);
    throw error;
  }
}

async function writeData(data: NewsItem[]): Promise<void> {
  try {
    await fs.writeFile(dataPath, JSON.stringify(data, null, 2), 'utf-8');
  } catch (error) {
    console.error('Error writing to data.json:', error);
    throw error;
  }
}


export async function POST(request: Request) {
  try {
    const { url } = await request.json();
    if (!url) {
      return NextResponse.json({ message: 'URL is required' }, { status: 400 });
    }

    console.log(`Ingesting URL: ${url}`);

    // 1. Fetch HTML from the URL
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
      },
    });
    if (!response.ok) {
      throw new Error(`Failed to fetch URL: ${response.statusText}`);
    }
    const html = await response.text();

    // 2. Extract data using AI
    const extractedData = await extractNewsDataFromHtml(html);

    if (!extractedData.title || !extractedData.summary) {
      throw new Error('Failed to extract data from HTML.');
    }

    // 3. Read existing data and add the new item
    const existingNews = await readData();
    const existingUrls = new Set(existingNews.map((item) => item.originalUrl));

    if (existingUrls.has(url)) {
      return NextResponse.json({ message: 'URL already ingested' });
    }

    const newItem: NewsItem = {
      id: url,
      type: 'news',
      teamKey: 'river-plate',
      createdAt: new Date().toISOString(),
      title: extractedData.title,
      aiSummary: extractedData.summary,
      source: {
        id: new URL(url).hostname.replace(/\./g, '-'),
        name: extractedData.source || new URL(url).hostname,
      },
      publishedAt: new Date().toISOString(),
      originalUrl: url,
    };

    const combinedNews = [...existingNews, newItem];
    await writeData(combinedNews);

    return NextResponse.json({ message: `Successfully ingested ${url}`, item: newItem });

  } catch (error) {
    console.error('Ingest failed:', error);
    const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
    return NextResponse.json({ message: 'Ingest failed', error: errorMessage }, { status: 500 });
  }
}
