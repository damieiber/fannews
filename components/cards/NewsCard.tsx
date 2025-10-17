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
  const href = `/news/${id ?? 'unknown'}`;

  return (
    <LinkNext href={href} className="block group h-full">
      <Card className="h-full flex flex-col bg-white dark:bg-gray-900/50 rounded-lg overflow-hidden border border-gray-200 dark:border-gray-800 group-hover:border-blue-500 dark:group-hover:border-blue-500 group-hover:bg-gray-50 dark:group-hover:bg-gray-900 transition-colors duration-300">
        {imageUrl && (
          <div className="relative w-full h-40">
            <Image
              src={imageUrl}
              alt={`Imagen para la noticia: ${title}`}
              fill
              style={{ objectFit: 'cover' }}
            />
          </div>
        )}
        <div className="flex flex-col flex-grow p-4">
          <CardTitle className="text-lg font-bold text-gray-900 dark:text-white mb-2 group-hover:underline">{title}</CardTitle>
          <CardContent className="flex-grow p-0">
            <p className="text-gray-600 dark:text-gray-400 line-clamp-2 text-sm">
              {shortSummary || aiSummary}
            </p>
          </CardContent>
          <CardFooter className="p-0 pt-4 text-xs text-gray-500 dark:text-gray-400 flex justify-between items-center">
            <span className="inline-flex items-center gap-1.5">
              {isGrouped ? <Users className="h-4 w-4" /> : <Link className="h-4 w-4" />}
              {sourceName}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-4 w-4" />
              {new Date(publishedAt).toLocaleDateString()}
            </span>
          </CardFooter>
        </div>
      </Card>
    </LinkNext>
  );
}