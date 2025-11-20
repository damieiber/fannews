'use client';

import { useEffect, useState } from 'react';
import { NewsCard } from '@/components/cards/NewsCard';
import { EfemeridesCard } from '@/components/cards/EfemeridesCard';
import type { FeedItem, GroupedNewsItem } from '@/lib/types';
import Image from 'next/image';

interface Efemeride {
  date: string;
  year: number;
  title: string;
  description: string;
  type: 'match' | 'birth' | 'title' | 'generic';
}

export default function Home() {
  const [items, setItems] = useState<FeedItem[] | null>(null);
  const [todayEfemeride, setTodayEfemeride] = useState<Efemeride | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    // Fetch news
    fetch('/api/feed')
      .then((r) => r.json())
      .then((data) => {
        if (mounted) setItems(data.items ?? []);
      })
      .catch(() => setError('No se pudo cargar el feed.'));

    // Fetch today's efemeride
    const today = new Date();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    const dateStr = `${month}-${day}`;

    fetch(`/api/efemerides?date=${dateStr}`)
      .then((r) => r.json())
      .then((data) => {
        if (mounted && data.efemerides && data.efemerides.length > 0) {
          setTodayEfemeride(data.efemerides[0]);
        }
      })
      .catch((err) => console.error('Error loading efemeride:', err));

    return () => {
      mounted = false;
    };
  }, []);

  const featuredArticle = items && items.length > 0 ? (items[0] as GroupedNewsItem) : null;
  const previewArticles = items && items.length > 1 ? items.slice(1, 3) : [];

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">FanNews</h1>
      <p className="text-lg text-gray-600 dark:text-gray-400 mb-8">
        Tu dosis diaria de noticias deportivas, seleccionadas por IA.
      </p>

      {error && <p className="text-center text-red-600 bg-red-100 dark:bg-red-900/30 p-4 rounded-lg mb-8">{error}</p>}

      {/* Main Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column - News */}
        <div className="lg:col-span-2 space-y-8">
          {/* Featured Article */}
          {featuredArticle && (
            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Noticia Destacada</h2>
              <a
                href={`/news/${featuredArticle.id}`}
                className="block group bg-white dark:bg-gray-900/50 rounded-lg overflow-hidden border border-gray-200 dark:border-gray-800 hover:border-blue-500 dark:hover:border-blue-500 transition-colors duration-300"
              >
                {featuredArticle.imageUrl && (
                  <div className="relative h-64 md:h-80">
                    <Image src={featuredArticle.imageUrl} alt={featuredArticle.title} fill style={{ objectFit: 'cover' }} />
                  </div>
                )}
                <div className="p-6">
                  <h3 className="text-2xl font-bold text-gray-900 dark:text-white leading-tight group-hover:underline">
                    {featuredArticle.title}
                  </h3>
                  <p className="mt-3 text-gray-600 dark:text-gray-400 line-clamp-3">
                    {featuredArticle.shortSummary || featuredArticle.aiSummary}
                  </p>
                </div>
              </a>
            </div>
          )}

          {/* Preview Articles */}
          {previewArticles.length > 0 && (
            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Últimas Noticias</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {previewArticles.map((item) => {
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
                })}
              </div>
              <div className="mt-8 text-center">
                <a
                  href="/feed"
                  className="inline-flex items-center justify-center px-8 py-3 text-base font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-full transition-colors duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                >
                  Ver más noticias
                </a>
              </div>
            </div>
          )}

          {/* Loading State */}
          {!items && !error && (
            <div className="space-y-6">
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 p-6 animate-pulse bg-white/40 dark:bg-gray-900/40">
                <div className="h-64 w-full bg-gray-300 dark:bg-gray-700 rounded-lg mb-4"></div>
                <div className="h-6 w-3/4 bg-gray-300 dark:bg-gray-700 rounded mb-2"></div>
                <div className="h-4 w-full bg-gray-300 dark:bg-gray-700 rounded"></div>
              </div>
            </div>
          )}
        </div>

        {/* Right Column - Efemerides */}
        <div className="lg:col-span-1">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Efemérides del Día</h2>
          {todayEfemeride ? (
            <EfemeridesCard efemeride={todayEfemeride} isToday={true} />
          ) : (
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 p-6 animate-pulse bg-white/40 dark:bg-gray-900/40">
              <div className="h-48 w-full bg-gray-300 dark:bg-gray-700 rounded-lg"></div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
