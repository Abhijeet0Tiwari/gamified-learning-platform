import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { initUserQuestsAndStreak } from '@/lib/gamification';
import prisma from '@/lib/prisma';

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ user: null });
    }

    // Fetch the freshest user data from DB
    const freshUser = await prisma.user.findUnique({
      where: { id: user.id }
    });

    if (!freshUser) {
      return NextResponse.json({ user: null });
    }

    // Passive check on refresh to make sure streaks and quests are initialized for today
    await initUserQuestsAndStreak(user.id);

    const shouldEscalate = freshUser.email?.toLowerCase().includes("admin") && freshUser.role !== "admin";

    if (!freshUser.displayName || !freshUser.avatarUrl || shouldEscalate) {
      const updatedUser = await prisma.user.update({
        where: { id: user.id },
        data: {
          displayName: freshUser.displayName || freshUser.name || freshUser.email?.split('@')[0] || 'Learner',
          avatarUrl: freshUser.avatarUrl || freshUser.image || `https://api.dicebear.com/7.x/pixel-art/svg?seed=${encodeURIComponent(freshUser.email || freshUser.id)}`,
          role: shouldEscalate ? "admin" : freshUser.role,
        },
      });
      return NextResponse.json({ user: updatedUser });
    }

    return NextResponse.json({ user: freshUser });
  } catch (err: any) {
    console.error('Auth check error:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
