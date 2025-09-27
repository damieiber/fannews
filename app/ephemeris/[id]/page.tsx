import { notFound } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { findEphemerisById } from '@/lib/mockFeed';

export default async function EphemerisDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const item = findEphemerisById(id);
  if (!item) return notFound();

  return (
    <div className='space-y-6'>
      <Card>
        <CardHeader>
          <CardTitle className='text-2xl font-bold'>{item.title}</CardTitle>
        </CardHeader>
        <CardContent>
          <p className='text-base mb-4'>{item.detail}</p>
        </CardContent>
      </Card>
    </div>
  );
}
