import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Link, Clock, Users } from 'lucide-react';
import LinkNext from 'next/link';
import Image from 'next/image';

// Definición de Tipos (Usaremos la estructura de la base de datos más adelante)
interface NewsCardProps {
  id?: string;
  title: string;
  aiSummary: string; // Resumen generado por IA (Historia 1.4a)
  shortSummary?: string; // The new, shorter summary for previews
  sourceName: string;
  publishedAt: string; // Fecha de publicación
  isGrouped: boolean;
  imageUrl?: string;
}

export function NewsCard({ id, title, aiSummary, shortSummary, sourceName, publishedAt, isGrouped, imageUrl }: NewsCardProps) {
  const metadata = isGrouped ? `${sourceName}` : `Fuente: ${sourceName}`;

  const href = `/news/${id ?? 'unknown'}`;

  return (
    <LinkNext href={href} className='block'>
      <Card
        className={`mb-6 cursor-pointer backdrop-blur bg-white/70 dark:bg-gray-900/50 border border-gray-200/70 dark:border-gray-800/60 hover:-translate-y-0.5 hover:shadow-xl transition-all overflow-hidden`}
      >
        {imageUrl && (
          <div className="relative w-full h-48">
            <Image
              src={imageUrl}
              alt={`Imagen para la noticia: ${title}`}
              fill
              style={{ objectFit: 'cover' }}
              className="rounded-t-lg"
            />
          </div>
        )}
        <CardHeader>
          <CardTitle className='text-lg font-bold flex items-center gap-2'>
            {title}
          </CardTitle>
        </CardHeader>

        <CardContent>
        <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-3">
          {shortSummary ? shortSummary : aiSummary}
        </p>

          <div className='flex flex-wrap justify-between items-center text-xs text-gray-600 dark:text-gray-400 mt-2 gap-2'>
            <span className='inline-flex items-center gap-1 rounded-full bg-gray-100 dark:bg-gray-800 px-2 py-1'>
              {isGrouped ? <Users className='h-3 w-3' /> : <Link className='h-3 w-3' />}
              {metadata}
            </span>
            <span className='inline-flex items-center gap-1 rounded-full bg-gray-100 dark:bg-gray-800 px-2 py-1'>
              <Clock className='h-3 w-3' />
              {publishedAt}
            </span>
          </div>
        </CardContent>

        <CardFooter className='pt-0'>
          <span className='p-0 h-auto text-red-600 dark:text-red-400 font-medium'>Ver Resumen Detallado →</span>
        </CardFooter>
      </Card>
    </LinkNext>
  );
}