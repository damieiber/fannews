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
      <Card className='mb-6 overflow-hidden hover:shadow-lg transition-shadow'>
        <CardHeader>
          <CardTitle className='text-lg font-bold flex items-center'>
            <Camera className='h-4 w-4 mr-2 text-blue-600' />
            Foto del Día
          </CardTitle>
        </CardHeader>
        <CardContent>
          <img src={imageUrl} alt={caption} className='w-full h-auto rounded-md border' />
          <p className='text-sm text-gray-600 dark:text-gray-400 mt-2'>{caption}</p>
        </CardContent>
      </Card>
    </a>
  );
}
