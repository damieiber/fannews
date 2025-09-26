'use client';
// app/page.tsx
import { useEffect, useState } from 'react';
import { NewsCard } from '@/components/cards/NewsCard';
import { EphemerisCard } from '@/components/cards/EphemerisCard';
import { PhotoOfDayCard } from '@/components/cards/PhotoOfDayCard';
import type { FeedItem, NewsItem, GroupedNewsItem, EphemerisItem, PhotoOfDayItem } from '@/lib/types';

export default function Home() {
  const [items, setItems] = useState<FeedItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    fetch('/api/feed')
      .then((r) => r.json())
      .then((data) => {
        if (mounted) setItems(data.items ?? []);
      })
      .catch(() => setError('No se pudo cargar el feed.'));
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <div className='space-y-6'>
      <h2 className='text-2xl font-bold text-gray-800 dark:text-gray-200 mb-4'>Últimas Noticias (Feed Principal)</h2>

      {!items && !error && (
        <div className='grid gap-4'>
          {[...Array(4)].map((_, i) => (
            <div key={i} className='rounded-xl border border-gray-200 dark:border-gray-800 p-4 animate-pulse bg-white/40 dark:bg-gray-900/40'>
              <div className='h-4 w-32 bg-gray-200 dark:bg-gray-800 rounded mb-3' />
              <div className='h-5 w-3/4 bg-gray-200 dark:bg-gray-800 rounded mb-2' />
              <div className='h-4 w-5/6 bg-gray-200 dark:bg-gray-800 rounded mb-6' />
              <div className='h-3 w-24 bg-gray-200 dark:bg-gray-800 rounded' />
            </div>
          ))}
        </div>
      )}
      {error && <p className='text-sm text-red-600'>{error}</p>}
      {items && items.length === 0 && <p className='text-sm text-gray-500'>Aún no hay noticias. Vuelve a intentarlo en unos minutos.</p>}

      {items &&
        items.map((item) => {
          if (item.type === 'ephemeris') {
            const eph = item as EphemerisItem;
            return <EphemerisCard key={item.id} id={eph.id} title={eph.title} shortSummary={eph.shortSummary} />;
          }
          if (item.type === 'photo_of_day') {
            const ph = item as PhotoOfDayItem;
            return <PhotoOfDayCard key={item.id} imageUrl={ph.imageUrl} caption={ph.caption} originalPostUrl={ph.originalPostUrl} />;
          }
          if (item.type === 'news_group') {
            const group = item as GroupedNewsItem;
            return (
              <NewsCard
                key={item.id}
                id={group.id}
                title={group.title}
                aiSummary={group.aiSummary}
                sourceName={group.articles[0]?.source.name ?? 'Varias fuentes'}
                publishedAt={new Date(group.createdAt).toLocaleString()}
                isGrouped={true}
                groupCount={group.totalSources}
                isFeatured={group.featuredArticleId === group.articles[0]?.id}
              />
            );
          }
          const news = item as NewsItem;
          return (
            <NewsCard
              key={item.id}
              id={news.id}
              title={news.title}
              aiSummary={news.aiSummary}
              sourceName={news.source.name}
              publishedAt={new Date(news.publishedAt).toLocaleString()}
              isGrouped={false}
            />
          );
        })}
    </div>
  );
}
