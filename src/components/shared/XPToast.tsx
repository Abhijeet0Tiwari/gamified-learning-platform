'use client';

import { useGameStore } from '@/lib/store';
import { Sparkles } from 'lucide-react';

export default function XPToast() {
  const { xpEarnedToast } = useGameStore();

  if (!xpEarnedToast || !xpEarnedToast.show) return null;

  return (
    <div className="fixed bottom-10 left-1/2 z-50 -translate-x-1/2 pointer-events-none">
      <div className="animate-xp-toast flex items-center gap-2.5 px-6 py-3 rounded-full bg-zinc-950/90 border border-amber-500/30 text-amber-400 font-bold shadow-[0_10px_30px_rgba(245,158,11,0.25)] ring-2 ring-amber-500/10">
        <Sparkles className="h-5 w-5 fill-amber-500/20 text-amber-400 animate-spin" />
        <span className="text-lg">+{xpEarnedToast.amount} XP</span>
        <span className="text-zinc-500 text-sm font-normal border-l border-zinc-800 pl-2.5">
          {xpEarnedToast.reason}
        </span>
      </div>
    </div>
  );
}
