import { notFound } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { findNewsOrGroupById } from '@/lib/mockFeed';

export default async function NewsDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const found = findNewsOrGroupById(id);
  if (!found) return notFound();

  if (found.type === 'news_group') {
    const group = found;
    const featured = group.articles.find((a) => a.id === group.featuredArticleId) ?? group.articles[0];
    return (
      <div className='space-y-6'>
        <Card>
          <CardHeader>
            <CardTitle className='text-2xl font-bold'>{group.title}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className='text-base mb-4'>{group.aiSummary}</p>
            <h3 className='font-semibold mt-4 mb-2'>Fuente(s)</h3>
            <div className='space-y-3'>
              <div className='border rounded p-3'>
                <div className='text-sm mb-1'>⭐ Artículo destacado</div>
                <div className='font-medium'>{featured.title}</div>
                <div className='text-xs text-gray-500'>{featured.source.name}</div>
                <a className='text-red-600' href={featured.originalUrl} target='_blank' rel='noopener noreferrer'>
                  Leer artículo completo →
                </a>
              </div>
              {group.articles
                .filter((a) => a.id !== featured.id)
                .map((a) => (
                  <div key={a.id} className='border rounded p-3'>
                    <div className='font-medium'>{a.title}</div>
                    <div className='text-xs text-gray-500'>{a.source.name}</div>
                    <a className='text-red-600' href={a.originalUrl} target='_blank' rel='noopener noreferrer'>
                      Leer artículo completo →
                    </a>
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const news = found;
  return (
    <div className='space-y-6'>
      <Card>
        <CardHeader>
          <CardTitle className='text-2xl font-bold'>{news.title}</CardTitle>
        </CardHeader>
        <CardContent>
          <p className='text-base mb-4'>{news.aiSummary}</p>
          <div className='text-sm text-gray-500 mb-2'>Fuente: {news.source.name}</div>
          <a className='text-red-600' href={news.originalUrl} target='_blank' rel='noopener noreferrer'>
            Leer artículo completo →
          </a>
        </CardContent>
      </Card>
    </div>
  );
}
