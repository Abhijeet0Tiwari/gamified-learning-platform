# Gamified Learning Platform - Architecture & Codebase Map

This document maps out the key components, architecture, and files of the Next.js Gamified Learning Platform.

## 1. High-Level Architecture
The project is built as a monolithic web application using the modern React stack:
- **Framework:** Next.js (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS
- **Database:** SQLite (via Prisma ORM)
- **State Management:** Zustand
- **Authentication:** NextAuth.js

## 2. Key Directories & Files Mapping

### A. The Database Layer (Prisma)
- **File:** `prisma/schema.prisma`
- **Role:** The source of truth for the data model. It defines the tables and relationships for Users, Content (Courses, Modules, Lessons, Questions), Learning State (Enrollments, Progress, Quizzes), and Gamification (Streaks, Quests, Badges, XP).
- **Key Mechanism:** Uses standard Prisma schema definition. NextAuth tables (`Account`, `Session`, `User`) are integrated alongside custom tables.

### B. The Gamification Engine (Core Logic)
- **File:** `src/lib/gamification.ts`
- **Role:** Handles all the business logic for the gamified elements.
- **Key Functions:**
  - `awardXP()`: Calculates new level, updates user XP, triggers level-up notifications, and checks for badges.
  - `initUserQuestsAndStreak()`: Manages daily streaks and assigns daily/weekly quests.
  - `completeUserLesson()`: Marks lessons complete and triggers XP rewards and quest progress.
  - `submitUserQuiz()`: Evaluates quiz answers, calculates score, and awards bonus XP for passing or boss battles.

### C. Global State Management (Zustand)
- **File:** `src/lib/store.ts`
- **Role:** Manages the client-side "game state" and UI feedback that needs to be accessed globally.
- **Key Working:**
  - Stores the current `user` object.
  - Controls UI overlays like `levelUpModal`, `xpEarnedToast`, and `confettiTriggered`.
  - Implements a self-contained Web Audio API synthesizer (`playSound`) for game sound effects (correct, incorrect, level-up) without needing external audio files.

### D. Authentication (NextAuth)
- **File:** `src/lib/auth.ts`
- **Role:** Configures how users log in and session handling.
- **Key Working:** Uses `@auth/prisma-adapter` to connect NextAuth to the Prisma database. Supports Google OAuth and custom Credentials (mainly for testing/demo purposes, auto-registering users).

### E. The API Layer (Backend Endpoints)
- **Directory:** `src/app/api/`
- **Role:** Next.js Route Handlers serving as the backend REST API for the frontend components.
- **Key Endpoints:**
  - `api/auth/...`: Handled by NextAuth.
  - `api/courses/[id]/route.ts`: Fetches course details, modules, and lessons.
  - `api/lessons/[id]/route.ts`: Handles fetching lesson content and `POST` for completing a lesson (which calls `completeUserLesson` from `gamification.ts`).
  - `api/quizzes/[lessonId]/route.ts`: `POST` endpoint to submit quiz answers (calls `submitUserQuiz`).
  - `api/gamification/dashboard/route.ts`: Aggregates user stats, streak, badges, and active quests for the dashboard.

### F. The Frontend Pages (UI)
- **Directory:** `src/app/`
- **Role:** The user-facing Next.js Server and Client Components.
- **Key Pages:**
  - `dashboard/page.tsx`: The main user hub showing progress and active quests.
  - `catalog/page.tsx`: Course discovery.
  - `player/[lessonId]/page.tsx`: The lesson consumption interface.
  - `quiz/[id]/page.tsx`: The assessment interface.
  - `skill-tree/page.tsx`: Visual representation of mastery.

### G. Shared Components
- **Directory:** `src/components/shared/`
- **Role:** Reusable UI elements, particularly those related to gamification feedback.
- **Key Components:**
  - `XPToast.tsx`: A pop-up showing XP gained.
  - `LevelUpModal.tsx`: A celebration screen when a user levels up.
  - `ConfettiCanvas.tsx`: Triggers visual confetti for major achievements.

## 3. Typical Data Flow (Example: Completing a Lesson)
1. **User Action:** The user clicks "Complete Lesson" on the frontend (`src/app/player/[lessonId]/page.tsx`).
2. **API Call:** The frontend sends a `POST` request to `src/app/api/lessons/[id]/route.ts`.
3. **Business Logic:** The API route calls `completeUserLesson()` in `src/lib/gamification.ts`.
4. **Database Update:** The gamification engine updates the `LessonProgress`, calculates XP, and updates the `User` table via Prisma.
5. **Response:** The API returns the result (e.g., `{ xpEarned: 100, levelUp: true }`).
6. **UI Update:** The frontend receives the response and uses the Zustand store (`src/lib/store.ts`) to trigger `showXPToast()` and optionally `showLevelUp()`, providing immediate visual and auditory feedback to the user.
