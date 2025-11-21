import { Card, CardContent, CardFooter, CardTitle } from '@/components/ui/card';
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
      <div className="h-full flex flex-col bg-card rounded-xl overflow-hidden border border-border transition-all duration-300 hover:shadow-lg hover:border-primary/30 hover:-translate-y-1">
        {imageUrl && (
          <div className="relative w-full h-48 overflow-hidden">
            <Image
              src={imageUrl}
              alt={`Imagen para la noticia: ${title}`}
              fill
              className="object-cover transition-transform duration-500 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
          </div>
        )}
        <div className="flex flex-col flex-grow p-5">
          <div className="flex items-center gap-2 mb-3">
            <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-bold uppercase tracking-wider">
              {sourceName}
            </span>
            <span className="text-[10px] text-muted-foreground flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {new Date(publishedAt).toLocaleDateString()}
            </span>
          </div>
          
          <h3 className="text-lg font-bold text-foreground mb-3 leading-tight group-hover:text-primary transition-colors">
            {title}
          </h3>
          
          <p className="text-muted-foreground line-clamp-3 text-sm flex-grow">
            {shortSummary || aiSummary}
          </p>
          
          <div className="mt-4 pt-4 border-t border-border flex justify-between items-center text-xs text-muted-foreground">
            <span className="flex items-center gap-1 font-medium group-hover:text-primary transition-colors">
              Leer más <Link className="h-3 w-3 ml-1" />
            </span>
            {isGrouped && (
              <span className="flex items-center gap-1" title="Agrupada de varias fuentes">
                <Users className="h-3 w-3" /> +Fuentes
              </span>
            )}
          </div>
        </div>
      </div>
    </LinkNext>
  );
}