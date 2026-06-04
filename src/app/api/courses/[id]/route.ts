import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await getCurrentUser();

    const course = await prisma.course.findUnique({
      where: { id },
      include: {
        modules: {
          orderBy: { order: 'asc' },
          include: {
            lessons: {
              orderBy: { order: 'asc' }
            }
          }
        }
      }
    });

    if (!course) {
      return NextResponse.json({ error: 'Course not found' }, { status: 404 });
    }

    let enrollmentStatus = 'not_enrolled';
    let userProgress: any[] = [];
    if (user) {
      const enrollment = await prisma.courseEnrollment.findUnique({
        where: {
          userId_courseId: {
            userId: user.id,
            courseId: id
          }
        }
      });
      if (enrollment) {
        enrollmentStatus = enrollment.status;
      }

      const lessonIds = course.modules.flatMap(m => m.lessons.map(l => l.id));
      userProgress = await prisma.lessonProgress.findMany({
        where: {
          userId: user.id,
          lessonId: { in: lessonIds }
        }
      });
    }

    const modulesWithLessons = course.modules.map(mod => {
      const lessons = mod.lessons.map(lesson => {
        let status = 'locked';
        if (user) {
          const progress = userProgress.find(lp => lp.lessonId === lesson.id);
          if (progress && progress.status === 'completed') {
            status = 'completed';
          } else {
            status = 'unlocked';
          }
        }
        return {
          ...lesson,
          status,
        };
      });

      return {
        ...mod,
        lessons,
      };
    });

    const { modules, ...courseData } = course;

    return NextResponse.json({
      course: {
        ...courseData,
        enrollmentStatus,
      },
      modules: modulesWithLessons,
    });
  } catch (err: any) {
    console.error('Fetch course detail error:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

// POST endpoint to Enroll in a course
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

    const course = await prisma.course.findUnique({ where: { id } });
    if (!course) {
      return NextResponse.json({ error: 'Course not found' }, { status: 404 });
    }

    const existing = await prisma.courseEnrollment.findUnique({
      where: {
        userId_courseId: {
          userId: user.id,
          courseId: id
        }
      }
    });

    if (existing) {
      return NextResponse.json({ success: true, message: 'Already enrolled' });
    }

    const newEnrollment = await prisma.courseEnrollment.create({
      data: {
        userId: user.id,
        courseId: id,
        status: 'active'
      }
    });

    await prisma.notification.create({
      data: {
        userId: user.id,
        title: 'Enrolled Successfully! 🚀',
        message: `You enrolled in "${course.title}". Start lessons to earn XP and level up!`,
      }
    });

    return NextResponse.json({ success: true, enrollment: newEnrollment });
  } catch (err: any) {
    console.error('Enroll course error:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
