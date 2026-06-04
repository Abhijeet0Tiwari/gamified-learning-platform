'use client';

import { useEffect, useState } from 'react';
import { useGameStore } from '@/lib/store';
import { ShieldCheck, BarChart3, PlusCircle, AlertCircle, Sparkles, BookOpen, HelpCircle, Users, Trophy } from 'lucide-react';
import { useRouter } from 'next/navigation';
import ProgressBar from '@/components/shared/ProgressBar';

interface Analytics {
  totalUsers: number;
  totalCourses: number;
  totalLessons: number;
  totalQuizAttempts: number;
  totalXPAwarded: number;
  courseStats: Array<{ title: string; enrollments: number }>;
}

interface DropdownItem {
  id: string;
  title: string;
}

interface UserProgress {
  id: string;
  displayName: string;
  email: string;
  role: string;
  xp: number;
  level: number;
  completedLessons: number;
  quizAttemptsCount: number;
  createdAt: string;
}

export default function AdminConsole() {
  const { user, playSound, showXPToast } = useGameStore();
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<'stats' | 'ai-seeder' | 'course' | 'lesson' | 'question'>('stats');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Data lists
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [courses, setCourses] = useState<DropdownItem[]>([]);
  const [modules, setModules] = useState<any[]>([]);
  const [lessons, setLessons] = useState<DropdownItem[]>([]);
  const [usersProgress, setUsersProgress] = useState<UserProgress[]>([]);

  // Form states: AI Course Seeder
  const [aiTopic, setAiTopic] = useState('');
  const [generatingAI, setGeneratingAI] = useState(false);

  // Form states: Create Course
  const [cTitle, setCTitle] = useState('');
  const [cDesc, setCDesc] = useState('');
  const [cXPReward, setCXPReward] = useState('500');

  // Form states: Create Lesson
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [lTitle, setLTitle] = useState('');
  const [lContent, setLContent] = useState('');
  const [lType, setLType] = useState<'text' | 'video'>('text');
  const [lXPReward, setLXPReward] = useState('100');

  // Form states: Create Question
  const [selectedLessonId, setSelectedLessonId] = useState('');
  const [qText, setQText] = useState('');
  const [qOptions, setQOptions] = useState<string[]>(['', '', '', '']);
  const [qCorrectIdx, setQCorrectIdx] = useState('0');
  const [qExplanation, setQExplanation] = useState('');

  const [actionLoading, setActionLoading] = useState(false);

  const fetchAdminData = async () => {
    try {
      const res = await fetch('/api/admin');
      if (!res.ok) {
        router.push('/dashboard');
        return;
      }
      const data = await res.json();
      setAnalytics(data.analytics);
      setCourses(data.courses || []);
      setModules(data.modules || []);
      setLessons(data.lessons || []);
      setUsersProgress(data.usersProgress || []);

      if (data.courses?.length > 0) {
        setSelectedCourseId(data.courses[0].id);
      }
      if (data.lessons?.length > 0) {
        setSelectedLessonId(data.lessons[0].id);
      }
    } catch (e) {
      console.error(e);
      router.push('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.role !== 'admin') {
      router.push('/dashboard');
      return;
    }
    fetchAdminData();
  }, [user]);

  const handleGenerateAICourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiTopic.trim()) return;
    setGeneratingAI(true);
    setError('');
    playSound('click');

    try {
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generateAICourse',
          topic: aiTopic.trim(),
        }),
      });

      if (!res.ok) {
        const d = await res.json();
        setError(d.error || 'Failed to generate course using Gemini AI.');
      } else {
        const d = await res.json();
        setAiTopic('');
        showXPToast(0, `AI successfully generated "${d.course.title}"!`);
        setActiveTab('stats');
        await fetchAdminData();
      }
    } catch (err) {
      setError('Connection failed. Verify your Gemini API Key configuration.');
    } finally {
      setGeneratingAI(false);
    }
  };

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cTitle.trim() || !cDesc.trim()) return;
    setActionLoading(true);
    setError('');
    playSound('click');

    try {
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'createCourse',
          title: cTitle.trim(),
          description: cDesc.trim(),
          xpReward: Number(cXPReward),
        }),
      });

      if (!res.ok) {
        const d = await res.json();
        setError(d.error || 'Failed to create course');
      } else {
        setCTitle('');
        setCDesc('');
        showXPToast(0, 'Course & initial module created!');
        await fetchAdminData();
      }
    } catch (err) {
      setError('Connection failed.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCreateLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourseId || !lTitle.trim() || !lContent.trim()) return;
    setActionLoading(true);
    setError('');
    playSound('click');

    const matchingModule = modules.find(m => m.courseId === selectedCourseId);
    if (!matchingModule) {
      setError('No active modules found for this course. Please seed first.');
      setActionLoading(false);
      return;
    }

    try {
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'createLesson',
          moduleId: matchingModule.id,
          title: lTitle.trim(),
          content: lContent.trim(),
          type: lType,
          xpReward: Number(lXPReward),
        }),
      });

      if (!res.ok) {
        const d = await res.json();
        setError(d.error || 'Failed to create lesson');
      } else {
        setLTitle('');
        setLContent('');
        showXPToast(0, 'Lesson successfully added to course!');
        await fetchAdminData();
      }
    } catch (err) {
      setError('Connection failed.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCreateQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLessonId || !qText.trim() || qOptions.some(o => !o.trim())) return;
    setActionLoading(true);
    setError('');
    playSound('click');

    try {
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'createQuestion',
          lessonId: selectedLessonId,
          questionText: qText.trim(),
          options: qOptions.map(o => o.trim()),
          correctOptionIndex: Number(qCorrectIdx),
          explanation: qExplanation.trim(),
        }),
      });

      if (!res.ok) {
        const d = await res.json();
        setError(d.error || 'Failed to add question');
      } else {
        setQText('');
        setQOptions(['', '', '', '']);
        setQExplanation('');
        showXPToast(0, 'Question successfully added to question bank!');
        await fetchAdminData();
      }
    } catch (err) {
      setError('Connection failed.');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading || !analytics) {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-violet-500 border-t-transparent"></div>
        <p className="mt-4 text-sm text-zinc-500">Loading admin operations...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      
      {/* Title */}
      <div className="flex items-center gap-3">
        <div className="h-12 w-12 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400">
          <ShieldCheck className="h-6 w-6" />
        </div>
        <div>
          <h2 className="text-3xl font-extrabold text-white">Administrative Console</h2>
          <p className="text-zinc-400 text-sm mt-0.5">
            Overview learner activities, generate courses via Gemini AI, and configure curriculums.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-zinc-900 pb-3">
        {[
          { id: 'stats', label: 'Stats Analytics', icon: BarChart3 },
          { id: 'ai-seeder', label: 'Gemini AI Seeder', icon: Sparkles },
          { id: 'course', label: 'Create Course', icon: PlusCircle },
          { id: 'lesson', label: 'Add Lesson', icon: BookOpen },
          { id: 'question', label: 'Quiz Builder', icon: HelpCircle },
        ].map(tab => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => {
                playSound('click');
                setActiveTab(tab.id as any);
                setError('');
              }}
              className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                  : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/60'
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Error alert */}
      {error && (
        <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs animate-pulse">
          <AlertCircle className="h-4.5 w-4.5" />
          <p className="font-semibold">{error}</p>
        </div>
      )}

      {/* TAB CONTENT: Stats Analytics */}
      {activeTab === 'stats' && (
        <div className="space-y-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: 'Total Learners', val: analytics.totalUsers, icon: Users },
              { label: 'Active Courses', val: analytics.totalCourses, icon: BookOpen },
              { label: 'Total Lessons', val: analytics.totalLessons, icon: PlusCircle },
              { label: 'XP Distributed', val: analytics.totalXPAwarded, icon: Trophy },
            ].map((card, idx) => (
              <div key={idx} className="glass-panel border border-zinc-800 rounded-2xl p-5 text-left relative overflow-hidden">
                <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest block">
                  {card.label}
                </span>
                <span className="text-2xl font-black text-white block mt-2">{card.val}</span>
              </div>
            ))}
          </div>

          {/* User Progress Tracking Section */}
          <div className="glass-panel border border-zinc-800 rounded-3xl p-5 text-left overflow-x-auto">
            <h3 className="text-base font-bold text-zinc-200 mb-4 flex items-center gap-2">
              <Users className="h-4.5 w-4.5 text-rose-400" />
              Learner Progress Tracking
            </h3>
            
            <table className="w-full text-xs text-zinc-300 min-w-[700px]">
              <thead>
                <tr className="border-b border-zinc-900 text-zinc-500 text-[10px] font-black uppercase tracking-wider">
                  <th className="py-3 text-left">Learner</th>
                  <th className="py-3 text-left">Email</th>
                  <th className="py-3 text-center">Role</th>
                  <th className="py-3 text-center">Level</th>
                  <th className="py-3 text-center">Completed Lessons</th>
                  <th className="py-3 text-center">Quizzes Taken</th>
                  <th className="py-3 text-right">Total XP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-900">
                {usersProgress.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-6 text-center text-zinc-500">No active learners registered.</td>
                  </tr>
                ) : (
                  usersProgress.map(student => (
                    <tr key={student.id} className="hover:bg-zinc-900/25">
                      <td className="py-3.5 font-bold text-zinc-100">{student.displayName}</td>
                      <td className="py-3.5 text-zinc-400">{student.email}</td>
                      <td className="py-3.5 text-center">
                        <span className={`px-2 py-0.5 rounded-[6px] text-[10px] font-extrabold uppercase ${
                          student.role === 'admin' ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' :
                          student.role === 'guardian' ? 'bg-orange-500/10 text-orange-400 border border-orange-500/20' :
                          'bg-violet-500/10 text-violet-400 border border-violet-500/20'
                        }`}>
                          {student.role}
                        </span>
                      </td>
                      <td className="py-3.5 text-center font-bold text-violet-400">LV {student.level}</td>
                      <td className="py-3.5 text-center text-zinc-400 font-semibold">{student.completedLessons}</td>
                      <td className="py-3.5 text-center text-zinc-400 font-semibold">{student.quizAttemptsCount}</td>
                      <td className="py-3.5 text-right font-black text-white">{student.xp} XP</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Enrollments distribution */}
          <div className="glass-panel border border-zinc-800 rounded-3xl p-5 text-left">
            <h3 className="text-base font-bold text-zinc-200 mb-4">Course Enrollment Metrics</h3>
            <div className="space-y-4">
              {analytics.courseStats.map((stat, idx) => (
                <div key={idx} className="space-y-1.5">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-zinc-300 font-semibold">{stat.title}</span>
                    <span className="text-rose-400 font-bold">{stat.enrollments} Enrolled</span>
                  </div>
                  <ProgressBar
                    value={analytics.totalUsers > 0 ? (stat.enrollments / analytics.totalUsers) * 100 : 0}
                    color="rose"
                    size="sm"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT: AI Seeder */}
      {activeTab === 'ai-seeder' && (
        <div className="glass-panel border border-zinc-800 rounded-3xl p-6 text-left max-w-xl relative overflow-hidden">
          <div className="absolute right-0 top-0 h-40 w-40 rounded-full bg-violet-600/5 blur-[80px]" />
          
          <div className="flex items-center gap-2 mb-4">
            <Sparkles className="h-5 w-5 text-violet-400 animate-pulse" />
            <h3 className="text-lg font-bold text-zinc-100">Gemini AI Syllabus Generator</h3>
          </div>
          <p className="text-zinc-400 text-xs mb-6 leading-relaxed">
            Enter any technical learning topic. The system will connect to the Gemini API, automatically format a comprehensive course, generate 3 full-text lessons, and build associated practice quiz questions.
          </p>

          <form onSubmit={handleGenerateAICourse} className="space-y-5">
            <div>
              <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1.5 pl-0.5">
                Target Topic / Subject
              </label>
              <input
                type="text"
                required
                disabled={generatingAI}
                placeholder="e.g. Next.js App Router, Docker Containers, Git branching, React hooks"
                value={aiTopic}
                onChange={(e) => setAiTopic(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl py-3 px-4 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-violet-500/50 transition-all disabled:opacity-50"
              />
            </div>

            <button
              type="submit"
              disabled={generatingAI || !aiTopic.trim()}
              className="w-full py-3.5 px-4 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white font-bold text-xs shadow-md transition-all cursor-pointer flex items-center justify-center gap-1.5"
            >
              {generatingAI ? (
                <>
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent mr-1"></div>
                  Generating Course Nodes with Gemini AI...
                </>
              ) : (
                <>
                  <Sparkles className="h-4.5 w-4.5" />
                  GENERATE SYLLABUS PATHWAYS
                </>
              )}
            </button>
          </form>
        </div>
      )}

      {/* TAB CONTENT: Create Course */}
      {activeTab === 'course' && (
        <div className="glass-panel border border-zinc-800 rounded-3xl p-6 text-left max-w-xl">
          <form onSubmit={handleCreateCourse} className="space-y-5">
            <div>
              <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1.5 pl-0.5">
                COURSE SYLLABUS TITLE
              </label>
              <input
                type="text"
                required
                placeholder="React Advanced Mechanics"
                value={cTitle}
                onChange={(e) => setCTitle(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl py-3 px-4 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-rose-500/50 transition-all"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1.5 pl-0.5">
                SYLLABUS DESCRIPTION
              </label>
              <textarea
                required
                placeholder="Dive into hooks, context, state optimization, and compiler actions."
                value={cDesc}
                onChange={(e) => setCDesc(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl p-3 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-rose-500/50 transition-all resize-none h-24"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1.5 pl-0.5">
                COURSE COMPLETE XP REWARD
              </label>
              <input
                type="number"
                required
                value={cXPReward}
                onChange={(e) => setCXPReward(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl py-3 px-4 text-xs text-white focus:outline-none focus:border-rose-500/50 transition-all"
              />
            </div>

            <button
              type="submit"
              disabled={actionLoading}
              className="w-full py-3 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white font-bold text-xs shadow-md transition-all cursor-pointer flex items-center justify-center"
            >
              {actionLoading ? 'Creating Course...' : 'CREATE PATH & MODULE'}
            </button>
          </form>
        </div>
      )}

      {/* TAB CONTENT: Add Lesson */}
      {activeTab === 'lesson' && (
        <div className="glass-panel border border-zinc-800 rounded-3xl p-6 text-left max-w-xl">
          <form onSubmit={handleCreateLesson} className="space-y-5">
            <div>
              <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1.5 pl-0.5">
                SELECT TARGET COURSE
              </label>
              <select
                value={selectedCourseId}
                onChange={(e) => setSelectedCourseId(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl py-3 px-4 text-xs text-zinc-300 focus:outline-none focus:border-rose-500/50 transition-all"
              >
                {courses.map(c => (
                  <option key={c.id} value={c.id}>{c.title}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1.5 pl-0.5">
                LESSON SUBJECT TITLE
              </label>
              <input
                type="text"
                required
                placeholder="React Hooks & UseState"
                value={lTitle}
                onChange={(e) => setLTitle(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl py-3 px-4 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-rose-500/50 transition-all"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1.5 pl-0.5">
                LESSON CONTENT (MARKDOWN TEXT)
              </label>
              <textarea
                required
                placeholder="React utilizes hooks to trigger renders. UseState creates state..."
                value={lContent}
                onChange={(e) => setLContent(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl p-3 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-rose-500/50 transition-all resize-none h-32"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1.5 pl-0.5">
                  LESSON MEDIA TYPE
                </label>
                <select
                  value={lType}
                  onChange={(e) => setLType(e.target.value as any)}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl py-3 px-4 text-xs text-zinc-300 focus:outline-none focus:border-rose-500/50 transition-all"
                >
                  <option value="text">Text Article</option>
                  <option value="video">Video Lecture</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1.5 pl-0.5">
                  XP VALUATION
                </label>
                <input
                  type="number"
                  required
                  value={lXPReward}
                  onChange={(e) => setLXPReward(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl py-3 px-4 text-xs text-white focus:outline-none focus:border-rose-500/50 transition-all"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={actionLoading || courses.length === 0}
              className="w-full py-3 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white font-bold text-xs shadow-md transition-all cursor-pointer flex items-center justify-center"
            >
              {actionLoading ? 'Creating Lesson...' : 'SAVE MODULE LESSON'}
            </button>
          </form>
        </div>
      )}

      {/* TAB CONTENT: Quiz Builder */}
      {activeTab === 'question' && (
        <div className="glass-panel border border-zinc-800 rounded-3xl p-6 text-left max-w-xl">
          <form onSubmit={handleCreateQuestion} className="space-y-5">
            <div>
              <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1.5 pl-0.5">
                SELECT PARENT LESSON
              </label>
              <select
                value={selectedLessonId}
                onChange={(e) => setSelectedLessonId(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl py-3 px-4 text-xs text-zinc-300 focus:outline-none focus:border-rose-500/50 transition-all"
              >
                {lessons.map(l => (
                  <option key={l.id} value={l.id}>{l.title}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1.5 pl-0.5">
                QUESTION PROMPT
              </label>
              <input
                type="text"
                required
                placeholder="What hooks are used to create reactive states?"
                value={qText}
                onChange={(e) => setQText(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl py-3 px-4 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-rose-500/50 transition-all"
              />
            </div>

            {/* Options grid inputs */}
            <div className="space-y-3">
              <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-0.5 pl-0.5">
                MULTIPLE CHOICE OPTIONS
              </label>
              {qOptions.map((opt, idx) => (
                <div key={idx} className="relative">
                  <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-zinc-500 text-[10px] font-bold">
                    OPTION {String.fromCharCode(65 + idx)}
                  </div>
                  <input
                    type="text"
                    required
                    placeholder={`Option text choice`}
                    value={opt}
                    onChange={(e) => {
                      const newOpts = [...qOptions];
                      newOpts[idx] = e.target.value;
                      setQOptions(newOpts);
                    }}
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl py-2.5 pl-20 pr-4 text-xs text-white placeholder-zinc-700 focus:outline-none focus:border-rose-500/50 transition-all"
                  />
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1.5 pl-0.5">
                  CORRECT CHOICE INDEX
                </label>
                <select
                  value={qCorrectIdx}
                  onChange={(e) => setQCorrectIdx(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl py-3 px-4 text-xs text-zinc-300 focus:outline-none focus:border-rose-500/50 transition-all"
                >
                  <option value="0">OPTION A</option>
                  <option value="1">OPTION B</option>
                  <option value="2">OPTION C</option>
                  <option value="3">OPTION D</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1.5 pl-0.5">
                EXPLANATION FEEDBACK (SHOW UPON ATTEMPT)
              </label>
              <textarea
                placeholder="UseState is the React hook designed to store reactive values and trigger renders."
                value={qExplanation}
                onChange={(e) => setQExplanation(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl p-3 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-rose-500/50 transition-all resize-none h-24"
              />
            </div>

            <button
              type="submit"
              disabled={actionLoading || lessons.length === 0}
              className="w-full py-3 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white font-bold text-xs shadow-md transition-all cursor-pointer flex items-center justify-center"
            >
              {actionLoading ? 'Saving Question...' : 'SAVE QUESTION TO BANK'}
            </button>
          </form>
        </div>
      )}

    </div>
  );
}
