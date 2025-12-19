"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { siteConfig } from '@/lib/config';
import { ThemeSwitcher } from '@/components/ThemeSwitcher';

export function Header() {
  const pathname = usePathname();

  return (

    <header
      className="fixed top-0 left-0 right-0 z-50 bg-primary shadow-md py-3 transition-all duration-300 ease-in-out"
    >
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
        <div className="flex flex-col">
          <Link href="/" className="group flex items-center gap-2 no-underline">
            <h1 className="font-black text-3xl tracking-tighter text-white italic uppercase transform -skew-x-6 group-hover:scale-105 transition-transform">
              {siteConfig.name}
            </h1>
          </Link>
        </div>
        
        <div className="flex items-center gap-6">
          <nav className="hidden md:flex items-center gap-1">
            {[
              { name: 'Home', href: '/' },
              { name: 'Feed', href: '/feed' },
              { name: 'Match Center', href: '/match-center' },
              { name: 'Plantel', href: '/squad' },
              { name: 'Tablas', href: '/standings' },
              { name: 'Efemérides', href: '/efemerides' },
            ].map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`px-4 py-2 rounded-full text-sm font-bold uppercase tracking-wide transition-all duration-200 ${
                    isActive
                      ? 'bg-white text-primary shadow-sm'
                      : 'text-white/90 hover:text-white hover:bg-white/20'
                  }`}
                >
                  {link.name}
                </Link>
              );
            })}
          </nav>
          
          <div className="pl-2 border-l border-white/20">
            <ThemeSwitcher />
          </div>
        </div>
      </div>
    </header>
  );
}
