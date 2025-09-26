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
      <Card
        className={`mb-6 cursor-pointer backdrop-blur bg-white/70 dark:bg-gray-900/50 border border-gray-200/70 dark:border-gray-800/60 hover:-translate-y-0.5 hover:shadow-xl transition-all ${
          isFeatured ? 'border-red-500/60 ring-1 ring-red-500/30' : ''
        }`}
      >
        <CardHeader>
          {/* Usamos un icono si está destacado como "Mejor Artículo" */}
          <CardTitle className='text-lg font-bold flex items-center gap-2'>
            {isFeatured && <span className='inline-flex items-center rounded-full bg-yellow-400/20 text-yellow-600 px-2 py-0.5 text-xs'>Destacado</span>}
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

        {/* Footer para la acción de ver detalles (universal para todas las noticias) */}
        <CardFooter className='pt-0'>
          <span className='p-0 h-auto text-red-600 dark:text-red-400 font-medium'>Ver Resumen Detallado →</span>
        </CardFooter>
      </Card>
    </LinkNext>
  );
}
