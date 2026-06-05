# Gamified Learning Platform: MVP Presentation Guide

**Duration**: 10 Minutes
**Audience**: Invigilator / Evaluator
**Goal**: Pinpoint the exact capabilities, tech stack, and key pieces of code that drive the platform, demonstrating a clear understanding of the project's mechanics.

---

## 1. Project Pitch (1 Minute)
**"Duolingo for Tech Skills."**
This project is a fully-functional, gamified learning platform built to teach complex topics (like Web Dev and AI) using engaging, high-retention mechanics. Instead of just reading text or watching videos, users maintain daily streaks, earn XP, complete quests, unlock badges, and fight "Boss Battles" to prove their knowledge.

## 2. Tech Stack & Architecture (1 Minute)
**Modern, Type-Safe, Full-Stack Architecture**
*   **Frontend**: Next.js 16 (App Router), React 19, Tailwind CSS v4.
*   **State Management**: Zustand (Global Game State, Sound API).
*   **Backend**: Next.js Server Components and API Routes (Node.js).
*   **Database**: SQLite (via `better-sqlite3`), interacted with using **Prisma ORM**.
*   **Authentication**: NextAuth.js (`@auth/prisma-adapter`).

**Data Flow Architecture:**
1.  **Client (React/Zustand)** requests lesson data or submits quiz answers.
2.  **Next.js API Route / Server Component** receives the request.
3.  **Gamification Engine (`lib/gamification.ts`)** processes the business logic (XP, Streaks, Quests).
4.  **Prisma** updates the SQLite database.
5.  **Response** is sent back to the Client, triggering Zustand UI updates (Confetti, XP Toasts, Level Up Sounds).

---

## 3. Database Schema (2 Minutes)
The database structure is the backbone of the tracking system. Key Models defined in `prisma/schema.prisma`:

*   **Users**: Standard auth + `xp`, `level`, `role`.
*   **Content Hierarchy**: `Course` → `Module` → `Lesson` → `Question`.
*   **Progress Tracking**: `LessonProgress` (tracks bookmarks/completion) and `QuizAttempt` (tracks boss battle scores).
*   **Gamification Ledgers**:
    *   `Streak`: Tracks current and longest daily active days.
    *   `UserQuest`: Tracks daily/weekly objectives (e.g., "Complete 3 lessons").
    *   `UserBadge`: Achievements unlocked.
    *   `XpTransaction`: Ledger of every single XP gain.

---

## 4. Key Functionality & Code Structure (4 Minutes)

### A. The Gamification Engine (`src/lib/gamification.ts`)
This is the core business logic. It handles the side-effects of a user completing an action.

*Key Snippet - Awarding XP:*
```typescript
// src/lib/gamification.ts
export async function awardXP(userId: string, amount: number, reason: string) {
  // 1. Fetch user & calculate new level
  const user = await prisma.user.findUnique({ where: { id: userId } });
  const newXp = user.xp + amount;
  const newLevel = Math.floor(Math.sqrt(newXp / 100)) + 1; // Leveling Formula

  // 2. Update user stats
  await prisma.user.update({
    where: { id: userId },
    data: { xp: newXp, level: newLevel }
  });

  // 3. Trigger level-up logic and create transaction
  let levelUp = newLevel > user.level;
  if (levelUp) {
    await prisma.notification.create({ /* ... */ });
  }
  await prisma.xpTransaction.create({ data: { userId, amount, reason } });

  return { xpEarned: amount, levelUp, newLevel };
}
```

### B. Global State & Micro-Interactions (`src/lib/store.ts`)
We use Zustand to manage the UI state of gamification globally. When the backend awards XP, the frontend reads this and triggers visual and audio feedback.

*Key Snippet - Audio API Integration:*
```typescript
// src/lib/store.ts
export const useGameStore = create<GameState>((set, get) => ({
  // ... state ...
  playSound: (type) => {
    // 100% self-contained audio using Web Audio API (No .mp3 files needed!)
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    const ctx = new AudioCtx();

    if (type === 'level-up') {
      // Plays an upward arpeggio C-E-G-C
      const notes = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99, 1046.50];
      notes.forEach((freq, idx) => { /* Oscillator logic */ });
    }
  }
}));
```

### C. Lesson & Boss Battle Flow (`src/app/quiz/[id]/page.tsx` & `api/lessons/[id]`)
1.  **Lesson Consumption:** User reads content or watches a video in `src/app/player/[lessonId]/page.tsx`.
2.  **Completion:** Calling `POST /api/lessons/[id]` triggers `completeUserLesson()` in the Gamification Engine, which updates streaks, quests, and awards XP.
3.  **Boss Battle:** If it's a module end, the user faces a quiz. The `submitUserQuiz` function checks answers, calculates dynamic XP (score-based + Boss Bonus), and awards a Badge if passed.

---

## 5. MVP Feature Checklist (2 Minutes)
To prove the platform works, demonstrate these specific features:
1.  **Auth Flow**: Sign up/in via the landing page (`/auth`).
2.  **Dashboard**: Show the `StreakBadge`, `QuestCard`, and User Level (`/dashboard`).
3.  **Content Consumption**: Start a lesson and complete it. Point out the `XPToast` popup and the sound effect.
4.  **The Feedback Loop**: Check the dashboard again to show the updated Streak and Quest progression.
5.  **Boss Battle**: Complete a quiz (`/quiz/[id]`). Show the dynamic health bar logic and the final Reward Modal with Confetti (`ConfettiCanvas.tsx`).

## 6. Summary for Invigilator
*   **Scaleable:** The strict separation of the Gamification Engine (`lib/gamification.ts`) from the API routes means we could easily swap Next.js API routes for a dedicated microservice event bus (Kafka/RabbitMQ) in the future.
*   **Performant:** Web Audio API prevents asset loading bottlenecks. Prisma efficiently manages relational data. Next.js handles fast routing and server-side rendering.