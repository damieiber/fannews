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
    <div className="w-full px-4 sm:px-6 lg:px-8 py-4">
      <div className="mb-8 border-b border-border pb-4">
        <h1 className="text-4xl font-black text-foreground uppercase tracking-tighter mb-2">
          Feed de Noticias
        </h1>
        <p className="text-lg text-muted-foreground font-medium">
          Todas las noticias de River Plate en un solo lugar
        </p>
      </div>

      {/* Skeleton Loader */}
      {!items && !error && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="rounded-xl border border-border p-0 overflow-hidden animate-pulse bg-card h-96">
              <div className="h-48 w-full bg-muted"></div>
              <div className="p-4 space-y-3">
                <div className="h-6 w-3/4 bg-muted rounded"></div>
                <div className="h-4 w-full bg-muted rounded"></div>
                <div className="h-4 w-2/3 bg-muted rounded"></div>
              </div>
            </div>
          ))}
        </div>
      )}

      {error && <p className="text-center text-red-600 bg-red-100 dark:bg-red-900/30 p-4 rounded-lg">{error}</p>}

      {items && items.length === 0 && (
        <div className="text-center py-16">
          <p className="text-xl text-muted-foreground font-medium">Aún no hay noticias.</p>
          <p className="text-muted-foreground/80">Vuelve a intentarlo en unos minutos, la IA está trabajando.</p>
        </div>
      )}

      {/* News Grid */}
      {items && items.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((item) => renderNewsCard(item as GroupedNewsItem))}
        </div>
      )}
    </div>
  );
}
