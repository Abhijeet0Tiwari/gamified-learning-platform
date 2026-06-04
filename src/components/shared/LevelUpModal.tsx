'use client';

import { useGameStore } from '@/lib/store';
import { Award, Star } from 'lucide-react';

export default function LevelUpModal() {
  const { levelUpModal, hideLevelUp, playSound } = useGameStore();

  if (!levelUpModal || !levelUpModal.show) return null;

  const handleClose = () => {
    playSound('click');
    hideLevelUp();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
      <div className="relative max-w-sm w-full glass-panel border border-violet-500/30 rounded-2xl p-6 text-center shadow-[0_0_50px_rgba(139,92,246,0.3)] animate-glow">
        
        {/* Decorative sparkles */}
        <div className="absolute -top-10 left-1/2 -translate-x-1/2 flex gap-4">
          <Star className="h-6 w-6 text-yellow-400 fill-yellow-400/50 animate-bounce delay-100" />
          <Star className="h-8 w-8 text-violet-400 fill-violet-400/50 animate-bounce" />
          <Star className="h-6 w-6 text-yellow-400 fill-yellow-400/50 animate-bounce delay-300" />
        </div>

        <div className="mx-auto my-4 flex h-20 w-20 items-center justify-center rounded-full bg-violet-600/10 border-2 border-violet-400/30 text-violet-400">
          <Award className="h-10 w-10 animate-pulse" />
        </div>

        <h2 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-violet-400 via-fuchsia-400 to-indigo-400 bg-clip-text text-transparent">
          LEVEL UP!
        </h2>
        
        <p className="mt-2 text-zinc-400 text-sm">
          You have achieved a new level of mastery!
        </p>

        <div className="my-6 inline-block px-6 py-2.5 rounded-full bg-zinc-950 border border-violet-500/20 shadow-inner">
          <span className="text-sm font-medium text-zinc-400">Mastery Rank:</span>
          <span className="ml-2 text-2xl font-black text-violet-400">Level {levelUpModal.newLevel}</span>
        </div>

        <p className="text-xs text-zinc-500 mb-6">
          Your profile avatar frame is glowing, new skill nodes are unlocked, and a comeback check has refreshed.
        </p>

        <button
          onClick={handleClose}
          className="w-full py-3 px-4 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-sm shadow-[0_4px_12px_rgba(139,92,246,0.3)] hover:shadow-[0_4px_20px_rgba(139,92,246,0.5)] transition-all cursor-pointer"
        >
          CLAIM REWARD
        </button>
      </div>
    </div>
  );
}
