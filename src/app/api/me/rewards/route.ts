import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const allBadges = await prisma.badge.findMany();
    const userBadges = await prisma.userBadge.findMany({
      where: { userId: user.id }
    });

    return NextResponse.json({
      allBadges,
      earnedBadges: userBadges.map(ub => ub.badgeId),
    });
  } catch (err: any) {
    console.error('Get rewards error:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
