import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Zap, Link, Clock, Users } from 'lucide-react';
import LinkNext from 'next/link';

// Definición de Tipos (Usaremos la estructura de la base de datos más adelante)
interface NewsCardProps {
  id?: string;
  title: string;
  aiSummary: string; // Resumen generado por IA (Historia 1.4a)
  sourceName: string;
  publishedAt: string; // Fecha de publicación
  isGrouped: boolean;
  groupCount?: number; // Número de fuentes si está agrupada
  isFeatured?: boolean; // Si es el "Mejor Artículo" (Historia 1.4c)
}

export function NewsCard({ id, title, aiSummary, sourceName, publishedAt, isGrouped, groupCount = 1, isFeatured = false }: NewsCardProps) {
  // Lógica simple para mostrar metadatos de fuente/grupo
  const metadata = isGrouped ? `Agrupando: +${groupCount} fuentes más` : `Fuente: ${sourceName}`;

  const href = isGrouped ? `/news/${id ?? 'group-unknown'}` : `/news/${id ?? 'news-unknown'}`;

  return (
    <LinkNext href={href} className='block'>
      <Card className={`mb-6 hover:shadow-lg transition-shadow cursor-pointer ${isFeatured ? 'border-red-500 border-2' : ''}`}>
        <CardHeader>
          {/* Usamos un icono si está destacado como "Mejor Artículo" */}
          <CardTitle className='text-lg font-bold'>
            {isFeatured && <span className='mr-2 text-yellow-500'>⭐</span>}
            {title}
          </CardTitle>
        </CardHeader>

        <CardContent>
          {/* Resumen generado por IA (Texto primero, como se indica en el wireframe) */}
          <CardDescription className='text-base text-gray-700 dark:text-gray-300 mb-3'>
            <Zap className='inline h-4 w-4 mr-1 text-red-500' />
            {aiSummary}
          </CardDescription>

          {/* Metadatos (Fuente, Fecha, Agrupación) */}
          <div className='flex justify-between items-center text-xs text-gray-500 mt-2'>
            <span className='flex items-center'>
              {isGrouped ? <Users className='h-3 w-3 mr-1' /> : <Link className='h-3 w-3 mr-1' />}
              {metadata}
            </span>
            <span className='flex items-center'>
              <Clock className='h-3 w-3 mr-1' />
              {publishedAt}
            </span>
          </div>
        </CardContent>

        {/* Footer para la acción de ver detalles (universal para todas las noticias) */}
        <CardFooter className='pt-0'>
          <span className='p-0 h-auto text-red-600 dark:text-red-500'>Ver Resumen Detallado →</span>
        </CardFooter>
      </Card>
    </LinkNext>
  );
}
