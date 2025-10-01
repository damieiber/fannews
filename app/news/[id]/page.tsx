import { notFound } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import Link from 'next/link'; // Import Link for navigation
import { ChevronLeft } from 'lucide-react'; // Import icon
import type { FeedItem, NewsItem, GroupedNewsItem } from '@/lib/types';

async function getFeedItem(id: string): Promise<NewsItem | GroupedNewsItem | undefined> {
  try {
    const response = await fetch(`http://localhost:3000/api/feed?id=${id}`, { cache: 'no-store' });
    if (!response.ok) {
      console.error('Failed to fetch feed', response.status, response.statusText);
      return undefined;
    }
    const data = await response.json();
    const items: FeedItem[] = data.items || [];
    return items.find(item => (item.type === 'news' || item.type === 'news_group') && item.id === id) as NewsItem | GroupedNewsItem | undefined;
  } catch (error) {
    console.error('Error fetching feed item:', error);
    return undefined;
  }
}

export default async function NewsDetail({ params }: { params: { id: string } }) {
  const { id } = params;
  const found = await getFeedItem(id);
  if (!found) return notFound();

  return (
    <div className='space-y-6'>
      <Link href='/' className='inline-flex items-center text-red-600 hover:text-red-700 transition-colors mb-4'>
        <ChevronLeft className='h-5 w-5 mr-1' /> Volver al Feed
      </Link>

      {found.type === 'news_group' ? (
        // Grouped News Item rendering
        <Card>
          <CardHeader>
            <CardTitle className='text-2xl font-bold'>{found.title}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className='text-base mb-4'>{found.aiSummary}</p>
            <h3 className='font-semibold mt-4 mb-2'>Fuente(s)</h3>
            <div className='space-y-3'>
              {(found as GroupedNewsItem).articles.map((article, index) => (
                <div key={article.id} className='border rounded p-3'>
                  {index === 0 && <div className='text-sm mb-1'>⭐ Artículo destacado</div>}
                  <div className='font-medium'>{article.title}</div>
                  <div className='text-xs text-gray-500'>{article.source.name}</div>
                  <a className='text-red-600' href={article.originalUrl} target='_blank' rel='noopener noreferrer'>
                    Leer artículo completo →
                  </a>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      ) : (
        // Single News Item rendering
        <Card>
          <CardHeader>
            <CardTitle className='text-2xl font-bold'>{found.title}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className='text-base mb-4'>{found.aiSummary}</p>
            <div className='text-sm text-gray-500 mb-2'>Fuente: {(found as NewsItem).source.name}</div>
            <a className='text-red-600' href={(found as NewsItem).originalUrl} target='_blank' rel='noopener noreferrer'>
              Leer artículo completo →
            </a>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
