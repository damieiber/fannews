import Link from 'next/link';

interface Efemeride {
  date: string;
  year: number;
  title: string;
  description: string;
  type: 'match' | 'birth' | 'title' | 'generic';
}

interface EfemeridesCardProps {
  efemeride: Efemeride;
  isToday?: boolean;
}

const typeStyles = {
  match: 'bg-gradient-to-br from-blue-500 to-blue-600',
  birth: 'bg-gradient-to-br from-purple-500 to-purple-600',
  title: 'bg-gradient-to-br from-yellow-500 to-orange-500',
  generic: 'bg-gradient-to-br from-gray-500 to-gray-600',
};

const typeIcons = {
  match: '⚽',
  birth: '🎂',
  title: '🏆',
  generic: '📅',
};

export function EfemeridesCard({ efemeride, isToday = false }: EfemeridesCardProps) {
  const [month, day] = efemeride.date.split('-');
  const formattedDate = `${day}/${month}`;

  return (
    <div
      className={`relative overflow-hidden rounded-xl border transition-all duration-300 hover:scale-[1.02] ${
        isToday
          ? 'border-red-500 shadow-lg shadow-red-500/20 dark:shadow-red-500/30'
          : 'border-gray-200 dark:border-gray-800 hover:border-blue-500 dark:hover:border-blue-500'
      }`}
    >
      {/* Background gradient */}
      <div className={`${typeStyles[efemeride.type]} p-6 text-white`}>
        {/* Date badge */}
        <div className="flex items-start justify-between mb-4">
          <div className="bg-white/20 backdrop-blur-sm rounded-lg px-3 py-1.5 text-sm font-semibold">
            {formattedDate}
          </div>
          <div className="text-3xl">{typeIcons[efemeride.type]}</div>
        </div>

        {/* Content */}
        <div>
          <div className="text-sm font-medium opacity-90 mb-2">{efemeride.year}</div>
          <h3 className="text-xl font-bold mb-2 leading-tight">{efemeride.title}</h3>
          <p className="text-white/90 text-sm leading-relaxed">{efemeride.description}</p>
        </div>

        {/* Today badge */}
        {isToday && (
          <div className="absolute top-3 right-3">
            <span className="bg-red-600 text-white text-xs font-bold px-2 py-1 rounded-full shadow-lg animate-pulse">
              HOY
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
