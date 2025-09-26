// app/page.tsx
import { NewsCard } from '@/components/cards/NewsCard';

export default function Home() {
  return (
    <div className='space-y-6'>
      <h2 className='text-2xl font-bold text-gray-800 dark:text-gray-200 mb-4'>Últimas Noticias (Feed Principal)</h2>

      {/* Tarjeta 1: Noticia Agrupada y Destacada (Mejor Artículo) */}
      <NewsCard
        title='¡Bomba en el mercado! River Plate cerca de cerrar el fichaje de un central de élite'
        aiSummary='La dirigencia de River avanzó a pasos agigantados por el defensor central, superando la oferta de clubes brasileños. El acuerdo se cerraría en las próximas 48 horas con el club europeo.'
        sourceName='TyCSports'
        publishedAt='Hace 10 minutos'
        isGrouped={true}
        groupCount={5}
        isFeatured={true}
      />

      {/* Tarjeta 2: Noticia Simple (no agrupada) */}
      <NewsCard
        title='La joya de la Reserva que Gallardo sigue de cerca para la pretemporada'
        aiSummary='El joven mediocampista ha destacado en las inferiores y se entrena con el plantel principal por primera vez. Su debut podría ser inminente en el próximo amistoso.'
        sourceName='La Página Millonaria'
        publishedAt='Hace 2 horas'
        isGrouped={false}
      />

      {/* Tarjeta 3: Noticia Agrupada (Secundaria) */}
      <NewsCard
        title='El futuro incierto de Enzo Pérez: ¿Jugará su último superclásico?'
        aiSummary='El contrato del capitán finaliza en diciembre y las negociaciones están en pausa. El cuerpo técnico lo quiere retener, pero el jugador analiza propuestas de retiro.'
        sourceName='Olé'
        publishedAt='Hace 5 horas'
        isGrouped={true}
        groupCount={3}
      />
    </div>
  );
}
