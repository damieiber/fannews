'use client';
// app/page.tsx
import { useEffect, useState } from 'react';
import { NewsCard } from '@/components/cards/NewsCard';
import type { FeedItem, GroupedNewsItem } from '@/lib/types';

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

  const renderNewsCard = (item: GroupedNewsItem) => {
    const group = item as GroupedNewsItem;
    return (
      <NewsCard
        key={item.id}
        id={group.id}
        title={group.title}
        aiSummary={group.aiSummary}
        shortSummary={group.shortSummary} // Pass the new short summary
        sourceName={group.articles.length > 1 ? 'Varias fuentes' : group.articles[0]?.source.name ?? 'Fuente desconocida'}
        publishedAt={new Date(group.publishedAt).toLocaleString()}
        isGrouped={true}
        groupCount={group.articles.length}
      />
    );
  };

  return (
    <div className='space-y-6'>
      <h2 className='text-2xl font-bold text-gray-800 dark:text-gray-200 mb-4'>Últimas Noticias</h2>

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

      {items && items.length > 0 && (
        <div className="grid gap-4">
          {items.map(item => renderNewsCard(item as GroupedNewsItem))}
        </div>
      )}
    </div>
  );
}
