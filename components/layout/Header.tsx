'use client';

import { siteConfig } from '@/lib/config';
import { ThemeSwitcher } from '@/components/ThemeSwitcher';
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
          
          {/* Navigation and Theme Switcher */}
          <div className="flex items-center gap-4">
            {/* Navigation Buttons */}
            <nav className="hidden md:flex items-center gap-2">
              <Link
                href="/"
                className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 transition-colors font-medium text-sm"
              >
                Home
              </Link>
              <Link
                href="/feed"
                className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 transition-colors font-medium text-sm"
              >
                Feed
              </Link>
              <Link
                href="/efemerides"
                className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 transition-colors font-medium text-sm"
              >
                Efemérides
              </Link>
            </nav>
            
            <ThemeSwitcher />
          </div>
        </div>
      </div>
    </header>
  );
}
