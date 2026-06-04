import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import prisma from '@/lib/prisma';

// Check if user is Admin
async function isAdmin() {
  const user = await getCurrentUser();
  return user && user.role === 'admin';
}

export async function GET() {
  try {
    if (!await isAdmin()) {
      return NextResponse.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
    }

    // Compute basic analytics
    const totalUsers = await prisma.user.count();
    const totalCourses = await prisma.course.count();
    const totalLessons = await prisma.lesson.count();
    const totalQuizAttempts = await prisma.quizAttempt.count();
    
    const xpTransactions = await prisma.xpTransaction.findMany();
    const totalXPAwarded = xpTransactions.reduce((acc, tx) => acc + tx.amount, 0);

    // Get active counts per course
    const courses = await prisma.course.findMany({
      include: {
        _count: {
          select: { enrollments: true }
        }
      }
    });

    const courseStats = courses.map(c => ({
      title: c.title,
      enrollments: c._count.enrollments,
    }));

    const dbCourses = await prisma.course.findMany({
      orderBy: { createdAt: 'desc' }
    });
    const dbModules = await prisma.module.findMany({
      orderBy: { order: 'asc' }
    });
    const dbLessons = await prisma.lesson.findMany({
      orderBy: { order: 'asc' }
    });

    return NextResponse.json({
      analytics: {
        totalUsers,
        totalCourses,
        totalLessons,
        totalQuizAttempts,
        totalXPAwarded,
        courseStats,
      },
      courses: dbCourses,
      modules: dbModules,
      lessons: dbLessons,
    });
  } catch (err: any) {
    console.error('Admin analytics error:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    if (!await isAdmin()) {
      return NextResponse.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
    }

    const body = await request.json();
    const { action } = body;

    if (action === 'createCourse') {
      const { title, description, xpReward } = body;
      if (!title || !description) {
        return NextResponse.json({ error: 'Title and description required' }, { status: 400 });
      }

      // Create course and default module inside a transaction
      const newCourse = await prisma.course.create({
        data: {
          title,
          description,
          status: 'published',
          xpReward: Number(xpReward) || 500,
          modules: {
            create: {
              title: 'Core Fundamentals',
              order: 1,
            }
          }
        }
      });

      return NextResponse.json({ success: true, course: newCourse });
    }

    if (action === 'createLesson') {
      const { moduleId, title, content, type, xpReward } = body;
      if (!moduleId || !title || !content) {
        return NextResponse.json({ error: 'Module, Title, and Content are required' }, { status: 400 });
      }

      // Count existing lessons in module to set order
      const existingCount = await prisma.lesson.count({
        where: { moduleId }
      });

      const newLesson = await prisma.lesson.create({
        data: {
          moduleId,
          title,
          content,
          type: type || 'text',
          contentUrl: '',
          order: existingCount + 1,
          xpReward: Number(xpReward) || 100,
        }
      });

      return NextResponse.json({ success: true, lesson: newLesson });
    }

    if (action === 'createQuestion') {
      const { lessonId, questionText, options, correctOptionIndex, explanation } = body;
      if (!lessonId || !questionText || !options || correctOptionIndex === undefined) {
        return NextResponse.json({ error: 'Lesson, Question, Options, and Correct Index required' }, { status: 400 });
      }

      const newQuestion = await prisma.question.create({
        data: {
          lessonId,
          questionText,
          options, // Array of strings (Prisma Json)
          correctOptionIndex: Number(correctOptionIndex),
          explanation: explanation || 'No explanation provided.',
        }
      });

      return NextResponse.json({ success: true, question: newQuestion });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (err: any) {
    console.error('Admin POST action error:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
