import { siteConfig } from '@/lib/config';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Settings } from 'lucide-react';

export function Header() {
  return (
    <header className='mb-8 p-4'>
      <div className='rounded-2xl bg-gradient-to-r from-red-600 via-red-500 to-pink-500 text-white shadow-lg overflow-hidden'>
        <div className='px-6 py-6 sm:px-8 sm:py-8 flex items-start justify-between'>
          <div>
            <h1 className='text-3xl sm:text-4xl font-extrabold tracking-tight drop-shadow'>{siteConfig.name}</h1>
            <p className='mt-2 text-sm sm:text-base/relaxed opacity-95'>{siteConfig.description}</p>
            <div className='mt-3 flex gap-2'>
              <span className='inline-flex items-center rounded-full bg-white/15 px-3 py-1 text-xs font-medium'>MVP • River Plate</span>
              <span className='inline-flex items-center rounded-full bg-white/15 px-3 py-1 text-xs font-medium'>IA Resúmenes</span>
            </div>
          </div>
          <Settings className='h-6 w-6 opacity-80 hover:opacity-100 transition-opacity' />
        </div>
      </div>
    </header>
  );
}
