import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Camera } from 'lucide-react';

interface PhotoOfDayCardProps {
  imageUrl: string;
  caption: string;
  originalPostUrl: string;
}

export function PhotoOfDayCard({ imageUrl, caption, originalPostUrl }: PhotoOfDayCardProps) {
  return (
    <a href={originalPostUrl} target='_blank' rel='noopener noreferrer'>
      <Card className='mb-6 overflow-hidden hover:shadow-2xl transition-all group cursor-pointer border-0'>
        <div className='relative'>
          <img src={imageUrl} alt={caption} className='w-full h-auto object-cover max-h-96' />
          <div className='absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent opacity-90 group-hover:opacity-95 transition-opacity' />
          <div className='absolute bottom-0 left-0 right-0 p-4 text-white'>
            <div className='flex items-center gap-2 text-sm opacity-90'>
              <Camera className='h-4 w-4' />
              Foto del Día
            </div>
            <div className='text-base font-medium mt-1'>{caption}</div>
          </div>
        </div>
      </Card>
    </a>
  );
}
