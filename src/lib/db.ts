import fs from 'fs';
import path from 'path';

// Define DB Types
export interface User {
  id: string;
  email: string;
  passwordHash: string;
  role: 'admin' | 'learner';
  displayName: string;
  avatarUrl: string;
  xp: number;
  level: number;
  preferences: {
    soundEffects: boolean;
    reducedMotion: boolean;
  };
  createdAt: string;
}

export interface Course {
  id: string;
  title: string;
  description: string;
  status: 'published' | 'draft';
  xpReward: number;
}

export interface Module {
  id: string;
  courseId: string;
  title: string;
  order: number;
}

export interface Lesson {
  id: string;
  moduleId: string;
  title: string;
  content: string;
  type: 'video' | 'text' | 'audio';
  contentUrl: string;
  order: number;
  xpReward: number;
}

export interface Question {
  id: string;
  lessonId: string;
  questionText: string;
  options: string[];
  correctOptionIndex: number;
  explanation: string;
}

export interface CourseEnrollment {
  id: string;
  userId: string;
  courseId: string;
  status: 'active' | 'completed';
  enrolledAt: string;
}

export interface LessonProgress {
  id: string;
  userId: string;
  lessonId: string;
  status: 'started' | 'completed';
  notes: string[];
  bookmarks: string[];
  completedAt?: string;
}

export interface QuizAttempt {
  id: string;
  userId: string;
  lessonId: string;
  score: number;
  totalQuestions: number;
  passed: boolean;
  xpEarned: number;
  attemptedAt: string;
  isBossBattle: boolean;
}

export interface Streak {
  id: string;
  userId: string;
  currentCount: number;
  lastActiveDate: string; // YYYY-MM-DD
  longestStreak: number;
}

export interface Quest {
  id: string;
  title: string;
  description: string;
  targetCount: number;
  xpReward: number;
  type: 'daily' | 'weekly';
  actionType: 'lesson_complete' | 'quiz_pass' | 'streak_active';
}

export interface UserQuest {
  id: string;
  userId: string;
  questId: string;
  currentCount: number;
  status: 'in_progress' | 'completed' | 'claimed';
  assignedDate: string; // YYYY-MM-DD
}

export interface Badge {
  id: string;
  title: string;
  description: string;
  icon: string;
  xpRequired: number;
}

export interface UserBadge {
  id: string;
  userId: string;
  badgeId: string;
  earnedAt: string;
}

export interface XPTransaction {
  id: string;
  userId: string;
  amount: number;
  reason: string;
  createdAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

// Full DB Schema
export interface DatabaseSchema {
  users: User[];
  courses: Course[];
  modules: Module[];
  lessons: Lesson[];
  questions: Question[];
  courseEnrollments: CourseEnrollment[];
  lessonProgress: LessonProgress[];
  quizAttempts: QuizAttempt[];
  streaks: Streak[];
  quests: Quest[];
  userQuests: UserQuest[];
  badges: Badge[];
  userBadges: UserBadge[];
  xpTransactions: XPTransaction[];
  notifications: Notification[];
}

const DB_FILE = path.join(process.cwd(), 'db.json');

// Get initial seed DB data
function getSeedDB(): DatabaseSchema {
  return {
    users: [],
    courses: [
      {
        id: 'course_web_dev',
        title: 'Web Development Foundations',
        description: 'Master HTML5, CSS3, and the basics of building responsive layouts. Includes interactive challenges and final module boss fights!',
        status: 'published',
        xpReward: 800,
      },
      {
        id: 'course_intro_ai',
        title: 'Intro to Artificial Intelligence',
        description: 'Dive into neural networks, machine learning algorithms, and prompt engineering from scratch.',
        status: 'published',
        xpReward: 800,
      },
    ],
    modules: [
      { id: 'mod_html', courseId: 'course_web_dev', title: 'HTML Essentials', order: 1 },
      { id: 'mod_css', courseId: 'course_web_dev', title: 'CSS Stylesheets', order: 2 },
      { id: 'mod_ai_basics', courseId: 'course_intro_ai', title: 'AI Fundamentals', order: 1 },
    ],
    lessons: [
      {
        id: 'less_html_intro',
        moduleId: 'mod_html',
        title: 'Introduction to HTML5',
        content: `HTML (HyperText Markup Language) is the backbone of all websites. It uses structured tags to define headings, paragraphs, links, images, and other content.\n\n### Key HTML Concepts:\n1. **Elements & Tags:** HTML elements consist of a start tag, content, and an end tag. E.g., \`<h1>Welcome</h1>\`.\n2. **Attributes:** Provide additional details about elements. E.g., \`<a href="https://google.com">Google</a>\`.\n3. **Document Structure:** Every HTML page starts with \`<!DOCTYPE html>\` followed by \`<html>\`, \`<head>\` (meta-information), and \`<body>\` (visible page content).\n\nRead through the concepts and test your knowledge in the module's interactive quiz.`,
        type: 'text',
        contentUrl: '',
        order: 1,
        xpReward: 100,
      },
      {
        id: 'less_html_semantics',
        moduleId: 'mod_html',
        title: 'Semantic Tags & Forms',
        content: `Semantic HTML elements clearly describe their meaning in a human- and machine-readable way. Instead of using generic \`<div>\` containers everywhere, semantic tags help search engines (SEO) and screen readers (Accessibility) understand your page structure.\n\n### Popular Semantic Tags:\n- \`<header>\` & \`<footer>\`: Header/footer sections.\n- \`<nav>\`: Navigation blocks.\n- \`<main>\`: The primary content of the document.\n- \`<article>\` & \`<section>\`: Self-contained content blocks.\n- \`<aside>\`: Sidebar info.\n\n### Form Elements:\nForms gather inputs using inputs (\`<input type="text">\`), buttons, checkboxes, and radio lists wrapped in a \`<form>\` tag.`,
        type: 'text',
        contentUrl: '',
        order: 2,
        xpReward: 100,
      },
      {
        id: 'less_html_boss',
        moduleId: 'mod_html',
        title: 'HTML Boss Challenge',
        content: `🔥 Warning: End-of-Module Boss Battle! 🔥\n\nYou are about to face the **HTML Golem**. This is a timed challenge containing mixed questions covering HTML structures, formatting, links, images, and semantic layout tags. \n\n*Defeating the HTML Golem yields 250 XP and a chance to unlock the "Boss Slayer" Badge!*`,
        type: 'text',
        contentUrl: '',
        order: 3,
        xpReward: 250,
      },
      {
        id: 'less_css_selectors',
        moduleId: 'mod_css',
        title: 'CSS Selectors & Colors',
        content: `CSS (Cascading Style Sheets) governs how HTML elements look on screen.\n\n### Selectors:\n1. **Element Selector:** Targets tags directly, e.g., \`p { color: blue; }\`.\n2. **Class Selector:** Targets custom class names using a dot, e.g., \`.card { padding: 10px; }\`.\n3. **ID Selector:** Targets a unique ID using a hash, e.g., \`#header { background: black; }\`.\n\n### Cascade & Specificity:\nCSS resolves rule conflicts by specificity (ID > Class > Tag) and order (rules declared lower in stylesheet overwrite rules higher up).`,
        type: 'text',
        contentUrl: '',
        order: 1,
        xpReward: 100,
      },
      {
        id: 'less_css_flexbox',
        moduleId: 'mod_css',
        title: 'Flexbox Layouts',
        content: `Flexbox is a one-dimensional layout model that makes it easy to align items in rows or columns.\n\n### Key Flex Properties:\n- \`display: flex;\`: Turn an element into a flex container.\n- \`flex-direction\`: \`row\` (default) or \`column\`.\n- \`justify-content\`: Aligns items along the main axis (\`flex-start\`, \`center\`, \`space-between\`, \`space-around\`).\n- \`align-items\`: Aligns items along the cross axis (\`flex-start\`, \`center\`, \`stretch\`).\n\nFlexbox is incredibly responsive and simplifies spacing inside cards, navigation headers, and responsive content grids.`,
        type: 'text',
        contentUrl: '',
        order: 2,
        xpReward: 100,
      },
      {
        id: 'less_css_boss',
        moduleId: 'mod_css',
        title: 'CSS Boss Challenge',
        content: `🔥 Warning: End-of-Module Boss Battle! 🔥\n\nYou are about to confront the **Grid Dragon**. In this timed challenge, you will prove your knowledge of selectors, specificity, flexbox alignments, grid lines, and layouts.\n\n*Defeating the Grid Dragon yields 250 XP!*`,
        type: 'text',
        contentUrl: '',
        order: 3,
        xpReward: 250,
      },
      {
        id: 'less_ai_what',
        moduleId: 'mod_ai_basics',
        title: 'What is Artificial Intelligence?',
        content: `Artificial Intelligence (AI) refers to the simulation of human intelligence processes by machines, especially computer systems.\n\n### Three Levels of AI:\n1. **Artificial Narrow Intelligence (ANI):** Goal-oriented AI designed for specific tasks (e.g. Siri, chess computers, recommendation filters). This is the only type of AI in existence today.\n2. **Artificial General Intelligence (AGI):** Hypothetical AI that can perform any intellectual task that a human can.\n3. **Artificial Superintelligence (ASI):** AI that surpasses human capability in all aspects.\n\nModern AI is powered heavily by **Machine Learning (ML)**, where systems learn patterns from massive datasets without explicit programming.`,
        type: 'text',
        contentUrl: '',
        order: 1,
        xpReward: 100,
      },
      {
        id: 'less_ai_boss',
        moduleId: 'mod_ai_basics',
        title: 'AI Basics Boss Challenge',
        content: `🔥 Warning: End-of-Module Boss Battle! 🔥\n\nYou are confronting the **Neural Hivemind**. Test your knowledge of ANI, machine learning pathways, training models, and datasets.\n\n*Defeating the Neural Hivemind yields 250 XP!*`,
        type: 'text',
        contentUrl: '',
        order: 2,
        xpReward: 250,
      },
    ],
    questions: [
      {
        id: 'q_html_intro_1',
        lessonId: 'less_html_intro',
        questionText: 'What does HTML stand for?',
        options: [
          'HyperText Markup Language',
          'HyperTech Makeup Language',
          'HighText Mark Language',
          'Home Tool Markup Language',
        ],
        correctOptionIndex: 0,
        explanation: 'HTML stands for HyperText Markup Language. It defines the structure of web pages.',
      },
      {
        id: 'q_html_intro_2',
        lessonId: 'less_html_intro',
        questionText: 'Which HTML element represents the largest heading?',
        options: ['<h6>', '<heading>', '<h1>', '<head>'],
        correctOptionIndex: 2,
        explanation: '<h1> is the largest and most important heading tag. <h6> is the smallest.',
      },
      {
        id: 'q_html_semantics_1',
        lessonId: 'less_html_semantics',
        questionText: 'Which tag is a semantic element that represents the main header of a section or page?',
        options: ['<div>', '<header>', '<head>', '<top>'],
        correctOptionIndex: 1,
        explanation: '<header> is a semantic element representing introductory or navigational container details.',
      },
      {
        id: 'q_html_semantics_2',
        lessonId: 'less_html_semantics',
        questionText: 'Which input type is used to collect multi-line text input in a form?',
        options: ['<input type="multiline">', '<input type="text">', '<textarea>', '<textbox>'],
        correctOptionIndex: 2,
        explanation: '<textarea> is a standalone tag used for multi-line inputs, whereas <input type="text"> is for single-line text.',
      },
      {
        id: 'q_html_boss_1',
        lessonId: 'less_html_boss',
        questionText: 'Identify the correct HTML structure sequence from top to bottom:',
        options: [
          '<html> -> <head> -> <body>',
          '<!DOCTYPE html> -> <html> -> <head> -> <body>',
          '<body> -> <head> -> <html>',
          '<!DOCTYPE html> -> <body> -> <head> -> <html>',
        ],
        correctOptionIndex: 1,
        explanation: 'The correct HTML document structure starts with <!DOCTYPE html> followed by <html>, containing <head> and then <body>.',
      },
      {
        id: 'q_html_boss_2',
        lessonId: 'less_html_boss',
        questionText: 'What is the correct HTML element for inserting an image?',
        options: [
          '<img href="image.gif" alt="MyImage">',
          '<image src="image.gif" alt="MyImage">',
          '<img src="image.gif" alt="MyImage">',
          '<src="image.gif" alt="MyImage">',
        ],
        correctOptionIndex: 2,
        explanation: 'The <img> tag uses the "src" attribute to locate the image and "alt" for screen reader descriptions.',
      },
      {
        id: 'q_html_boss_3',
        lessonId: 'less_html_boss',
        questionText: 'Which HTML5 element is used to display video directly in a webpage?',
        options: ['<media>', '<video>', '<movie>', '<embed>'],
        correctOptionIndex: 1,
        explanation: 'The <video> tag is native to HTML5 and supports standard formats like MP4, WebM, and Ogg.',
      },
      {
        id: 'q_css_sel_1',
        lessonId: 'less_css_selectors',
        questionText: 'How do you target elements with a class named "button" in CSS?',
        options: ['#button', '.button', 'button', '*button'],
        correctOptionIndex: 1,
        explanation: 'In CSS selectors, classes are prefixed with a dot (.) and IDs are prefixed with a hash (#).',
      },
      {
        id: 'q_css_flex_1',
        lessonId: 'less_css_flexbox',
        questionText: 'Which property aligns flex items along the vertical cross axis when the flex-direction is row?',
        options: ['justify-content', 'align-items', 'align-content', 'flex-wrap'],
        correctOptionIndex: 1,
        explanation: 'align-items handles spacing/alignment on the cross axis (vertical in row layouts), whereas justify-content aligns along the main axis.',
      },
      {
        id: 'q_css_boss_1',
        lessonId: 'less_css_boss',
        questionText: 'Which selector type has the highest styling specificity?',
        options: ['Inline styles (style="...")', 'ID Selectors (#my-id)', 'Class Selectors (.my-class)', 'Element Selectors (p)'],
        correctOptionIndex: 0,
        explanation: 'Inline styles hold the highest specificity, followed by IDs, Classes, and finally HTML elements.',
      },
      {
        id: 'q_css_boss_2',
        lessonId: 'less_css_boss',
        questionText: 'What is the default value of the flex-direction property?',
        options: ['column', 'row', 'row-reverse', 'stretch'],
        correctOptionIndex: 1,
        explanation: 'By default, a flex container lays out its items horizontally, which is "row".',
      },
      {
        id: 'q_ai_intro_1',
        lessonId: 'less_ai_what',
        questionText: 'Which level of Artificial Intelligence matches Siri, translation bots, and chess software?',
        options: [
          'Artificial Narrow Intelligence (ANI)',
          'Artificial General Intelligence (AGI)',
          'Artificial Superintelligence (ASI)',
          'Deep Neural Hivemind',
        ],
        correctOptionIndex: 0,
        explanation: 'ANI is designed for specific tasks. All current real-world AI applications are Narrow AI (ANI).',
      },
      {
        id: 'q_ai_boss_1',
        lessonId: 'less_ai_boss',
        questionText: 'What is the core method of Machine Learning?',
        options: [
          'Hardcoding every logical branch in code',
          'Training algorithms on massive datasets to let them discover underlying patterns',
          'Replacing CPU processes with manual human lookups',
          'Running queries directly on databases without indexes',
        ],
        correctOptionIndex: 1,
        explanation: 'Machine Learning trains statistical models on large datasets so they adapt and generalize to new inputs.',
      },
      {
        id: 'q_ai_boss_2',
        lessonId: 'less_ai_boss',
        questionText: 'What is a neural network model primarily inspired by?',
        options: [
          'Biological nerve nodes and brain connections in animals',
          'Relational databases and table relations',
          'Optical fiber network cables',
          'Quantum mechanical particles',
        ],
        correctOptionIndex: 0,
        explanation: 'Neural networks are loosely modeled after the structural pathways and synapses of human neurons.',
      },
    ],
    courseEnrollments: [],
    lessonProgress: [],
    quizAttempts: [],
    streaks: [],
    quests: [
      {
        id: 'quest_daily_lesson',
        title: 'Daily Reader',
        description: 'Complete 1 lesson today to keep your mind sharp',
        targetCount: 1,
        xpReward: 100,
        type: 'daily',
        actionType: 'lesson_complete',
      },
      {
        id: 'quest_daily_quiz',
        title: 'Daily Brain Buster',
        description: 'Pass 1 quiz today',
        targetCount: 1,
        xpReward: 150,
        type: 'daily',
        actionType: 'quiz_pass',
      },
      {
        id: 'quest_weekly_warrior',
        title: 'Weekly Warrior',
        description: 'Complete 4 lessons this week',
        targetCount: 4,
        xpReward: 400,
        type: 'weekly',
        actionType: 'lesson_complete',
      },
      {
        id: 'quest_weekly_boss',
        title: 'Raid Master',
        description: 'Defeat 1 boss battle challenge this week',
        targetCount: 1,
        xpReward: 500,
        type: 'weekly',
        actionType: 'quiz_pass',
      },
    ],
    userQuests: [],
    badges: [
      {
        id: 'badge_first_step',
        title: 'First Step',
        description: 'Reach Level 2',
        icon: '🏆',
        xpRequired: 1000,
      },
      {
        id: 'badge_fast_learner',
        title: 'Fast Learner',
        description: 'Unlock by completing 3 lessons',
        icon: '⚡',
        xpRequired: 300,
      },
      {
        id: 'badge_boss_slayer',
        title: 'Boss Slayer',
        description: 'Defeat your first end-of-module boss battle',
        icon: '⚔️',
        xpRequired: 500,
      },
      {
        id: 'badge_streak_master',
        title: 'Streak Master',
        description: 'Reach a streak of 3 consecutive days',
        icon: '🔥',
        xpRequired: 200,
      },
      {
        id: 'badge_explorer',
        title: 'Fullstack Explorer',
        description: 'Earn 3000 XP in courses',
        icon: '🌍',
        xpRequired: 3000,
      },
    ],
    userBadges: [],
    xpTransactions: [],
    notifications: [],
  };
}

// Read DB helper
export function readDB(): DatabaseSchema {
  try {
    if (!fs.existsSync(DB_FILE)) {
      const initialDB = getSeedDB();
      fs.writeFileSync(DB_FILE, JSON.stringify(initialDB, null, 2), 'utf-8');
      return initialDB;
    }
    const data = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(data) as DatabaseSchema;
    
    // Ensure all base structures are present
    const baseKeys: (keyof DatabaseSchema)[] = [
      'users', 'courses', 'modules', 'lessons', 'questions', 
      'courseEnrollments', 'lessonProgress', 'quizAttempts', 
      'streaks', 'quests', 'userQuests', 'badges', 'userBadges', 
      'xpTransactions', 'notifications'
    ];
    let changed = false;
    baseKeys.forEach(k => {
      if (!parsed[k]) {
        parsed[k] = [] as any;
        changed = true;
      }
    });
    
    // Auto-seed courses/lessons if empty
    if (parsed.courses.length === 0) {
      const seed = getSeedDB();
      parsed.courses = seed.courses;
      parsed.modules = seed.modules;
      parsed.lessons = seed.lessons;
      parsed.questions = seed.questions;
      parsed.quests = seed.quests;
      parsed.badges = seed.badges;
      changed = true;
    }

    if (changed) {
      fs.writeFileSync(DB_FILE, JSON.stringify(parsed, null, 2), 'utf-8');
    }
    
    return parsed;
  } catch (err) {
    console.error('Error reading JSON DB, fallback to seed:', err);
    return getSeedDB();
  }
}

// Write DB helper
export function writeDB(db: DatabaseSchema): void {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error writing JSON DB:', err);
  }
}

// Helper to update User level based on XP
export function getLevelForXP(xp: number): number {
  let level = 1;
  let accumulatedXP = 0;
  // Level scaling: Level 1 -> 2 needs 500 XP, 2 -> 3 needs 1000 XP, 3 -> 4 needs 1500 XP, etc.
  while (true) {
    const xpNeededForNext = level * 500;
    if (xp >= accumulatedXP + xpNeededForNext) {
      accumulatedXP += xpNeededForNext;
      level++;
    } else {
      break;
    }
  }
  return level;
}
