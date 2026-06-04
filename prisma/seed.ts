import 'dotenv/config';
import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';
import fs from 'fs';
import path from 'path';

const connectionString = `${process.env.DATABASE_URL}`;
const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  const dbJsonPath = path.join(process.cwd(), 'db.json');
  const dbData = JSON.parse(fs.readFileSync(dbJsonPath, 'utf8'));

  console.log('Starting seed...');

  // 1. Seed Courses
  for (const course of dbData.courses) {
    await prisma.course.upsert({
      where: { id: course.id },
      update: {},
      create: {
        id: course.id,
        title: course.title,
        description: course.description,
        status: course.status,
        xpReward: course.xpReward,
      },
    });
  }
  console.log('Seeded courses.');

  // 2. Seed Modules
  for (const mod of dbData.modules) {
    await prisma.module.upsert({
      where: { id: mod.id },
      update: {},
      create: {
        id: mod.id,
        title: mod.title,
        order: mod.order,
        courseId: mod.courseId,
      },
    });
  }
  console.log('Seeded modules.');

  // 3. Seed Lessons
  for (const lesson of dbData.lessons) {
    await prisma.lesson.upsert({
      where: { id: lesson.id },
      update: {},
      create: {
        id: lesson.id,
        title: lesson.title,
        content: lesson.content,
        type: lesson.type,
        contentUrl: lesson.contentUrl,
        order: lesson.order,
        xpReward: lesson.xpReward,
        moduleId: lesson.moduleId,
      },
    });
  }
  console.log('Seeded lessons.');

  // 4. Seed Questions
  for (const question of dbData.questions) {
    await prisma.question.upsert({
      where: { id: question.id },
      update: {},
      create: {
        id: question.id,
        questionText: question.questionText,
        options: question.options,
        correctOptionIndex: question.correctOptionIndex,
        explanation: question.explanation,
        lessonId: question.lessonId,
      },
    });
  }
  console.log('Seeded questions.');

  // 5. Seed Quests
  for (const quest of dbData.quests) {
    await prisma.quest.upsert({
      where: { id: quest.id },
      update: {},
      create: {
        id: quest.id,
        title: quest.title,
        description: quest.description,
        targetCount: quest.targetCount,
        xpReward: quest.xpReward,
        type: quest.type,
        actionType: quest.actionType,
      },
    });
  }
  console.log('Seeded quests.');

  // 6. Seed Badges
  for (const badge of dbData.badges) {
    await prisma.badge.upsert({
      where: { id: badge.id },
      update: {},
      create: {
        id: badge.id,
        title: badge.title,
        description: badge.description,
        icon: badge.icon,
        xpRequired: badge.xpRequired,
      },
    });
  }
  console.log('Seeded badges.');

  console.log('Seeding finished.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
