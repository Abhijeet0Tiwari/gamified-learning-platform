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
    if (!user) return;
    if (user.role !== 'admin') {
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
      <div className="flex h-screen w-full flex-col items-center justify-center bg-gray-50">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-emerald-500 border-t-transparent"></div>
        <p className="mt-4 text-sm font-semibold text-emerald-600">Initializing Secure Admin Portal...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-slate-50 p-6 md:p-12 font-sans">
      <div className="max-w-6xl mx-auto space-y-8">
        
        {/* Header Title */}
        <div className="flex items-center gap-4 bg-white p-6 rounded-2xl shadow-sm border border-emerald-100/50">
          <div className="h-14 w-14 rounded-2xl bg-emerald-100 flex items-center justify-center text-emerald-600 shadow-inner">
            <ShieldCheck className="h-7 w-7" />
          </div>
          <div>
            <h2 className="text-3xl font-extrabold text-slate-800 tracking-tight">Admin Portal</h2>
            <p className="text-slate-500 text-sm mt-1">
              Manage content, view advanced analytics, and oversee your learners securely.
            </p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 pb-2">
          {[
            { id: 'stats', label: 'Dashboard', icon: BarChart3 },
            { id: 'ai-seeder', label: 'AI Builder', icon: Sparkles },
            { id: 'course', label: 'New Course', icon: PlusCircle },
            { id: 'lesson', label: 'Add Lesson', icon: BookOpen },
            { id: 'question', label: 'Quiz Creator', icon: HelpCircle },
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
                className={`flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold transition-all duration-300 ease-out cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20 translate-y-[-2px]'
                    : 'bg-white text-slate-600 hover:text-emerald-600 hover:bg-emerald-50 border border-slate-200'
                }`}
              >
                <Icon className="h-4.5 w-4.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Error alert */}
        {error && (
          <div className="flex items-center gap-3 px-5 py-4 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm animate-in fade-in slide-in-from-top-4 duration-300">
            <AlertCircle className="h-5 w-5 flex-shrink-0" />
            <p className="font-semibold">{error}</p>
          </div>
        )}

        {/* TAB CONTENT: Stats Analytics */}
        {activeTab === 'stats' && (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              {[
                { label: 'Total Learners', val: analytics.totalUsers, icon: Users, color: 'text-blue-600', bg: 'bg-blue-50' },
                { label: 'Active Courses', val: analytics.totalCourses, icon: BookOpen, color: 'text-emerald-600', bg: 'bg-emerald-50' },
                { label: 'Total Lessons', val: analytics.totalLessons, icon: PlusCircle, color: 'text-purple-600', bg: 'bg-purple-50' },
                { label: 'XP Distributed', val: analytics.totalXPAwarded, icon: Trophy, color: 'text-amber-500', bg: 'bg-amber-50' },
              ].map((card, idx) => {
                const Icon = card.icon;
                return (
                  <div key={idx} className="bg-white border border-slate-100 shadow-sm rounded-2xl p-6 relative overflow-hidden transition-all hover:shadow-md hover:-translate-y-1">
                    <div className={`absolute top-0 right-0 p-4 opacity-50 ${card.color}`}>
                      <Icon className="h-16 w-16 opacity-20 -mr-4 -mt-4" />
                    </div>
                    <div className={`w-10 h-10 rounded-xl ${card.bg} ${card.color} flex items-center justify-center mb-4`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-widest block">
                      {card.label}
                    </span>
                    <span className="text-3xl font-black text-slate-800 block mt-1">{card.val}</span>
                  </div>
                );
              })}
            </div>

            {/* User Progress Tracking Section */}
            <div className="bg-white border border-slate-100 shadow-sm rounded-2xl p-6 overflow-x-auto">
              <h3 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2">
                <Users className="h-5 w-5 text-emerald-500" />
                Learner Engagement
              </h3>
              
              <table className="w-full text-sm text-left min-w-[800px]">
                <thead>
                  <tr className="border-b-2 border-slate-100 text-slate-500 text-xs font-black uppercase tracking-wider">
                    <th className="py-4 px-2">Learner Name</th>
                    <th className="py-4 px-2">Email</th>
                    <th className="py-4 px-2 text-center">Role</th>
                    <th className="py-4 px-2 text-center">Level</th>
                    <th className="py-4 px-2 text-center">Lessons</th>
                    <th className="py-4 px-2 text-center">Quizzes</th>
                    <th className="py-4 px-2 text-right">Total XP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {usersProgress.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-500 font-medium">No active learners registered.</td>
                    </tr>
                  ) : (
                    usersProgress.map(student => (
                      <tr key={student.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-4 px-2 font-bold text-slate-800">{student.displayName}</td>
                        <td className="py-4 px-2 text-slate-500">{student.email}</td>
                        <td className="py-4 px-2 text-center">
                          <span className={`px-2.5 py-1 rounded-md text-[10px] font-extrabold uppercase tracking-wide ${
                            student.role === 'admin' ? 'bg-emerald-100 text-emerald-700' :
                            student.role === 'guardian' ? 'bg-amber-100 text-amber-700' :
                            'bg-slate-100 text-slate-600'
                          }`}>
                            {student.role}
                          </span>
                        </td>
                        <td className="py-4 px-2 text-center font-bold text-emerald-600">LV {student.level}</td>
                        <td className="py-4 px-2 text-center text-slate-600 font-semibold">{student.completedLessons}</td>
                        <td className="py-4 px-2 text-center text-slate-600 font-semibold">{student.quizAttemptsCount}</td>
                        <td className="py-4 px-2 text-right font-black text-slate-800">{student.xp.toLocaleString()} XP</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Enrollments distribution */}
            <div className="bg-white border border-slate-100 shadow-sm rounded-2xl p-6">
              <h3 className="text-lg font-bold text-slate-800 mb-6">Course Enrollments</h3>
              <div className="space-y-6">
                {analytics.courseStats.map((stat, idx) => {
                  const percentage = analytics.totalUsers > 0 ? (stat.enrollments / analytics.totalUsers) * 100 : 0;
                  return (
                    <div key={idx} className="space-y-2">
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-slate-700 font-bold">{stat.title}</span>
                        <span className="text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded-md">{stat.enrollments} Learners</span>
                      </div>
                      <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-emerald-500 rounded-full transition-all duration-1000 ease-out"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB CONTENT: AI Seeder */}
        {activeTab === 'ai-seeder' && (
          <div className="bg-white shadow-sm border border-slate-100 rounded-2xl p-8 max-w-2xl animate-in fade-in zoom-in-95 duration-500 relative overflow-hidden">
            <div className="absolute right-0 top-0 h-64 w-64 rounded-full bg-emerald-500/5 blur-[100px]" />
            
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-emerald-50 rounded-xl">
                <Sparkles className="h-6 w-6 text-emerald-500" />
              </div>
              <h3 className="text-xl font-bold text-slate-800">AI Syllabus Generator</h3>
            </div>
            <p className="text-slate-500 text-sm mb-8 leading-relaxed">
              Accelerate course creation using AI. Enter any topic, and the system will automatically format a structured curriculum complete with lessons and quizzes.
            </p>

            <form onSubmit={handleGenerateAICourse} className="space-y-6 relative z-10">
              <div>
                <label className="block text-xs font-black text-slate-500 uppercase tracking-wider mb-2 pl-1">
                  Target Topic / Subject
                </label>
                <input
                  type="text"
                  required
                  disabled={generatingAI}
                  placeholder="e.g. Next.js App Router, Docker Containers..."
                  value={aiTopic}
                  onChange={(e) => setAiTopic(e.target.value)}
                  className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl py-3.5 px-4 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:bg-white transition-all disabled:opacity-50"
                />
              </div>

              <button
                type="submit"
                disabled={generatingAI || !aiTopic.trim()}
                className="w-full py-4 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:hover:bg-emerald-600 text-white font-bold text-sm shadow-lg shadow-emerald-600/20 transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                {generatingAI ? (
                  <>
                    <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
                    Generating Syllabus...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-5 w-5" />
                    GENERATE COURSE
                  </>
                )}
              </button>
            </form>
          </div>
        )}

        {/* TAB CONTENT: Create Course */}
        {activeTab === 'course' && (
          <div className="bg-white shadow-sm border border-slate-100 rounded-2xl p-8 max-w-2xl animate-in fade-in zoom-in-95 duration-500">
            <h3 className="text-xl font-bold text-slate-800 mb-6">Create New Course</h3>
            <form onSubmit={handleCreateCourse} className="space-y-6">
              <div>
                <label className="block text-xs font-black text-slate-500 uppercase tracking-wider mb-2 pl-1">
                  Course Title
                </label>
                <input
                  type="text"
                  required
                  placeholder="Advanced React Mechanics"
                  value={cTitle}
                  onChange={(e) => setCTitle(e.target.value)}
                  className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl py-3 px-4 text-sm text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-black text-slate-500 uppercase tracking-wider mb-2 pl-1">
                  Course Description
                </label>
                <textarea
                  required
                  placeholder="A deep dive into hooks, state, and performance..."
                  value={cDesc}
                  onChange={(e) => setCDesc(e.target.value)}
                  className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl p-4 text-sm text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white transition-all resize-none h-32"
                />
              </div>

              <div>
                <label className="block text-xs font-black text-slate-500 uppercase tracking-wider mb-2 pl-1">
                  Completion XP Reward
                </label>
                <input
                  type="number"
                  required
                  value={cXPReward}
                  onChange={(e) => setCXPReward(e.target.value)}
                  className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl py-3 px-4 text-sm text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white transition-all"
                />
              </div>

              <button
                type="submit"
                disabled={actionLoading}
                className="w-full py-4 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm shadow-lg shadow-emerald-600/20 transition-all"
              >
                {actionLoading ? 'Creating Course...' : 'PUBLISH COURSE & MODULE'}
              </button>
            </form>
          </div>
        )}

        {/* TAB CONTENT: Add Lesson */}
        {activeTab === 'lesson' && (
          <div className="bg-white shadow-sm border border-slate-100 rounded-2xl p-8 max-w-2xl animate-in fade-in zoom-in-95 duration-500">
            <h3 className="text-xl font-bold text-slate-800 mb-6">Add Lesson Content</h3>
            <form onSubmit={handleCreateLesson} className="space-y-6">
              <div>
                <label className="block text-xs font-black text-slate-500 uppercase tracking-wider mb-2 pl-1">
                  Select Target Course
                </label>
                <select
                  value={selectedCourseId}
                  onChange={(e) => setSelectedCourseId(e.target.value)}
                  className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl py-3 px-4 text-sm text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white transition-all"
                >
                  {courses.map(c => (
                    <option key={c.id} value={c.id}>{c.title}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-black text-slate-500 uppercase tracking-wider mb-2 pl-1">
                  Lesson Title
                </label>
                <input
                  type="text"
                  required
                  placeholder="Understanding useState"
                  value={lTitle}
                  onChange={(e) => setLTitle(e.target.value)}
                  className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl py-3 px-4 text-sm text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-black text-slate-500 uppercase tracking-wider mb-2 pl-1">
                  Lesson Content (Markdown Supported)
                </label>
                <textarea
                  required
                  placeholder="# Introduction..."
                  value={lContent}
                  onChange={(e) => setLContent(e.target.value)}
                  className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl p-4 text-sm text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white transition-all resize-none h-40"
                />
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-black text-slate-500 uppercase tracking-wider mb-2 pl-1">
                    Content Type
                  </label>
                  <select
                    value={lType}
                    onChange={(e) => setLType(e.target.value as any)}
                    className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl py-3 px-4 text-sm text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white transition-all"
                  >
                    <option value="text">Text Article</option>
                    <option value="video">Video Lecture</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-black text-slate-500 uppercase tracking-wider mb-2 pl-1">
                    Lesson XP Value
                  </label>
                  <input
                    type="number"
                    required
                    value={lXPReward}
                    onChange={(e) => setLXPReward(e.target.value)}
                    className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl py-3 px-4 text-sm text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white transition-all"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={actionLoading || courses.length === 0}
                className="w-full py-4 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm shadow-lg shadow-emerald-600/20 transition-all"
              >
                {actionLoading ? 'Saving Lesson...' : 'PUBLISH LESSON'}
              </button>
            </form>
          </div>
        )}

        {/* TAB CONTENT: Quiz Builder */}
        {activeTab === 'question' && (
          <div className="bg-white shadow-sm border border-slate-100 rounded-2xl p-8 max-w-2xl animate-in fade-in zoom-in-95 duration-500">
            <h3 className="text-xl font-bold text-slate-800 mb-6">Quiz Builder</h3>
            <form onSubmit={handleCreateQuestion} className="space-y-6">
              <div>
                <label className="block text-xs font-black text-slate-500 uppercase tracking-wider mb-2 pl-1">
                  Select Parent Lesson
                </label>
                <select
                  value={selectedLessonId}
                  onChange={(e) => setSelectedLessonId(e.target.value)}
                  className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl py-3 px-4 text-sm text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white transition-all"
                >
                  {lessons.map(l => (
                    <option key={l.id} value={l.id}>{l.title}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-black text-slate-500 uppercase tracking-wider mb-2 pl-1">
                  Question Prompt
                </label>
                <input
                  type="text"
                  required
                  placeholder="Which hook is used for side effects?"
                  value={qText}
                  onChange={(e) => setQText(e.target.value)}
                  className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl py-3 px-4 text-sm text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white transition-all"
                />
              </div>

              {/* Options grid inputs */}
              <div className="space-y-3">
                <label className="block text-xs font-black text-slate-500 uppercase tracking-wider mb-2 pl-1">
                  Multiple Choice Options
                </label>
                {qOptions.map((opt, idx) => (
                  <div key={idx} className="relative flex items-center">
                    <div className="absolute left-4 bg-emerald-100 text-emerald-700 font-black text-xs px-2 py-1 rounded-md">
                      {String.fromCharCode(65 + idx)}
                    </div>
                    <input
                      type="text"
                      required
                      placeholder={`Option ${String.fromCharCode(65 + idx)} text`}
                      value={opt}
                      onChange={(e) => {
                        const newOpts = [...qOptions];
                        newOpts[idx] = e.target.value;
                        setQOptions(newOpts);
                      }}
                      className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl py-3 pl-14 pr-4 text-sm text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white transition-all"
                    />
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-xs font-black text-slate-500 uppercase tracking-wider mb-2 pl-1">
                  Correct Choice
                </label>
                <select
                  value={qCorrectIdx}
                  onChange={(e) => setQCorrectIdx(e.target.value)}
                  className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl py-3 px-4 text-sm text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white transition-all"
                >
                  <option value="0">Option A</option>
                  <option value="1">Option B</option>
                  <option value="2">Option C</option>
                  <option value="3">Option D</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-black text-slate-500 uppercase tracking-wider mb-2 pl-1">
                  Explanation Feedback
                </label>
                <textarea
                  placeholder="This hook is correct because..."
                  value={qExplanation}
                  onChange={(e) => setQExplanation(e.target.value)}
                  className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl p-4 text-sm text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white transition-all resize-none h-24"
                />
              </div>

              <button
                type="submit"
                disabled={actionLoading || lessons.length === 0}
                className="w-full py-4 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm shadow-lg shadow-emerald-600/20 transition-all"
              >
                {actionLoading ? 'Saving Question...' : 'ADD TO QUESTION BANK'}
              </button>
            </form>
          </div>
        )}

      </div>
    </div>
  );
}
