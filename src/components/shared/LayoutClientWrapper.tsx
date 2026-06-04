'use client';

import { useEffect, useState } from 'react';
import { useGameStore } from '@/lib/store';
import NavBar from './NavBar';
import ConfettiCanvas from './ConfettiCanvas';
import XPToast from './XPToast';
import LevelUpModal from './LevelUpModal';
import { usePathname, useRouter } from 'next/navigation';

export default function LayoutClientWrapper({ children }: { children: React.ReactNode }) {
  const { user, setUser, loading, setLoading } = useGameStore();
  const router = useRouter();
  const pathname = usePathname();
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    async function checkAuth() {
      try {
        const res = await fetch('/api/auth/me');
        const data = await res.json();
        if (data && data.user) {
          setUser(data.user);
        } else {
          setUser(null);
          // Only redirect to auth if they are trying to access a protected dashboard route
          const publicRoutes = ['/auth', '/'];
          if (!publicRoutes.includes(pathname)) {
            router.push('/auth');
          }
        }
      } catch (err) {
        console.error('Check auth error in wrapper:', err);
      } finally {
        setLoading(false);
        setInitialized(true);
      }
    }
    checkAuth();
  }, [setUser, setLoading, router, pathname]);

  // Protect pages while initial auth state is loading
  const isPublicRoute = pathname === '/auth' || pathname === '/';
  
  if (loading && !initialized) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-zinc-950 text-zinc-100">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-violet-500 border-t-transparent"></div>
        <p className="mt-4 text-sm font-semibold text-zinc-400">Loading GameFide...</p>
      </div>
    );
  }

  // If not logged in and accessing protected route, render blank or redirect loader
  if (!user && !isPublicRoute && initialized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-950">
        <p className="text-sm text-zinc-400">Redirecting to login...</p>
      </div>
    );
  }

  return (
    <>
      <NavBar />
      <main className="flex-1 flex flex-col mx-auto w-full max-w-7xl px-4 py-8">
        {children}
      </main>
      
      {/* Visual elements */}
      <ConfettiCanvas />
      <XPToast />
      <LevelUpModal />
    </>
  );
}
