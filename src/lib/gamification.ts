import prisma from './prisma';

function getTodayDate(): Date {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

function getYesterdayDate(): Date {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - 1);
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

export function getLevelForXP(xp: number): number {
  return Math.floor(Math.sqrt(xp / 100)) + 1;
}

export async function initUserQuestsAndStreak(userId: string): Promise<{ streakCount: number; isNewDay: boolean }> {
  const today = getTodayDate();
  const yesterday = getYesterdayDate();
  let isNewDay = false;

  let streak = await prisma.streak.findUnique({ where: { userId } });
  
  if (!streak) {
    streak = await prisma.streak.create({
      data: {
        userId,
        currentCount: 1,
        lastActiveDate: today,
        longestStreak: 1,
      }
    });
    isNewDay = true;
  } else {
    const lastActive = new Date(streak.lastActiveDate);
    if (lastActive.getTime() === yesterday.getTime()) {
      streak = await prisma.streak.update({
        where: { userId },
        data: {
          currentCount: { increment: 1 },
          lastActiveDate: today,
          longestStreak: Math.max(streak.longestStreak, streak.currentCount + 1),
        }
      });
      isNewDay = true;
    } else if (lastActive.getTime() === today.getTime()) {
      // Already active today, nothing to change
    } else {
      await prisma.notification.create({
        data: {
          userId,
          title: 'Welcome Back! 🌟',
          message: `We missed you! Your streak was reset, but we started a fresh flame for you today. Keep going!`,
        }
      });
      
      streak = await prisma.streak.update({
        where: { userId },
        data: {
          currentCount: 1,
          lastActiveDate: today,
        }
      });
      isNewDay = true;
    }
  }

  if (streak.currentCount >= 3) {
    await awardBadge(userId, 'badge_streak_master');
  }

  const activeQuests = await prisma.quest.findMany();
  for (const quest of activeQuests) {
    const existing = await prisma.userQuest.findFirst({
      where: {
        userId,
        questId: quest.id,
        assignedDate: today
      }
    });

    if (!existing) {
      await prisma.userQuest.create({
        data: {
          userId,
          questId: quest.id,
          currentCount: 0,
          status: 'in_progress',
          assignedDate: today,
        }
      });
    }
  }

  return { streakCount: streak.currentCount, isNewDay };
}

export async function awardXP(userId: string, amount: number, reason: string): Promise<{ xpEarned: number; levelUp: boolean; newLevel: number }> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return { xpEarned: 0, levelUp: false, newLevel: 1 };

  const oldLevel = user.level;
  const newXp = user.xp + amount;
  const newLevel = getLevelForXP(newXp);

  await prisma.user.update({
    where: { id: userId },
    data: { xp: newXp, level: newLevel }
  });

  let levelUp = false;
  if (newLevel > oldLevel) {
    levelUp = true;
    await prisma.notification.create({
      data: {
        userId,
        title: 'Level Up! 🎉',
        message: `Congratulations! You reached Level ${newLevel}. Your avatar is glowing!`,
      }
    });

    if (newLevel >= 2) {
      await awardBadge(userId, 'badge_first_step');
    }
  }

  await prisma.xpTransaction.create({
    data: {
      userId,
      amount,
      reason,
    }
  });

  if (newXp >= 3000) {
    await awardBadge(userId, 'badge_explorer');
  }

  return { xpEarned: amount, levelUp, newLevel };
}

async function awardBadge(userId: string, badgeId: string) {
  const badgeExists = await prisma.userBadge.findUnique({
    where: {
      userId_badgeId: {
        userId,
        badgeId
      }
    }
  });
  
  if (!badgeExists) {
    await prisma.userBadge.create({
      data: {
        userId,
        badgeId
      }
    });
    
    const badgeDetails = await prisma.badge.findUnique({ where: { id: badgeId } });
    if (badgeDetails) {
      await prisma.notification.create({
        data: {
          userId,
          title: `Badge Unlocked: ${badgeDetails.title} 🏆`,
          message: `You have earned the "${badgeDetails.title}" badge: ${badgeDetails.description}`,
        }
      });
    }
  }
}

export async function triggerQuestProgress(userId: string, actionType: string, increment: number = 1) {
  const today = getTodayDate();

  const userQuests = await prisma.userQuest.findMany({
    where: {
      userId,
      status: 'in_progress',
      assignedDate: today,
      quest: {
        actionType
      }
    },
    include: { quest: true }
  });

  for (const uq of userQuests) {
    const newCount = uq.currentCount + increment;
    if (newCount >= uq.quest.targetCount) {
      await prisma.userQuest.update({
        where: { id: uq.id },
        data: {
          currentCount: uq.quest.targetCount,
          status: 'claimed' // auto-claiming it
        }
      });

      await prisma.notification.create({
        data: {
          userId,
          title: `Quest Completed: ${uq.quest.title} ⭐`,
          message: `Claimed +${uq.quest.xpReward} XP for completing your quest!`,
        }
      });
      
      await awardXP(userId, uq.quest.xpReward, `Quest Completion: ${uq.quest.title}`);
    } else {
      await prisma.userQuest.update({
        where: { id: uq.id },
        data: { currentCount: newCount }
      });
    }
  }
}

export async function completeUserLesson(userId: string, lessonId: string): Promise<{ xpEarned: number; levelUp: boolean; newLevel: number }> {
  const lesson = await prisma.lesson.findUnique({ where: { id: lessonId } });
  if (!lesson) return { xpEarned: 0, levelUp: false, newLevel: 1 };

  let progress = await prisma.lessonProgress.findUnique({
    where: {
      userId_lessonId: {
        userId,
        lessonId
      }
    }
  });

  let alreadyCompleted = progress?.status === 'completed';

  if (!progress) {
    progress = await prisma.lessonProgress.create({
      data: {
        userId,
        lessonId,
        status: 'completed'
      }
    });
  } else if (!alreadyCompleted) {
    progress = await prisma.lessonProgress.update({
      where: { id: progress.id },
      data: { status: 'completed' }
    });
  }

  let xpResult = { xpEarned: 0, levelUp: false, newLevel: 1 };
  if (!alreadyCompleted) {
    xpResult = await awardXP(userId, lesson.xpReward, `Completed Lesson: ${lesson.title}`);
    
    const completedCount = await prisma.lessonProgress.count({
      where: { userId, status: 'completed' }
    });
    if (completedCount >= 3) {
      await awardBadge(userId, 'badge_fast_learner');
    }
    
    await triggerQuestProgress(userId, 'lesson_complete', 1);
  } else {
    const currentUser = await prisma.user.findUnique({ where: { id: userId } });
    xpResult = {
      xpEarned: 0,
      levelUp: false,
      newLevel: currentUser?.level || 1,
    };
  }

  return xpResult;
}

export async function submitUserQuiz(
  userId: string,
  lessonId: string,
  answers: number[]
): Promise<{
  score: number;
  totalQuestions: number;
  passed: boolean;
  xpEarned: number;
  levelUp: boolean;
  newLevel: number;
  correctAnswers: number[];
}> {
  const questions = await prisma.question.findMany({
    where: { lessonId },
    orderBy: { id: 'asc' }
  });
  
  const totalQuestions = questions.length;
  if (totalQuestions === 0) {
    return { score: 0, totalQuestions: 0, passed: false, xpEarned: 0, levelUp: false, newLevel: 1, correctAnswers: [] };
  }

  let correctCount = 0;
  const correctAnswers: number[] = [];
  questions.forEach((q, idx) => {
    correctAnswers.push(q.correctOptionIndex);
    if (answers[idx] === q.correctOptionIndex) correctCount++;
  });

  const scorePercentage = Math.round((correctCount / totalQuestions) * 100);
  const passed = scorePercentage >= 60;
  const isBossBattle = lessonId.includes('_boss');

  let xpReward = Math.round(scorePercentage * 1.5);
  if (passed) {
    xpReward += 50;
    if (isBossBattle) xpReward += 150;
  }

  await prisma.quizAttempt.create({
    data: {
      userId,
      lessonId,
      score: scorePercentage,
      totalQuestions,
      passed,
      xpEarned: xpReward,
      isBossBattle,
    }
  });

  let xpResult = { xpEarned: 0, levelUp: false, newLevel: 1 };
  if (passed) {
    xpResult = await awardXP(userId, xpReward, `Passed Quiz: ${lessonId.replace('less_', '')} (${scorePercentage}%)`);
    await triggerQuestProgress(userId, 'quiz_pass', 1);
    if (isBossBattle) await awardBadge(userId, 'badge_boss_slayer');
  } else {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    xpResult = { xpEarned: 0, levelUp: false, newLevel: user?.level || 1 };
  }

  return {
    score: scorePercentage,
    totalQuestions,
    passed,
    xpEarned: xpReward,
    levelUp: xpResult.levelUp,
    newLevel: xpResult.newLevel,
    correctAnswers,
  };
}
