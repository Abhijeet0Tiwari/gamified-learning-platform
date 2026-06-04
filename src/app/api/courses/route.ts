import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function GET() {
  try {
    const user = await getCurrentUser();
    const publishedCourses = await prisma.course.findMany({
      where: { status: 'published' },
      include: {
        modules: {
          include: {
            lessons: true,
          }
        },
      }
    });

    let enrollments: any[] = [];
    if (user) {
      enrollments = await prisma.courseEnrollment.findMany({
        where: { userId: user.id }
      });
    }

    const coursesWithEnrollment = publishedCourses.map(course => {
      let enrollmentStatus = 'not_enrolled';
      if (user) {
        const enrollment = enrollments.find(e => e.courseId === course.id);
        if (enrollment) {
          enrollmentStatus = enrollment.status;
        }
      }

      // Count modules and lessons
      const modulesCount = course.modules.length;
      const lessonsCount = course.modules.reduce((acc, mod) => acc + mod.lessons.length, 0);

      // Remove nested modules from response to keep it light like the original
      const { modules, ...courseData } = course;

      return {
        ...courseData,
        enrollmentStatus,
        modulesCount,
        lessonsCount,
      };
    });

    return NextResponse.json({ courses: coursesWithEnrollment });
  } catch (err: any) {
    console.error('Fetch courses error:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
