import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function PATCH(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { displayName, avatarUrl, preferences, role } = await request.json();

    const dbUser = await prisma.user.findUnique({
      where: { id: user.id }
    });

    if (!dbUser) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const updateData: any = {};
    if (displayName) updateData.displayName = displayName;
    if (avatarUrl) updateData.avatarUrl = avatarUrl;
    if (role && (role === 'learner' || role === 'guardian')) updateData.role = role;
    if (preferences) {
      // Prisma Json needs to be merged properly or completely overwritten.
      // Assuming a complete overwrite for simplicity or merge if we get the old one
      const oldPrefs = (dbUser.preferences as object) || {};
      updateData.preferences = {
        ...oldPrefs,
        ...preferences
      };
    }

    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: updateData
    });

    return NextResponse.json({ user: updatedUser });
  } catch (err: any) {
    console.error('Update profile error:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
