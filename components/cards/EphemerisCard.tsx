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
    <Card className='mb-6 bg-[linear-gradient(135deg,rgba(255,244,214,0.9)_0%,rgba(255,247,237,0.9)_100%)] dark:bg-[linear-gradient(135deg,rgba(46,37,16,0.8)_0%,rgba(34,27,12,0.8)_100%)] border-yellow-700/30 backdrop-blur'>
      <CardHeader>
        <CardTitle className='text-lg font-bold flex items-center'>
          <CalendarClock className='h-5 w-5 mr-2 text-yellow-700 dark:text-yellow-500' />
          Recuerdo del Día
        </CardTitle>
      </CardHeader>
      <CardContent>
        <CardDescription className='text-base text-gray-800 dark:text-gray-200 mb-3'>
          <span className='font-semibold'>{title}</span>
          <span className='block mt-2'>{shortSummary}</span>
        </CardDescription>
        <Button asChild size='sm' className='bg-yellow-600 hover:bg-yellow-700 text-white'>
          <a href={`/ephemeris/${id}`}>Ver detalle</a>
        </Button>
      </CardContent>
    </Card>
  );
}
