import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CalendarClock } from 'lucide-react';

interface EphemerisCardProps {
  id: string;
  title: string;
  shortSummary: string;
}

export function EphemerisCard({ id, title, shortSummary }: EphemerisCardProps) {
  return (
    <Card className='mb-6 border-yellow-600/40'>
      <CardHeader>
        <CardTitle className='text-lg font-bold flex items-center'>
          <CalendarClock className='h-4 w-4 mr-2 text-yellow-600' />
          Un día como hoy
        </CardTitle>
      </CardHeader>
      <CardContent>
        <CardDescription className='text-base text-gray-700 dark:text-gray-300 mb-3'>
          <span className='font-semibold text-gray-900 dark:text-gray-100'>{title}</span>
          <span className='block mt-2'>{shortSummary}</span>
        </CardDescription>
        <Button asChild variant='link' className='p-0 h-auto text-yellow-700'>
          <a href={`/ephemeris/${id}`}>Ver detalle →</a>
        </Button>
      </CardContent>
    </Card>
  );
}
