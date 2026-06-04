import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'guardian') {
      return NextResponse.json({ error: 'Unauthorized: Guardian access required' }, { status: 401 });
    }

    const students = await prisma.user.findMany({
      where: { guardianId: user.id },
      include: {
        streaks: true,
        userBadges: {
          include: { badge: true }
        },
        quizAttempts: {
          orderBy: { attemptedAt: 'desc' }
        },
        progress: {
          where: { status: 'completed' }
        }
      }
    });

    const studentReports = [];

    for (const student of students) {
      // 1. Calculate course completions
      const enrollments = await prisma.courseEnrollment.findMany({
        where: { userId: student.id }
      });

      const coursesProgress = [];
      for (const enroll of enrollments) {
        const course = await prisma.course.findUnique({
          where: { id: enroll.courseId },
          include: {
            modules: {
              include: { lessons: true }
            }
          }
        });

        if (!course) continue;

        const lessons = course.modules.flatMap(m => m.lessons);
        const lessonIds = lessons.map(l => l.id);

        const completedLessons = student.progress.filter(p => lessonIds.includes(p.lessonId));
        const percent = lessons.length > 0
          ? Math.round((completedLessons.length / lessons.length) * 100)
          : 0;

        coursesProgress.push({
          id: course.id,
          title: course.title,
          progressPercent: percent,
          completedLessons: completedLessons.length,
          totalLessons: lessons.length
        });
      }

      // 2. Weakness Radar
      const radarCategories = {
        'HTML Basics': { correct: 0, total: 0 },
        'HTML Semantics': { correct: 0, total: 0 },
        'CSS Selectors': { correct: 0, total: 0 },
        'Flexbox': { correct: 0, total: 0 },
        'AI Fundamentals': { correct: 0, total: 0 },
      };

      student.quizAttempts.forEach(attempt => {
        let cat: keyof typeof radarCategories | null = null;
        if (attempt.lessonId === 'less_html_intro') cat = 'HTML Basics';
        else if (attempt.lessonId === 'less_html_semantics' || attempt.lessonId === 'less_html_boss') cat = 'HTML Semantics';
        else if (attempt.lessonId === 'less_css_selectors') cat = 'CSS Selectors';
        else if (attempt.lessonId === 'less_css_flexbox' || attempt.lessonId === 'less_css_boss') cat = 'Flexbox';
        else if (attempt.lessonId === 'less_ai_what' || attempt.lessonId === 'less_ai_boss') cat = 'AI Fundamentals';

        if (cat) {
          const correct = Math.round((attempt.score / 100) * attempt.totalQuestions);
          radarCategories[cat].correct += correct;
          radarCategories[cat].total += attempt.totalQuestions;
        }
      });

      const weaknessRadar = Object.entries(radarCategories).map(([name, data]) => {
        const percentage = data.total > 0 ? Math.round((data.correct / data.total) * 100) : 100;
        return {
          subject: name,
          score: percentage,
          totalAttempts: data.total
        };
      });

      studentReports.push({
        id: student.id,
        displayName: student.displayName || student.email?.split('@')[0] || 'Student',
        email: student.email,
        xp: student.xp,
        level: student.level,
        avatarUrl: student.avatarUrl || `https://api.dicebear.com/7.x/pixel-art/svg?seed=${encodeURIComponent(student.id)}`,
        streak: student.streaks[0] || { currentCount: 0, longestStreak: 0 },
        badges: student.userBadges.map(ub => ub.badge),
        courses: coursesProgress,
        weaknessRadar,
        recentAttempts: student.quizAttempts.slice(0, 5)
      });
    }

    return NextResponse.json({ students: studentReports });
  } catch (err: any) {
    console.error('Guardian fetch students error:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'guardian') {
      return NextResponse.json({ error: 'Unauthorized: Guardian access required' }, { status: 401 });
    }

    const { email } = await request.json();
    if (!email) {
      return NextResponse.json({ error: 'Student email is required' }, { status: 400 });
    }

    const student = await prisma.user.findUnique({
      where: { email: email.toLowerCase() }
    });

    if (!student) {
      return NextResponse.json({ error: 'Student email address not registered on GameFide' }, { status: 444 });
    }

    if (student.guardianId && student.guardianId !== user.id) {
      return NextResponse.json({ error: 'This student is already monitored by another guardian' }, { status: 400 });
    }

    // Link the student
    const updatedStudent = await prisma.user.update({
      where: { id: student.id },
      data: { guardianId: user.id }
    });

    // Send notification to the student
    await prisma.notification.create({
      data: {
        userId: student.id,
        title: 'Guardian Linked! 👥',
        message: `Your parent/guardian (${user.name}) has linked their account to monitor your progress. Keep up the great work!`,
      }
    });

    return NextResponse.json({ success: true, student: updatedStudent });
  } catch (err: any) {
    console.error('Guardian link student error:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'guardian') {
      return NextResponse.json({ error: 'Unauthorized: Guardian access required' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const studentId = searchParams.get('studentId');
    if (!studentId) {
      return NextResponse.json({ error: 'Student ID required' }, { status: 400 });
    }

    const student = await prisma.user.findUnique({
      where: { id: studentId }
    });

    if (!student || student.guardianId !== user.id) {
      return NextResponse.json({ error: 'Student not linked' }, { status: 400 });
    }

    // Unlink the student
    await prisma.user.update({
      where: { id: studentId },
      data: { guardianId: null }
    });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error('Guardian unlink student error:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
