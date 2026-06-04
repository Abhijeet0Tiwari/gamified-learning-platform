'use client';

import { useEffect, useState } from 'react';
import { useGameStore } from '@/lib/store';
import { Trophy, Shield, Medal, Star, Sparkles, User as UserIcon } from 'lucide-react';

interface LeaderboardItem {
  id: string;
  displayName: string;
  avatarUrl: string;
  xp: number;
  level: number;
  rank: number;
  league: string;
  frameColor: string;
  glowClass: string;
}

export default function Leaderboard() {
  const { user, playSound } = useGameStore();
  const [board, setBoard] = useState<LeaderboardItem[]>([]);
  const [userRank, setUserRank] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadLeaderboard() {
      try {
        const res = await fetch('/api/gamification/leaderboard');
        const data = await res.json();
        if (data) {
          setBoard(data.leaderboard);
          setUserRank(data.currentUserRank);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    loadLeaderboard();
  }, []);

  if (loading) {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-violet-500 border-t-transparent"></div>
        <p className="mt-4 text-sm text-zinc-500">Retrieving league standings...</p>
      </div>
    );
  }

  const getRankBadge = (rank: number) => {
    if (rank === 1) return <Medal className="h-5.5 w-5.5 text-yellow-400 fill-yellow-400/10 animate-bounce" />;
    if (rank === 2) return <Medal className="h-5.5 w-5.5 text-slate-300 fill-slate-300/10" />;
    if (rank === 3) return <Medal className="h-5.5 w-5.5 text-amber-600 fill-amber-700/10" />;
    return <span className="text-zinc-500 font-bold text-xs pl-1.5">{rank}</span>;
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      
      {/* Header Panel */}
      <div className="text-center">
        <h2 className="text-3xl font-extrabold text-white flex items-center justify-center gap-2">
          <Trophy className="h-7 w-7 text-violet-400 animate-pulse" />
          Competitor Leaderboard
        </h2>
        <p className="text-zinc-400 text-sm mt-1">
          Compete in weekly leagues based on XP points. Level up to climb division tiers!
        </p>
      </div>

      {/* Division badges banner */}
      <div className="grid grid-cols-5 gap-2 text-center py-4 border-y border-zinc-900 bg-zinc-950/20 rounded-2xl px-2">
        {[
          { name: 'Bronze', color: 'text-amber-700' },
          { name: 'Silver', color: 'text-zinc-300' },
          { name: 'Gold', color: 'text-amber-400' },
          { name: 'Emerald', color: 'text-emerald-400' },
          { name: 'Ruby', color: 'text-rose-500 font-black animate-pulse' },
        ].map((tier, idx) => (
          <div key={idx} className="flex flex-col items-center">
            <span className={`text-xs font-bold ${tier.color}`}>{tier.name}</span>
            <span className="text-[8px] text-zinc-600 mt-1 uppercase font-semibold">Tier {idx + 1}</span>
          </div>
        ))}
      </div>

      {/* Standings List */}
      <div className="glass-panel border border-zinc-800 rounded-3xl overflow-hidden shadow-[0_15px_30px_rgba(0,0,0,0.3)]">
        
        {/* Table header */}
        <div className="grid grid-cols-12 gap-3 px-5 py-3 border-b border-zinc-900 bg-zinc-900/40 text-left text-[10px] font-black text-zinc-500 tracking-wider">
          <div className="col-span-2">RANK</div>
          <div className="col-span-6 pl-2">LEARNER</div>
          <div className="col-span-2 text-center">LEAGUE</div>
          <div className="col-span-2 text-right">TOTAL XP</div>
        </div>

        {/* Rows */}
        {board.length === 0 ? (
          <p className="text-zinc-600 text-xs py-8 text-center">No competitors registered.</p>
        ) : (
          <div className="divide-y divide-zinc-900">
            {board.map((item) => {
              const isCurrentUser = user && item.id === user.id;
              
              return (
                <div
                  key={item.id}
                  className={`grid grid-cols-12 gap-3 px-5 py-4 items-center transition-all text-left ${
                    isCurrentUser
                      ? 'bg-violet-950/15 border-l-4 border-l-violet-500 font-semibold'
                      : 'hover:bg-zinc-900/30'
                  }`}
                >
                  {/* Rank indicator */}
                  <div className="col-span-2 flex items-center pl-1">
                    {getRankBadge(item.rank)}
                  </div>

                  {/* Profile & level */}
                  <div className="col-span-6 flex items-center gap-3">
                    <img
                      src={item.avatarUrl}
                      alt={item.displayName}
                      className={`h-9 w-9 rounded-xl bg-zinc-900 border-2 ${item.frameColor} ${item.glowClass} object-cover`}
                    />
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className={`text-sm ${isCurrentUser ? 'text-violet-400 font-bold' : 'text-zinc-100 font-medium'}`}>
                          {item.displayName}
                        </span>
                        {isCurrentUser && (
                          <span className="text-[8px] font-extrabold uppercase text-violet-400 bg-violet-500/10 px-1.5 py-0.5 rounded">
                            YOU
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-zinc-500">Level {item.level} Programmer</span>
                    </div>
                  </div>

                  {/* League */}
                  <div className="col-span-2 text-center">
                    <span className={`text-[10px] font-extrabold px-2.5 py-1 rounded-full border border-zinc-800 bg-zinc-950 ${
                      item.league === 'Ruby' ? 'text-rose-500 border-rose-500/10 shadow-[0_0_8px_rgba(244,63,94,0.1)]' :
                      item.league === 'Emerald' ? 'text-emerald-400 border-emerald-500/10' :
                      item.league === 'Gold' ? 'text-amber-400 border-amber-500/10' :
                      item.league === 'Silver' ? 'text-slate-300' : 'text-zinc-500'
                    }`}>
                      {item.league}
                    </span>
                  </div>

                  {/* XP */}
                  <div className="col-span-2 text-right">
                    <span className="text-sm font-black text-zinc-100">{item.xp}</span>
                  </div>

                </div>
              );
            })}
          </div>
        )}
      </div>

    </div>
  );
}
