'use client';

import { useEffect, useState } from 'react';
import { NewsCard } from '@/components/cards/NewsCard';
import type { FeedItem, GroupedNewsItem } from '@/lib/types';

export default function FeedPage() {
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
        shortSummary={group.shortSummary}
        sourceName={group.articles.length > 1 ? 'Varias fuentes' : group.articles[0]?.source.name ?? 'Fuente desconocida'}
        publishedAt={group.publishedAt}
        isGrouped={true}
        imageUrl={group.imageUrl}
      />
    );
  };

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">Feed de Noticias</h1>
      <p className="text-lg text-gray-600 dark:text-gray-400 mb-8">Todas las noticias de River Plate</p>

      {/* Skeleton Loader */}
      {!items && !error && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="rounded-xl border border-gray-200 dark:border-gray-800 p-4 animate-pulse bg-white/40 dark:bg-gray-900/40">
              <div className="h-40 w-full bg-gray-300 dark:bg-gray-700 rounded-lg mb-3"></div>
              <div className="h-5 w-3/4 bg-gray-300 dark:bg-gray-700 rounded mb-2"></div>
              <div className="h-4 w-5/6 bg-gray-300 dark:bg-gray-700 rounded"></div>
            </div>
          ))}
        </div>
      )}

      {error && <p className="text-center text-red-600 bg-red-100 dark:bg-red-900/30 p-4 rounded-lg">{error}</p>}

      {items && items.length === 0 && (
        <div className="text-center py-16">
          <p className="text-xl text-gray-500">Aún no hay noticias.</p>
          <p className="text-gray-400">Vuelve a intentarlo en unos minutos, la IA está trabajando.</p>
        </div>
      )}

      {/* News Grid */}
      {items && items.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {items.map((item) => renderNewsCard(item as GroupedNewsItem))}
        </div>
      )}
    </div>
  );
}
