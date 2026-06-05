import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { syncToNeon } from '@/lib/sync';

// Check if user is Admin
async function isAdmin() {
  const user = await getCurrentUser();
  return user && user.role === 'admin';
}

async function generateSyllabusFromAI(topic: string) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured in the .env file.");
  }
  
  const prompt = `
Generate a gamified learning course syllabus on the topic: "${topic}".
You must respond with a JSON object conforming exactly to this structure:
{
  "title": "Course Title",
  "description": "Short description of the course",
  "xpReward": 500,
  "lessons": [
    {
      "title": "Lesson 1 Title",
      "content": "Lesson 1 rich content, in markdown format (about 3-4 paragraphs with inline code examples or lists).",
      "type": "text",
      "xpReward": 100,
      "questions": [
        {
          "questionText": "Question 1 Prompt?",
          "options": ["Option A", "Option B", "Option C", "Option D"],
          "correctOptionIndex": 0,
          "explanation": "Detailed explanation of why Option A is correct."
        },
        {
          "questionText": "Question 2 Prompt?",
          "options": ["Option A", "Option B", "Option C", "Option D"],
          "correctOptionIndex": 1,
          "explanation": "Detailed explanation of why Option B is correct."
        },
        {
          "questionText": "Question 3 Prompt?",
          "options": ["Option A", "Option B", "Option C", "Option D"],
          "correctOptionIndex": 2,
          "explanation": "Detailed explanation of why Option C is correct."
        }
      ]
    },
    {
      "title": "Lesson 2 Title",
      "content": "Lesson 2 rich content, in markdown format (about 3-4 paragraphs with inline code examples or lists).",
      "type": "text",
      "xpReward": 100,
      "questions": [
        {
          "questionText": "Question 1 Prompt?",
          "options": ["Option A", "Option B", "Option C", "Option D"],
          "correctOptionIndex": 3,
          "explanation": "Detailed explanation of why Option D is correct."
        },
        {
          "questionText": "Question 2 Prompt?",
          "options": ["Option A", "Option B", "Option C", "Option D"],
          "correctOptionIndex": 1,
          "explanation": "Detailed explanation of why Option B is correct."
        },
        {
          "questionText": "Question 3 Prompt?",
          "options": ["Option A", "Option B", "Option C", "Option D"],
          "correctOptionIndex": 2,
          "explanation": "Detailed explanation of why Option C is correct."
        }
      ]
    },
    {
      "title": "Lesson 3 Title (Boss Battle)",
      "content": "Lesson 3 (Boss Battle) rich content, in markdown format (about 3-4 paragraphs with inline code examples or lists). This is the final challenge of the module.",
      "type": "text",
      "xpReward": 200,
      "questions": [
        {
          "questionText": "Boss Question 1 Prompt?",
          "options": ["Option A", "Option B", "Option C", "Option D"],
          "correctOptionIndex": 0,
          "explanation": "Detailed explanation of why Option A is correct."
        },
        {
          "questionText": "Boss Question 2 Prompt?",
          "options": ["Option A", "Option B", "Option C", "Option D"],
          "correctOptionIndex": 1,
          "explanation": "Detailed explanation of why Option B is correct."
        },
        {
          "questionText": "Boss Question 3 Prompt?",
          "options": ["Option A", "Option B", "Option C", "Option D"],
          "correctOptionIndex": 2,
          "explanation": "Detailed explanation of why Option C is correct."
        }
      ]
    }
  ]
}

DO NOT include any markdown code blocks (e.g. \`\`\`json ... \`\`\`) in your output. Just return the raw JSON object string.
`;

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: "application/json"
      }
    })
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Gemini API error: ${errorText}`);
  }

  const data = await response.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error("Empty response from Gemini API");
  }

  return JSON.parse(text.trim());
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

    // Fetch user progress lists
    const dbUsers = await prisma.user.findMany({
      orderBy: { xp: 'desc' },
      select: {
        id: true,
        displayName: true,
        email: true,
        role: true,
        xp: true,
        level: true,
        createdAt: true,
        _count: {
          select: {
            progress: true,
            quizAttempts: true,
          }
        }
      }
    });

    const userProgressList = dbUsers.map(u => ({
      id: u.id,
      displayName: u.displayName || u.email?.split('@')[0] || 'Learner',
      email: u.email,
      role: u.role,
      xp: u.xp,
      level: u.level,
      completedLessons: u._count.progress,
      quizAttemptsCount: u._count.quizAttempts,
      createdAt: u.createdAt,
    }));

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
      usersProgress: userProgressList,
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

    if (action === 'generateAICourse') {
      const { topic } = body;
      if (!topic) {
        return NextResponse.json({ error: 'Topic is required' }, { status: 400 });
      }

      const syllabus = await generateSyllabusFromAI(topic);
      
      const newCourse = await prisma.$transaction(async (tx) => {
        const course = await tx.course.create({
          data: {
            title: syllabus.title,
            description: syllabus.description,
            xpReward: syllabus.xpReward || 500,
            status: 'published'
          }
        });

        // Create default module
        const module = await tx.module.create({
          data: {
            courseId: course.id,
            title: 'Core Fundamentals',
            order: 1
          }
        });

        // Create lessons
        for (let i = 0; i < syllabus.lessons.length; i++) {
          const lData = syllabus.lessons[i];
          const lessonId = i === 2 ? `less_${Date.now()}_boss` : `less_${Date.now()}_${i}`;
          
          const lesson = await tx.lesson.create({
            data: {
              id: lessonId,
              moduleId: module.id,
              title: lData.title,
              content: lData.content,
              type: lData.type || 'text',
              contentUrl: '',
              order: i + 1,
              xpReward: lData.xpReward || 100
            }
          });

          // Create questions
          for (let j = 0; j < lData.questions.length; j++) {
            const qData = lData.questions[j];
            await tx.question.create({
              data: {
                lessonId: lesson.id,
                questionText: qData.questionText,
                options: qData.options,
                correctOptionIndex: Number(qData.correctOptionIndex),
                explanation: qData.explanation || 'No explanation provided.'
              }
            });
          }
        }

        return course;
      });

      await syncToNeon('Course', newCourse);
      return NextResponse.json({ success: true, course: newCourse });
    }

    if (action === 'createCourse') {
      const { title, description, xpReward } = body;
      if (!title || !description) {
        return NextResponse.json({ error: 'Title and description required' }, { status: 400 });
      }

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

      await syncToNeon('Course', newCourse);
      return NextResponse.json({ success: true, course: newCourse });
    }

    if (action === 'createLesson') {
      const { moduleId, title, content, type, xpReward } = body;
      if (!moduleId || !title || !content) {
        return NextResponse.json({ error: 'Module, Title, and Content are required' }, { status: 400 });
      }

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

      await syncToNeon('Lesson', newLesson);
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
          options, 
          correctOptionIndex: Number(correctOptionIndex),
          explanation: explanation || 'No explanation provided.',
        }
      });

      await syncToNeon('Question', newQuestion);
      return NextResponse.json({ success: true, question: newQuestion });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (err: any) {
    console.error('Admin POST action error:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
