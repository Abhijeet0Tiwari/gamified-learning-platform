import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { initUserQuestsAndStreak, getLevelForXP } from '@/lib/gamification';

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userId = user.id;

    // Refresh streak & daily quests
    await initUserQuestsAndStreak(userId);

    // Fetch latest user and related gamification data
    const dbUser = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        streaks: true,
        userBadges: true,
        userQuests: {
          include: { quest: true }
        },
        notifications: {
          orderBy: { createdAt: 'desc' }
        }
      }
    });

    if (!dbUser) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const userQuests = dbUser.userQuests.map(uq => ({
      ...uq,
      title: uq.quest.title,
      description: uq.quest.description,
      targetCount: uq.quest.targetCount,
      xpReward: uq.quest.xpReward,
      type: uq.quest.type,
    }));

    const streak = dbUser.streaks[0] || { currentCount: 0, longestStreak: 0 };
    const allBadgesCount = await prisma.badge.count();
    
    // Level scaling: level = floor(sqrt(xp / 100)) + 1
    // Inverse: xp_for_level = (level - 1)^2 * 100
    const baseXP = Math.pow(dbUser.level - 1, 2) * 100;
    const nextXP = Math.pow(dbUser.level, 2) * 100;
    const xpInCurrentLevel = dbUser.xp - baseXP;
    const xpNeededForNextLevel = nextXP - baseXP;
    const percentToNextLevel = Math.max(0, Math.min(Math.round((xpInCurrentLevel / xpNeededForNextLevel) * 100), 100));

    return NextResponse.json({
      xp: dbUser.xp,
      level: dbUser.level,
      xpInCurrentLevel,
      xpNeededForNextLevel,
      percentToNextLevel,
      streak,
      quests: userQuests,
      badgesEarnedCount: dbUser.userBadges.length,
      allBadgesCount,
      notifications: dbUser.notifications,
    });
  } catch (err: any) {
    console.error('Gamification dashboard error:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
