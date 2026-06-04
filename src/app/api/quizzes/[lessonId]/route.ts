import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { submitUserQuiz } from '@/lib/gamification';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ lessonId: string }> }
) {
  try {
    const { lessonId } = await params;
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const questions = await prisma.question.findMany({
      where: { lessonId },
      orderBy: { id: 'asc' }
    });
    
    const isBossBattle = lessonId.includes('_boss');

    const sanitizedQuestions = questions.map(q => ({
      id: q.id,
      questionText: q.questionText,
      options: q.options,
    }));

    return NextResponse.json({
      lessonId,
      isBossBattle,
      questions: sanitizedQuestions,
    });
  } catch (err: any) {
    console.error('Fetch quiz error:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ lessonId: string }> }
) {
  try {
    const { lessonId } = await params;
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { answers } = await request.json(); 
    if (!answers || !Array.isArray(answers)) {
      return NextResponse.json({ error: 'Invalid answers format' }, { status: 400 });
    }

    const result = await submitUserQuiz(user.id, lessonId, answers);

    const questions = await prisma.question.findMany({
      where: { lessonId },
      orderBy: { id: 'asc' }
    });

    const questionsWithFeedback = questions.map((q, idx) => ({
      id: q.id,
      questionText: q.questionText,
      options: q.options,
      correctOptionIndex: q.correctOptionIndex,
      userAnswerIndex: answers[idx],
      isCorrect: q.correctOptionIndex === answers[idx],
      explanation: q.explanation,
    }));

    return NextResponse.json({
      ...result,
      questionsFeedback: questionsWithFeedback,
    });
  } catch (err: any) {
    console.error('Submit quiz error:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
