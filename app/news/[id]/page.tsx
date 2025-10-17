import { notFound } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';
import { getThemedArticleWithOriginals } from '@/lib/supabaseService';
import Image from 'next/image';

interface OriginalArticleLink {
  id: string;
  title: string;
  source_name: string;
  url: string;
}

export default async function NewsDetail({ params }: { params: { id: string } }) {
  // In Next.js 15+, `params` is a promise and must be awaited.
  const { id } = await params;
  const article = await getThemedArticleWithOriginals(id);

  if (!article) {
    return notFound();
  }

  return (
    <div className='space-y-6'>
      <Link href='/' className='inline-flex items-center text-red-600 hover:text-red-700 transition-colors mb-4'>
        <ChevronLeft className='h-5 w-5 mr-1' /> Volver al Feed
      </Link>

      {article.image_url && (
        <div className="relative w-full h-64 md:h-96 rounded-lg overflow-hidden shadow-lg mb-6">
          <Image
            src={article.image_url}
            alt={`Imagen para la noticia: ${article.title}`}
            fill
            style={{ objectFit: 'cover' }}
            priority // Prioritize loading this image as it's the LCP
          />
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className='text-2xl font-bold'>{article.title}</CardTitle>
        </CardHeader>
        <CardContent>
          <p className='text-base mb-4 whitespace-pre-line'>{article.summary}</p>
          <h3 className='font-semibold mt-6 mb-3'>Fuentes Originales</h3>
          <div className='space-y-3'>
            {article.original_article_links.map((link: OriginalArticleLink) => (
              <div key={link.id} className='border rounded-lg p-3 hover:bg-gray-50 transition-colors'>
                <div className='font-medium'>{link.title}</div>
                <div className='text-xs text-gray-500 mb-1'>{link.source_name}</div>
                <a className='text-red-600 text-sm' href={link.url} target='_blank' rel='noopener noreferrer'>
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