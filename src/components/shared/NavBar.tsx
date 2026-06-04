'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useGameStore } from '@/lib/store';
import { Flame, Compass, Award, Trophy, User as UserIcon, LogOut, Volume2, VolumeX, ShieldAlert, Sparkles, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { signOut } from 'next-auth/react';

export default function NavBar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, soundEnabled, setSoundEnabled, playSound, setUser } = useGameStore();
  const [streakCount, setStreakCount] = useState(0);

  // Synchronize user profile stats
  useEffect(() => {
    if (!user) return;
    
    // Fetch fresh stats (streak, xp etc.) from API
    fetch('/api/gamification/dashboard')
      .then(res => res.json())
      .then(data => {
        if (data && data.streak) {
          setStreakCount(data.streak.currentCount);
        }
      })
      .catch(err => console.error('Error fetching streak in NavBar:', err));
  }, [user, pathname]);

  if (!user) return null;

  const handleLogout = async () => {
    playSound('click');
    setUser(null);
    await signOut({ callbackUrl: '/auth' });
  };

  const toggleSound = () => {
    setSoundEnabled(!soundEnabled);
    if (!soundEnabled) {
      setTimeout(() => {
        playSound('correct');
      }, 50);
    }
  };

  const navItems = [
    { name: 'Dashboard', href: '/dashboard', icon: Sparkles },
    { name: 'Catalog', href: '/catalog', icon: Compass },
    { name: 'Skill Tree', href: '/skill-tree', icon: Award },
    { name: 'Leaderboard', href: '/leaderboard', icon: Trophy },
    { name: 'Profile', href: '/profile', icon: UserIcon },
  ];

  return (
    <nav className="sticky top-0 z-40 w-full glass-panel border-b border-zinc-800 bg-zinc-950/80 px-4 py-3">
      <div className="mx-auto flex max-w-7xl items-center justify-between">
        
        {/* Logo */}
        <Link href="/dashboard" className="flex items-center gap-2 font-bold text-xl text-violet-400 hover:opacity-90" onClick={() => playSound('click')}>
          <Sparkles className="h-6 w-6 text-violet-400 animate-pulse" />
          <span className="bg-gradient-to-r from-violet-400 to-indigo-400 bg-clip-text text-transparent">GameFide</span>
        </Link>

        {/* Navigation Links */}
        <div className="hidden md:flex items-center gap-1">
          {navItems.map(item => {
            const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-violet-500/10 text-violet-400 border border-violet-500/20'
                    : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/40'
                }`}
                onClick={() => playSound('click')}
              >
                <Icon className="h-4 w-4" />
                {item.name}
              </Link>
            );
          })}

          {/* Admin panel link */}
          {user.role === 'admin' && (
            <Link
              href="/admin"
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                pathname.startsWith('/admin')
                  ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                  : 'text-rose-400/80 hover:text-rose-300 hover:bg-zinc-800/40'
              }`}
              onClick={() => playSound('click')}
            >
              <ShieldAlert className="h-4 w-4" />
              Admin Panel
            </Link>
          )}

          {/* Guardian panel link */}
          {user.role === 'guardian' && (
            <Link
              href="/guardian"
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                pathname.startsWith('/guardian')
                  ? 'bg-orange-500/10 text-orange-400 border border-orange-500/20'
                  : 'text-orange-450 hover:text-orange-300 hover:bg-zinc-800/40'
              }`}
              onClick={() => playSound('click')}
            >
              <Users className="h-4 w-4" />
              Guardian Console
            </Link>
          )}
        </div>

        {/* User stats & controllers */}
        <div className="flex items-center gap-3">
          
          {/* Streak Flame */}
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-orange-500/10 border border-orange-500/20 text-orange-400" title="Daily Streak">
            <Flame className="h-5 w-5 fill-orange-500/20 animate-flame" />
            <span className="font-bold text-sm">{streakCount}</span>
          </div>

          {/* Level Badge */}
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-violet-500/10 border border-violet-500/20 text-violet-400 font-semibold text-sm">
            <span>LV {user.level}</span>
          </div>

          {/* Audio controller */}
          <button
            onClick={toggleSound}
            className="p-2 rounded-lg text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/60 transition-all"
            title={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
          >
            {soundEnabled ? <Volume2 className="h-4.5 w-4.5" /> : <VolumeX className="h-4.5 w-4.5 text-zinc-600" />}
          </button>

          {/* Logout */}
          <button
            onClick={handleLogout}
            className="p-2 rounded-lg text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10 transition-all border border-transparent hover:border-rose-500/20"
            title="Log out"
          >
            <LogOut className="h-4.5 w-4.5" />
          </button>
          
        </div>
      </div>
      
      {/* Mobile nav indicator bar */}
      <div className="md:hidden flex items-center justify-around mt-3 pt-2 border-t border-zinc-900/60">
        {navItems.map(item => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-1 p-1 text-xs transition-all ${
                isActive ? 'text-violet-400 font-semibold' : 'text-zinc-500 hover:text-zinc-300'
              }`}
              onClick={() => playSound('click')}
            >
              <Icon className="h-5 w-5" />
              <span>{item.name.split(' ')[0]}</span>
            </Link>
          );
        })}
        {user.role === 'admin' && (
          <Link
            href="/admin"
            className={`flex flex-col items-center gap-1 p-1 text-xs transition-all ${
              pathname.startsWith('/admin') ? 'text-rose-400 font-semibold' : 'text-rose-400/60 hover:text-rose-300'
            }`}
            onClick={() => playSound('click')}
          >
            <ShieldAlert className="h-5 w-5" />
            <span>Admin</span>
          </Link>
        )}
        {user.role === 'guardian' && (
          <Link
            href="/guardian"
            className={`flex flex-col items-center gap-1 p-1 text-xs transition-all ${
              pathname.startsWith('/guardian') ? 'text-orange-400 font-semibold' : 'text-orange-405 hover:text-orange-350'
            }`}
            onClick={() => playSound('click')}
          >
            <Users className="h-5 w-5" />
            <span>Guardian</span>
          </Link>
        )}
      </div>
    </nav>
  );
}
