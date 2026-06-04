# Gamified Learning Platform: Product & Engineering Specification

## 1. Product Summary
A personalized, gamified learning platform designed to combine the motivational loops of Duolingo with the educational depth of Coursera. The platform drives user engagement and measurable learning outcomes through structured courses, adaptive difficulty, branching skill trees, and real-time social leaderboards.

## 2. Feature Breakdown by Pillar

### A. Learning Pillar
- **Course Catalog & Structure:** Hierarchical organization of Courses → Modules → Lessons.
- **Multimodal Content:** Support for video, text, image, and audio-based lessons.
- **Interactive Assessments:** Practice questions, quizzes, assignments, and tasks.
- **Study Aids:** Downloadable resources, bookmarks, notes, and progress resumption.
- **Tracking:** Completion tracking at lesson, module, and course levels.

### B. Gamification Pillar
- **Progression Engine:** XP points, leveling up, rank tiers, and a skill tree/mastery map.
- **Engagement Drivers:** Daily quests, weekly challenges, streaks, and leaderboards.
- **Rewards System:** Badges, achievements, reward chests, unlockable avatars, and cosmetic themes.
- **High-Stakes Events:** "Boss challenge" quizzes at the end of modules with completion rewards.

### C. Personalization Pillar
- **Adaptive Learning:** Recommended next lessons, adaptive difficulty pacing, and weak-topic detection.
- **Tailored Quests & Reminders:** Personalized quests based on performance, comeback reminders for lapsed users, and tailored rewards.

### D. Social Pillar
- **Community & Competition:** Friends/following system, team missions, group leaderboards, and 1v1 challenges.
- **Collaboration:** Study rooms, achievement sharing, and community comments/reactions.

### E. Admin / Content Pillar
- **Content Creation:** Course authoring tools, quiz builder, and a centralized question bank.
- **Operations:** Reward rule editor, user moderation tools, and an announcement system.
- **Analytics:** User analytics dashboard and A/B testing support for engagement features.

## 3. Joyful UX System
- **Micro-Interactions:** XP animation after every correct answer, confetti bursts on milestones, hover/tap effects.
- **Celebrations:** Level-up celebration modals, streak flame effects, avatar glow upon leveling up, reward chest unlocking animations.
- **Progress Visibility:** Progress bar pulse near completion, quest completion tickers on the dashboard.
- **Positive Reinforcement:** "One more step" suggestion after lesson completion, optional sound cues for rewards.
- **Design Philosophy:** Reward quickly, keep feedback visible, use surprise sparingly, never punish harshly for misses.

## 4. Unique Differentiators
1. **Adaptive Quest Engine:** Dynamically generates missions (e.g., "revise weak topic", "finish a boss challenge") based on user state.
2. **Skill Tree Mastery Map:** Visual, branching progression paths (Fundamentals → Basics → Intermediate → Applied → Advanced).
3. **Boss Battle Quizzes:** End-of-module high-stakes assessments with mixed questions, time limits, and bonus XP.
4. **Comeback Mode:** Soft re-entry for returning users with reduced difficulty, "return bonus" XP, and no guilt-heavy UI.
5. **Knowledge Loot:** Post-completion unlocks like flashcards, cheatsheets, and hidden mini-challenges.
6. **Weakness Radar:** Visual representation of weak concepts, retry recommendations, and mastery percentages.

## 5. System Architecture
**Web/Mobile App** → **API Gateway / BFF** → **Microservices / Modular Monolith**

**Data Layer:**
- **Primary Database:** PostgreSQL (for relational data: users, content, progress).
- **Caching & Key-Value:** Redis (for session management, leaderboards, rate limiting).
- **Object Storage:** S3-compatible storage (for media, avatars, attachments).
- **Event Bus:** Kafka / RabbitMQ (for asynchronous event-driven workflows like gamification and notifications).

## 6. Backend Services
- **Auth Service:** Registration, login, JWT/session management, password reset, role-based access control, OAuth.
- **User Profile Service:** Profile info, avatars, preferences, learning goals, streak state, progress summary.
- **Content Service:** Management and delivery of courses, modules, lessons, tags, and media metadata.
- **Learning Session Service:** State management of current lessons, bookmarks, notes, watch/read progress, and completion logging.
- **Assessment Service:** Quiz generation, answer evaluation, score calculation, and explanation logic.
- **Gamification Engine:** XP calculation, level progression, badge evaluation, streak updates, quest tracking, and loot box drops.
- **Recommendation Service:** Next lesson suggestions, Weakness Radar data, personalized quests.
- **Notification Service:** Delivery of email, push, and in-app alerts (streak reminders, comeback nudges).
- **Analytics/Event Service:** Event ingestion, user behavior tracking, funnel/retention analysis.
- **Admin Service:** Content management workflows, user moderation, reward configuration, and admin dashboards.

## 7. Frontend Structure
```text
/src
├── auth/            # Login, Registration, Password Reset
├── dashboard/       # Main user dashboard, active quests, streak status
├── catalog/         # Course discovery and search
├── course/          # Course overview, module list, syllabus
├── lesson-player/   # Video/Text player, interactive components
├── quiz/            # Assessment interface, boss battles
├── gamification/    # Skill tree, badges, reward modals
├── profile/         # User settings, stats, avatars
├── leaderboard/     # Global and friend rankings
├── admin/           # Content authoring, analytics dashboards
└── shared/          # Reusable components
    ├── Button, ProgressBar, StreakBadge, XPToast, RewardModal
    ├── CourseCard, QuestCard, LeaderboardList, AvatarFrame
    └── SkillNode, EmptyState, SkeletonLoader
```

## 8. Database Schema (Core Tables)
- **Users:** `users` (id, email, password_hash, role, created_at), `user_profiles` (user_id, display_name, avatar_url, preferences).
- **Content:** `courses` (id, title, description, status), `modules` (id, course_id, order), `lessons` (id, module_id, type, content_url), `lesson_assets`, `questions`.
- **Learning State:** `course_enrollments` (user_id, course_id, status), `lesson_progress` (user_id, lesson_id, status, resume_data), `quiz_attempts` (user_id, quiz_id, score).
- **Gamification:** `xp_transactions` (user_id, amount, reason), `levels` (id, xp_threshold), `badges`, `user_badges`, `streaks` (user_id, current_count, last_active), `quests`, `user_quests`.
- **Social & System:** `leaderboard_snapshots`, `notifications`, `events`, `skill_nodes`, `user_skill_progress`.

## 9. Event Flows
**Lesson Completion Flow:**
1. Frontend sends `POST /lessons/:id/complete`.
2. Learning Session Service saves progress and publishes `lesson.completed` event.
3. **Subscribers React:**
   - Gamification Engine: Awards XP, updates streak, checks for badges.
   - Recommendation Service: Updates next lesson suggestion.
   - Notification Service: Queues XP/Badge reward alerts.
4. Frontend receives success response, polls or receives WebSocket event for XP/Badge updates, and refreshes dashboard.

**Quiz Submission Flow:**
1. Frontend sends `POST /quizzes/:quizId/submit`.
2. Assessment Service calculates score, saves to `quiz_attempts`, publishes `quiz.submitted`.
3. **Subscribers React:**
   - Gamification Engine: Awards XP (including bonus for Boss Battles).
   - Recommendation Service: Updates Mastery Profile and Weakness Radar.
   - Leaderboard Service: Updates rankings.
4. Frontend displays Reward Modal and refreshed stats.

## 10. API Map
**Auth:**
- `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `POST /auth/refresh`

**User:**
- `GET /me`, `PATCH /me/profile`, `GET /me/progress`, `GET /me/rewards`

**Content:**
- `GET /courses`, `GET /courses/:id`, `GET /courses/:id/modules`, `GET /lessons/:id`

**Learning:**
- `POST /lessons/:id/start`, `POST /lessons/:id/complete`, `POST /progress/bookmark`, `POST /progress/note`

**Assessment:**
- `GET /quizzes/:lessonId`, `POST /quizzes/:quizId/submit`, `GET /quizzes/:quizId/result`

**Gamification:**
- `GET /gamification/dashboard`, `GET /gamification/quests`, `POST /gamification/reward-claim`, `GET /gamification/leaderboard`, `GET /gamification/badges`

**Notifications:**
- `GET /notifications`, `PATCH /notifications/:id/read`

**Admin:**
- `POST /admin/courses`, `POST /admin/lessons`, `POST /admin/questions`, `PATCH /admin/rewards`, `GET /admin/analytics`

## 11. Screen-by-Screen Wireframe Mapping

| Screen | Goal | Key Components | API Calls | Events Emitted |
|---|---|---|---|---|
| **Landing** | Conversion | Hero, Value Props, Testimonials | None | `page_view` |
| **Auth** | Sign In/Up | Auth Form, OAuth Buttons | `POST /auth/login` | `user_login` |
| **Dashboard** | Overview | StreakBadge, QuestCard, CourseCard | `GET /me`, `GET /gamification/quests` | `dashboard_view` |
| **Catalog** | Discovery | Search, Filters, CourseCard | `GET /courses` | `catalog_search` |
| **Course Detail**| Enrollment | Syllabus, ProgressBar, Enroll Btn | `GET /courses/:id` | `course_viewed` |
| **Lesson Player**| Content Consumption | Video/Text Player, XPToast, Next Btn| `GET /lessons/:id`, `POST /lessons/:id/complete` | `lesson.started`, `lesson.completed` |
| **Quiz Screen** | Assessment | Question Card, Timer (Boss), Submit | `GET /quizzes/:lessonId`, `POST /quizzes/:quizId/submit` | `quiz.submitted` |
| **Reward Modal** | Joyful UX | Confetti, Loot Box animation, XP gain | `POST /gamification/reward-claim` | `reward_claimed` |
| **Skill Tree** | Mastery Viz | SkillNode mapping, Mastery % | `GET /me/progress` | `skill_tree_view` |
| **Leaderboard** | Social | Rank List, AvatarFrame | `GET /gamification/leaderboard` | `leaderboard_view` |
| **Profile** | Identity/Stats | Avatar Editor, Badges, Weakness Radar| `GET /me`, `PATCH /me/profile` | `profile_updated` |

## 12. Non-Functional Requirements
- **Performance:** Lazy loading for video/heavy assets, Redis caching for leaderboards/dashboard, CDN (Cloudflare/AWS CloudFront) for media.
- **Security:** HTTP-only cookies for JWT or secure session management, strict RBAC, rate limiting on APIs, sanitized inputs to prevent XSS/SQLi.
- **Scalability:** Event-driven architecture decouples heavy game logic from synchronous API requests, read replicas for heavy read traffic (catalog).
- **Reliability:** Idempotent endpoints for progress submission (prevent duplicate XP), dead-letter queues for failed events, audit tables for XP/currency.
- **Accessibility:** WCAG 2.1 AA compliance, keyboard navigability, screen reader support, `prefers-reduced-motion` respecting CSS.

## 13. Tech Stack
- **Frontend:** React + Next.js (App Router), Tailwind CSS, Zustand (state), TanStack Query (data fetching), Framer Motion (animations).
- **Backend:** Node.js with NestJS (preferred for modular architecture) or Express.
- **Database:** PostgreSQL (primary), Redis (cache/queues).
- **Event Bus:** RabbitMQ or Redis Streams (BullMQ).
- **Infrastructure:** AWS S3 or Cloudflare R2 (storage).
- **Analytics:** PostHog or Mixpanel for event tracking and funnels.

## 14. MVP Scope
- User Auth & Profile creation.
- Content browsing and lesson consumption (Video/Text).
- Basic quiz functionality.
- Core gamification: XP awarding, fixed streaks, simple leveling.
- Dashboard with progress tracking.
- Monolith architecture (no event bus initially, synchronous XP awarding).

## 15. Advanced Scope
- Boss Battles with timers and mixed questions.
- Skill Tree / Mastery Map visualization.
- Adaptive Quests & Weakness Radar (Recommendation Service).
- Social features: Friend challenges, study rooms, team missions.
- Comeback Mode and Knowledge Loot.
- Microservices breakout and Kafka/RabbitMQ implementation.

## 16. Implementation Risks and Edge Cases
- **XP Farming/Cheating:** Users might try to spoof lesson completion or quiz submissions. *Mitigation:* Server-side validation of time spent, rate limiting, and server-side scoring only.
- **Leaderboard Performance:** Real-time global leaderboards are computationally expensive. *Mitigation:* Use Redis sorted sets, cache frequently, and partition by leagues/tiers.
- **State Synchronization:** Handling offline progress or dropped connections during quizzes. *Mitigation:* LocalStorage caching and sync queue on reconnection.
- **Event Duplication:** Network retries causing double XP. *Mitigation:* Ensure all gamification event handlers are strictly idempotent using UUIDs for attempts.

## 17. Recommended Build Order
1. **Foundation:** Database schema, Auth Service, and CI/CD pipelines.
2. **Content Core:** Content Service (CRUD for courses/lessons) and Admin UI.
3. **Learning Engine:** Lesson Player, Learning Session Service (progress tracking).
4. **Assessment Engine:** Quizzes, scoring logic, Assessment Service.
5. **Gamification V1:** XP system, Levels, Streaks, basic Dashboard UI.
6. **Polishing & UX:** Framer Motion animations, Reward Modals, sound cues.
7. **Social & Advanced Gamification:** Leaderboards, Badges, Skill Tree.
8. **Personalization:** Adaptive Quests, Weakness Radar, Comeback Mode.
