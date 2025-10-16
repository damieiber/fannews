'use client';

import { siteConfig } from '@/lib/config';
import { Settings } from 'lucide-react';
import Link from 'next/link';
import { useState, useEffect } from 'react';

export function Header() {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      // Set scrolled state if user has scrolled more than 10px
      setIsScrolled(window.scrollY > 10);
    };

    window.addEventListener('scroll', handleScroll);
    // Clean up the event listener on component unmount
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ease-in-out ${
        isScrolled ? 'shadow-md' : 'shadow-lg'
      }`}
    >
      <div className="bg-gradient-to-r from-red-600 via-red-500 to-pink-500 text-white overflow-hidden">
        <div
          className={`px-6 sm:px-8 flex items-center justify-between transition-all duration-300 ease-in-out ${
            isScrolled ? 'py-2 sm:py-2' : 'py-4 sm:py-6'
          }`}
        >
          <div>
            <Link href="/" className="no-underline hover:opacity-80 transition-opacity">
              <h1
                className={`font-extrabold tracking-tight drop-shadow transition-all duration-300 ease-in-out ${
                  isScrolled ? 'text-2xl sm:text-3xl' : 'text-3xl sm:text-4xl'
                }`}
              >
                {siteConfig.name}
              </h1>
            </Link>
            {/* Hide description on scroll for a more compact header */}
            {!isScrolled && (
              <p className="mt-1 text-sm sm:text-base/relaxed opacity-95 transition-opacity duration-300">
                {siteConfig.description}
              </p>
            )}
          </div>
          <Settings
            className={`h-6 w-6 opacity-80 hover:opacity-100 transition-opacity duration-300 ease-in-out ${
              isScrolled ? 'mt-0' : 'mt-1'
            }`}
          />
        </div>
      </div>
    </header>
  );
}
