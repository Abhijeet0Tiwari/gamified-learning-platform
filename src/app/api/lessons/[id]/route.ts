import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { completeUserLesson } from '@/lib/gamification';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await getCurrentUser();

    const lesson = await prisma.lesson.findUnique({
      where: { id }
    });
    
    if (!lesson) {
      return NextResponse.json({ error: 'Lesson not found' }, { status: 404 });
    }

    let progress = null;
    if (user) {
      progress = await prisma.lessonProgress.findUnique({
        where: {
          userId_lessonId: {
            userId: user.id,
            lessonId: id
          }
        }
      });
      
      if (!progress) {
        progress = {
          id: 'temp',
          userId: user.id,
          lessonId: id,
          status: 'unlocked',
          notes: [],
          bookmarks: [],
          completedAt: null
        };
      }
    }

    return NextResponse.json({ lesson, progress });
  } catch (err: any) {
    console.error('Fetch lesson error:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { action, noteText } = await request.json();
    const userId = user.id;

    let progress = await prisma.lessonProgress.findUnique({
      where: {
        userId_lessonId: {
          userId,
          lessonId: id
        }
      }
    });

    if (!progress) {
      progress = await prisma.lessonProgress.create({
        data: {
          userId,
          lessonId: id,
          status: 'started',
          notes: [],
          bookmarks: []
        }
      });
    }

    if (action === 'start') {
      if (progress.status !== 'completed') {
        progress = await prisma.lessonProgress.update({
          where: { id: progress.id },
          data: { status: 'started' }
        });
      }
      return NextResponse.json({ success: true, progress });
    }

    if (action === 'complete') {
      const xpResult = await completeUserLesson(userId, id);
      
      const updatedProgress = await prisma.lessonProgress.findUnique({
        where: { id: progress.id }
      });

      return NextResponse.json({
        success: true,
        progress: updatedProgress,
        xpEarned: xpResult.xpEarned,
        levelUp: xpResult.levelUp,
        newLevel: xpResult.newLevel,
      });
    }

    if (action === 'bookmark') {
      const bookmarkId = `bookmark_${id}`;
      let bookmarks: string[] = Array.isArray(progress.bookmarks) ? progress.bookmarks as string[] : [];
      
      if (bookmarks.includes(bookmarkId)) {
        bookmarks = bookmarks.filter((b: string) => b !== bookmarkId);
      } else {
        bookmarks.push(bookmarkId);
      }
      
      progress = await prisma.lessonProgress.update({
        where: { id: progress.id },
        data: { bookmarks }
      });
      return NextResponse.json({ success: true, progress });
    }

    if (action === 'note') {
      if (!noteText) {
        return NextResponse.json({ error: 'Note text required' }, { status: 400 });
      }
      let notes: string[] = Array.isArray(progress.notes) ? progress.notes as string[] : [];
      notes.push(noteText);
      
      progress = await prisma.lessonProgress.update({
        where: { id: progress.id },
        data: { notes }
      });
      return NextResponse.json({ success: true, progress });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (err: any) {
    console.error('Update lesson progress error:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
