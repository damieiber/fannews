import { siteConfig } from '@/lib/config';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Settings } from 'lucide-react';
import Link from 'next/link'; // Import Link

export function Header() {
  return (
    <header className='mb-8 w-full'>
      <div className='rounded-none bg-gradient-to-r from-red-600 via-red-500 to-pink-500 text-white shadow-lg overflow-hidden'>
        <div className='px-6 py-4 sm:px-8 sm:py-6 flex items-start justify-between'>
          <div>
            <Link href='/' className='no-underline hover:opacity-80 transition-opacity'>
              <h1 className='text-3xl sm:text-4xl font-extrabold tracking-tight drop-shadow'>{siteConfig.name}</h1>
            </Link>
            <p className='mt-1 text-sm sm:text-base/relaxed opacity-95'>{siteConfig.description}</p>
          </div>
          <Settings className='h-6 w-6 opacity-80 hover:opacity-100 transition-opacity' />
        </div>
      </div>
    </header>
  );
}
