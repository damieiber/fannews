"use client";

import Link from 'next/link';
import { usePathname, useSearchParams, useRouter } from 'next/navigation';
import { siteConfig } from '@/lib/config';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ThemeSwitcher } from '@/components/ThemeSwitcher';
import { UserNav } from '@/components/layout/UserNav';
import { ChevronDown, Swords, BarChart3, Users, Trophy } from 'lucide-react';
import { useEffect, useState, Suspense } from 'react';
import { supabase } from '@/lib/supabaseService';

export function Header() {
  return (
    <Suspense fallback={<div className="h-16 bg-primary shadow-md" />}>
      <HeaderContent />
    </Suspense>
  );
}

function HeaderContent() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [hasRivalAccess, setHasRivalAccess] = useState(false);
  const [isLoadingAccess, setIsLoadingAccess] = useState(true);

  const isRivalMode = searchParams.get('mode') === 'rivals';

  // Check if user has access to rival mode
  useEffect(() => {
    async function checkRivalAccess() {
      setIsLoadingAccess(true);
      try {
        const { data: { session } } = await supabase.auth.getSession();
        
        if (!session?.user) {
          setHasRivalAccess(false);
          setIsLoadingAccess(false);
          return;
        }

        // Get user's subscription status
        const { data: profile } = await supabase
          .from('user_profiles')
          .select('subscription_status')
          .eq('id', session.user.id)
          .single();

        if (!profile) {
          setHasRivalAccess(false);
          setIsLoadingAccess(false);
          return;
        }

        // Check if subscription has rival_mode feature
        const { data: featureAccess } = await supabase
          .from('subscription_features')
          .select('feature:features!inner(key)')
          .eq('subscription_status', profile.subscription_status)
          .eq('features.key', 'rival_mode');

        setHasRivalAccess(!!(featureAccess && featureAccess.length > 0));
      } catch (error) {
        console.error('Error checking rival access:', error);
        setHasRivalAccess(false);
      }
      setIsLoadingAccess(false);
    }

    checkRivalAccess();

    // Re-check on auth state change
    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => {
      checkRivalAccess();
    });

    return () => subscription.unsubscribe();
  }, []);

  const toggleRivalMode = () => {
    if (pathname === '/feed' || pathname === '/') {
      const targetPath = pathname === '/' ? '/feed' : pathname;
      if (isRivalMode) {
        router.push(targetPath);
      } else {
        router.push(`${targetPath}?mode=rivals`);
      }
    } else {
      // Navigate to feed with rival mode
      router.push('/feed?mode=rivals');
    }
  };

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
              const isActive = pathname === link.href && !isRivalMode;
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

            {/* Club Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger className="px-4 py-2 rounded-full text-sm font-bold uppercase tracking-wide transition-all duration-200 text-white/90 hover:text-white hover:bg-white/20 flex items-center gap-1 outline-none">
                Club <ChevronDown className="h-4 w-4" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem asChild>
                  <Link href="/match-center" className="flex items-center cursor-pointer">
                    <BarChart3 className="mr-2 h-4 w-4" /> Match Center
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/squad" className="flex items-center cursor-pointer">
                    <Users className="mr-2 h-4 w-4" /> Plantel
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/standings" className="flex items-center cursor-pointer">
                    <Trophy className="mr-2 h-4 w-4" /> Tablas
                  </Link>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            
            {/* Rival Mode Toggle - only visible for premium users */}
            {!isLoadingAccess && hasRivalAccess && (
              <button
                onClick={toggleRivalMode}
                className={`px-4 py-2 rounded-full text-sm font-bold uppercase tracking-wide transition-all duration-200 flex items-center gap-2 ${
                  isRivalMode
                    ? 'bg-red-500 text-white shadow-sm'
                    : 'text-white/90 hover:text-white hover:bg-white/20'
                }`}
                title="Modo Rival: Ver noticias de tus rivales"
              >
                <Swords className="h-4 w-4" />
                Rival
              </button>
            )}
          </nav>
          
          <div className="pl-2 border-l border-white/20 flex gap-2">
            <ThemeSwitcher />
            <UserNav />
          </div>

        </div>
      </div>
    </header>
  );
}
