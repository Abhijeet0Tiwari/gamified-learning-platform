import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function GET() {
  try {
    const user = await getCurrentUser();

    // Fetch all users sorted by XP descending
    const dbUsers = await prisma.user.findMany({
      orderBy: { xp: 'desc' },
    });

    // Map user league tiers based on XP
    const leaderboardList = dbUsers.map((u, index) => {
      let league = 'Bronze';
      let frameColor = 'border-slate-500';
      let glowClass = '';

      if (u.xp >= 4000) {
        league = 'Ruby';
        frameColor = 'border-rose-500';
        glowClass = 'shadow-[0_0_15px_rgba(244,63,94,0.6)]';
      } else if (u.xp >= 2000) {
        league = 'Emerald';
        frameColor = 'border-emerald-500';
        glowClass = 'shadow-[0_0_15px_rgba(16,185,129,0.5)]';
      } else if (u.xp >= 1000) {
        league = 'Gold';
        frameColor = 'border-amber-500';
        glowClass = 'shadow-[0_0_10px_rgba(245,158,11,0.4)]';
      } else if (u.xp >= 500) {
        league = 'Silver';
        frameColor = 'border-slate-300';
        glowClass = '';
      }

      return {
        id: u.id,
        displayName: u.displayName || u.email?.split('@')[0] || 'Learner',
        avatarUrl: u.avatarUrl || `https://api.dicebear.com/7.x/pixel-art/svg?seed=${encodeURIComponent(u.id)}`,
        xp: u.xp,
        level: u.level,
        rank: index + 1,
        league,
        frameColor,
        glowClass,
      };
    });

    return NextResponse.json({
      leaderboard: leaderboardList,
      currentUserRank: user ? leaderboardList.find(item => item.id === user.id)?.rank || null : null,
    });
  } catch (err: any) {
    console.error('Leaderboard error:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
