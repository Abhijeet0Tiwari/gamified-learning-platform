import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userId = user.id;

    // 1. Get enrollments
    const enrollments = await prisma.courseEnrollment.findMany({
      where: { userId }
    });
    
    // 2. Map courses with completion percentages
    const coursesProgress = [];
    for (const enroll of enrollments) {
      const course = await prisma.course.findUnique({
        where: { id: enroll.courseId },
        include: {
          modules: {
            include: {
              lessons: true
            }
          }
        }
      });
      
      if (!course) continue;

      // Find all modules and lessons for this course
      const lessons = course.modules.flatMap(m => m.lessons);
      const lessonIds = lessons.map(l => l.id);
      
      const completedLessons = await prisma.lessonProgress.findMany({
        where: {
          userId,
          lessonId: { in: lessonIds },
          status: 'completed'
        }
      });

      const percent = lessons.length > 0 
        ? Math.round((completedLessons.length / lessons.length) * 100) 
        : 0;

      coursesProgress.push({
        id: course.id,
        title: course.title,
        description: course.description,
        status: enroll.status,
        progressPercent: percent,
        enrolledAt: enroll.enrolledAt,
        totalLessons: lessons.length,
        completedLessons: completedLessons.length,
      });
    }

    // 3. Quiz statistics for Weakness Radar
    const radarCategories = {
      'HTML Basics': { correct: 0, total: 0 },
      'HTML Semantics': { correct: 0, total: 0 },
      'CSS Selectors': { correct: 0, total: 0 },
      'Flexbox': { correct: 0, total: 0 },
      'AI Fundamentals': { correct: 0, total: 0 },
    };

    const userAttempts = await prisma.quizAttempt.findMany({
      where: { userId }
    });

    userAttempts.forEach(attempt => {
      // Deduce category from lessonId
      let cat: keyof typeof radarCategories | null = null;
      if (attempt.lessonId === 'less_html_intro') cat = 'HTML Basics';
      else if (attempt.lessonId === 'less_html_semantics' || attempt.lessonId === 'less_html_boss') cat = 'HTML Semantics';
      else if (attempt.lessonId === 'less_css_selectors') cat = 'CSS Selectors';
      else if (attempt.lessonId === 'less_css_flexbox' || attempt.lessonId === 'less_css_boss') cat = 'Flexbox';
      else if (attempt.lessonId === 'less_ai_what' || attempt.lessonId === 'less_ai_boss') cat = 'AI Fundamentals';

      if (cat) {
        // Calculate correct questions based on score percentage
        const correct = Math.round((attempt.score / 100) * attempt.totalQuestions);
        radarCategories[cat].correct += correct;
        radarCategories[cat].total += attempt.totalQuestions;
      }
    });

    const weaknessRadar = Object.entries(radarCategories).map(([name, data]) => {
      const percentage = data.total > 0 ? Math.round((data.correct / data.total) * 100) : 100; // default to 100 if no tests done
      return {
        subject: name,
        score: percentage,
        totalAttempts: data.total,
      };
    });

    // 4. Streak info
    const streakRecord = await prisma.streak.findUnique({
      where: { userId }
    });
    const streak = streakRecord || { currentCount: 0, longestStreak: 0 };

    const totalCompletedLessons = await prisma.lessonProgress.count({
      where: { userId, status: 'completed' }
    });

    const badgesCount = await prisma.userBadge.count({
      where: { userId }
    });

    const xpTransactions = await prisma.xpTransaction.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' }
    });

    return NextResponse.json({
      enrolledCourses: coursesProgress,
      weaknessRadar,
      streak,
      totalCompletedLessons,
      badgesCount,
      quizAttempts: userAttempts,
      xpTransactions,
    });
  } catch (err: any) {
    console.error('Get progress error:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
