'use client';
// app/page.tsx
import { useEffect, useState } from 'react';
import { NewsCard } from '@/components/cards/NewsCard';
import type { FeedItem, GroupedNewsItem } from '@/lib/types';
import Image from 'next/image';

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
        publishedAt={group.publishedAt}
        isGrouped={true}
        imageUrl={group.imageUrl}
      />
    );
  };

  const featuredArticle = items && items.length > 0 ? (items[0] as GroupedNewsItem) : null;
  const otherArticles = items && items.length > 1 ? items.slice(1) : [];

  return (
    <div className='w-full px-4 sm:px-6 lg:px-8 py-8'>
      <h1 className='text-4xl font-bold text-gray-900 dark:text-white mb-2'>FanNews</h1>
      <p className='text-lg text-gray-600 dark:text-gray-400 mb-8'>Tu dosis diaria de noticias deportivas, seleccionadas por IA.</p>

      {/* Skeleton Loader */}
      {!items && !error && (
        <div>
          {/* Featured Article Skeleton */}
          <div className='rounded-xl border border-gray-200 dark:border-gray-800 p-6 mb-8 animate-pulse bg-white/40 dark:bg-gray-900/40'>
            <div className='grid grid-cols-1 md:grid-cols-2 gap-8'>
              <div className='h-96 w-full bg-gray-300 dark:bg-gray-700 rounded-lg'></div>
              <div className='flex flex-col justify-center'>
                <div className='h-8 w-3/4 bg-gray-300 dark:bg-gray-700 rounded mb-4'></div>
                <div className='h-4 w-full bg-gray-300 dark:bg-gray-700 rounded mb-2'></div>
                <div className='h-4 w-full bg-gray-300 dark:bg-gray-700 rounded mb-2'></div>
                <div className='h-4 w-5/6 bg-gray-300 dark:bg-gray-700 rounded'></div>
              </div>
            </div>
          </div>
          {/* Grid Skeleton */}
          <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'>
            {[...Array(3)].map((_, i) => (
              <div key={i} className='rounded-xl border border-gray-200 dark:border-gray-800 p-4 animate-pulse bg-white/40 dark:bg-gray-900/40'>
                <div className='h-40 w-full bg-gray-300 dark:bg-gray-700 rounded-lg mb-3'></div>
                <div className='h-5 w-3/4 bg-gray-300 dark:bg-gray-700 rounded mb-2'></div>
                <div className='h-4 w-5/6 bg-gray-300 dark:bg-gray-700 rounded'></div>
              </div>
            ))}
          </div>
        </div>
      )}

      {error && <p className='text-center text-red-600 bg-red-100 dark:bg-red-900/30 p-4 rounded-lg'>{error}</p>}

      {items && items.length === 0 && (
        <div className='text-center py-16'>
          <p className='text-xl text-gray-500'>Aún no hay noticias.</p>
          <p className='text-gray-400'>Vuelve a intentarlo en unos minutos, la IA está trabajando.</p>
        </div>
      )}

      {/* Featured Article */}
      {featuredArticle && (
        <div className='mb-12'>
          <a
            href={`/news/${featuredArticle.id}`}
            className='block group bg-white dark:bg-gray-900/50 rounded-lg overflow-hidden border border-gray-200 dark:border-gray-800 hover:border-blue-500 dark:hover:border-blue-500 transition-colors duration-300'
          >
            <div className='grid grid-cols-1 md:grid-cols-2 gap-0'>
              {featuredArticle.imageUrl && (
                <div className='relative h-64 md:h-80'>
                  <Image src={featuredArticle.imageUrl} alt={featuredArticle.title} fill style={{ objectFit: 'cover' }} />
                </div>
              )}
              <div className='p-8 flex flex-col justify-center'>
                <span className='text-sm font-semibold text-blue-600 dark:text-blue-400 mb-2'>Noticia Destacada</span>
                <h2 className='text-3xl font-bold text-gray-900 dark:text-white leading-tight group-hover:underline'>{featuredArticle.title}</h2>
                <p className='mt-4 text-gray-600 dark:text-gray-400 text-lg line-clamp-3'>{featuredArticle.shortSummary || featuredArticle.aiSummary}</p>
              </div>
            </div>
          </a>
        </div>
      )}

      {/* News Grid */}
      {otherArticles.length > 0 && (
        <div>
          <h2 className='text-3xl font-bold text-gray-900 dark:text-white mb-6'>Más Noticias</h2>
          <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8'>{otherArticles.map((item) => renderNewsCard(item as GroupedNewsItem))}</div>
        </div>
      )}
    </div>
  );
}
