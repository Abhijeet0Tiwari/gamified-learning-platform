'use client';

import { useEffect, useState } from 'react';
import { useGameStore } from '@/lib/store';
import Link from 'next/link';
import ProgressBar from '@/components/shared/ProgressBar';
import { Flame, Star, BookOpen, Compass, CheckCircle2, ChevronRight, Award, Bell, CheckSquare } from 'lucide-react';

interface DashboardData {
  xp: number;
  level: number;
  xpInCurrentLevel: number;
  xpNeededForNextLevel: number;
  percentToNextLevel: number;
  streak: {
    currentCount: number;
    longestStreak: number;
  };
  quests: Array<{
    id: string;
    title: string;
    description: string;
    currentCount: number;
    targetCount: number;
    xpReward: number;
    type: 'daily' | 'weekly';
    status: 'in_progress' | 'completed' | 'claimed';
  }>;
  badgesEarnedCount: number;
  allBadgesCount: number;
  notifications: Array<{
    id: string;
    title: string;
    message: string;
    read: boolean;
    createdAt: string;
  }>;
}

interface EnrolledCourse {
  id: string;
  title: string;
  description: string;
  status: string;
  progressPercent: number;
  totalLessons: number;
  completedLessons: number;
}

export default function Dashboard() {
  const { user, playSound } = useGameStore();
  const [dash, setDash] = useState<DashboardData | null>(null);
  const [enrolled, setEnrolled] = useState<EnrolledCourse[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  const fetchDashboardData = async () => {
    try {
      // Fetch user profile metrics & quests
      const dashRes = await fetch('/api/gamification/dashboard');
      const dashData = await dashRes.json();
      setDash(dashData);

      // Fetch user course progress
      const progressRes = await fetch('/api/me/progress');
      const progressData = await progressRes.json();
      if (progressData && progressData.enrolledCourses) {
        setEnrolled(progressData.enrolledCourses);
      }
    } catch (err) {
      console.error('Fetch dashboard error:', err);
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchDashboardData();
    }
  }, [user]);

  const markNotificationRead = async (id: string) => {
    try {
      await fetch(`/api/notifications/${id}/read`, { method: 'PATCH' });
      // Update local state to show it read
      if (dash) {
        setDash({
          ...dash,
          notifications: dash.notifications.map(n => n.id === id ? { ...n, read: true } : n),
        });
      }
    } catch (e) {
      console.error(e);
    }
  };

  if (loadingData || !dash) {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-violet-500 border-t-transparent"></div>
        <p className="mt-4 text-sm text-zinc-500">Synchronizing game state...</p>
      </div>
    );
  }

  const dailyQuests = dash.quests.filter(q => q.type === 'daily');
  const weeklyQuests = dash.quests.filter(q => q.type === 'weekly');

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      
      {/* LEFT & CENTER PANELS: Course progress & Quests */}
      <div className="lg:col-span-2 space-y-8">
        
        {/* Level & Progression Panel */}
        <div className="glass-panel border border-zinc-800 rounded-3xl p-6 relative overflow-hidden">
          {/* Subtle background glow */}
          <div className="absolute right-0 top-0 h-40 w-40 rounded-full bg-violet-600/10 blur-[80px]" />
          
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <span className="text-xs font-semibold text-violet-400 tracking-wider uppercase">LEVEL PROGRESSION</span>
              <h2 className="text-3xl font-extrabold text-white mt-1">Level {dash.level} Learner</h2>
              <p className="text-sm text-zinc-400 mt-1">
                {dash.xpNeededForNextLevel - dash.xpInCurrentLevel} XP until you reach Level {dash.level + 1}
              </p>
            </div>
            
            <div className="text-right">
              <span className="text-2xl font-black text-white">{dash.xp}</span>
              <span className="text-zinc-500 text-sm font-semibold pl-1">TOTAL XP</span>
            </div>
          </div>

          <div className="mt-6">
            <ProgressBar value={dash.percentToNextLevel} color="violet" size="lg" />
            <div className="flex justify-between items-center mt-2 text-xs font-bold text-zinc-500">
              <span>{dash.xpInCurrentLevel} XP</span>
              <span>{dash.xpNeededForNextLevel} XP</span>
            </div>
          </div>
        </div>

        {/* Resumable Enrolled Courses */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-bold text-zinc-100 flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-violet-400" />
              Active Syllabuses
            </h3>
            {enrolled.length > 0 && (
              <Link
                href="/catalog"
                className="text-xs font-bold text-violet-400 hover:text-violet-300 flex items-center gap-1"
                onClick={() => playSound('click')}
              >
                Catalog <ChevronRight className="h-4.5 w-4.5" />
              </Link>
            )}
          </div>

          {enrolled.length === 0 ? (
            <div className="glass-panel border border-zinc-800 rounded-3xl p-8 text-center flex flex-col items-center justify-center">
              <Compass className="h-10 w-10 text-zinc-600 mb-3 animate-pulse" />
              <h4 className="text-base font-bold text-zinc-300">No active enrollments</h4>
              <p className="text-zinc-500 text-xs mt-1 max-w-sm">
                Unlock your first learning tree by selecting a course in the catalog.
              </p>
              <Link
                href="/catalog"
                className="mt-5 py-2.5 px-6 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-sm shadow-[0_4px_12px_rgba(139,92,246,0.25)] transition-all cursor-pointer"
                onClick={() => playSound('click')}
              >
                Browse catalog
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {enrolled.map(course => (
                <div key={course.id} className="glass-panel border border-zinc-800 rounded-2xl p-5 flex flex-col justify-between hover:border-violet-500/30 transition-all group">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-violet-400 bg-violet-500/10 px-2 py-0.5 rounded">
                        {course.completedLessons === course.totalLessons ? 'Mastered' : 'In Progress'}
                      </span>
                      <span className="text-xs font-semibold text-zinc-500">
                        {course.completedLessons}/{course.totalLessons} Lessons
                      </span>
                    </div>
                    <h4 className="font-bold text-zinc-100 mt-2.5 group-hover:text-violet-400 transition-colors">
                      {course.title}
                    </h4>
                    <p className="text-zinc-400 text-xs mt-1.5 line-clamp-2">
                      {course.description}
                    </p>
                  </div>
                  
                  <div className="mt-5">
                    <div className="flex justify-between items-center mb-1 text-[10px] font-semibold text-zinc-500">
                      <span>Course completion</span>
                      <span>{course.progressPercent}%</span>
                    </div>
                    <ProgressBar value={course.progressPercent} color={course.progressPercent === 100 ? 'green' : 'violet'} size="sm" />
                    
                    <Link
                      href={`/course/${course.id}`}
                      className="mt-4 w-full flex items-center justify-center gap-1 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800/80 border border-zinc-800 text-zinc-300 font-bold text-xs transition-all cursor-pointer"
                      onClick={() => playSound('click')}
                    >
                      {course.progressPercent === 100 ? 'Review course outline' : 'Resume Syllabus'}
                      <ChevronRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quests Dashboard Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Daily Quests */}
          <div className="glass-panel border border-zinc-800 rounded-3xl p-5">
            <h3 className="text-lg font-bold text-zinc-200 flex items-center gap-2 mb-4 border-b border-zinc-900 pb-2">
              <CheckSquare className="h-5 w-5 text-orange-400 fill-orange-500/10" />
              Daily Quests
            </h3>
            
            {dailyQuests.length === 0 ? (
              <p className="text-zinc-600 text-xs">No daily quests assigned.</p>
            ) : (
              <div className="space-y-4">
                {dailyQuests.map(q => {
                  const isDone = q.currentCount >= q.targetCount;
                  return (
                    <div key={q.id} className={`p-3.5 rounded-xl border transition-all ${
                      isDone 
                        ? 'bg-emerald-500/5 border-emerald-500/20' 
                        : 'bg-zinc-900/40 border-zinc-800/60'
                    }`}>
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className={`text-xs font-bold ${isDone ? 'text-emerald-400 line-through' : 'text-zinc-200'}`}>
                            {q.title}
                          </h4>
                          <p className="text-[10px] text-zinc-400 mt-0.5">{q.description}</p>
                        </div>
                        <span className="text-[10px] font-extrabold text-amber-500 bg-amber-500/10 px-1.5 py-0.5 rounded">
                          +{q.xpReward} XP
                        </span>
                      </div>
                      
                      <div className="mt-3 flex items-center gap-3">
                        <div className="flex-1">
                          <ProgressBar 
                            value={Math.round((q.currentCount / q.targetCount) * 100)} 
                            color={isDone ? 'green' : 'orange'} 
                            size="sm" 
                          />
                        </div>
                        <span className="text-[10px] font-bold text-zinc-500 shrink-0">
                          {q.currentCount}/{q.targetCount}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Weekly Challenges */}
          <div className="glass-panel border border-zinc-800 rounded-3xl p-5">
            <h3 className="text-lg font-bold text-zinc-200 flex items-center gap-2 mb-4 border-b border-zinc-900 pb-2">
              <Award className="h-5 w-5 text-violet-400" />
              Weekly Challenges
            </h3>
            
            {weeklyQuests.length === 0 ? (
              <p className="text-zinc-600 text-xs">No weekly quests assigned.</p>
            ) : (
              <div className="space-y-4">
                {weeklyQuests.map(q => {
                  const isDone = q.currentCount >= q.targetCount;
                  return (
                    <div key={q.id} className={`p-3.5 rounded-xl border transition-all ${
                      isDone 
                        ? 'bg-emerald-500/5 border-emerald-500/20' 
                        : 'bg-zinc-900/40 border-zinc-800/60'
                    }`}>
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className={`text-xs font-bold ${isDone ? 'text-emerald-400 line-through' : 'text-zinc-200'}`}>
                            {q.title}
                          </h4>
                          <p className="text-[10px] text-zinc-400 mt-0.5">{q.description}</p>
                        </div>
                        <span className="text-[10px] font-extrabold text-amber-500 bg-amber-500/10 px-1.5 py-0.5 rounded">
                          +{q.xpReward} XP
                        </span>
                      </div>
                      
                      <div className="mt-3 flex items-center gap-3">
                        <div className="flex-1">
                          <ProgressBar 
                            value={Math.round((q.currentCount / q.targetCount) * 100)} 
                            color={isDone ? 'green' : 'violet'} 
                            size="sm" 
                          />
                        </div>
                        <span className="text-[10px] font-bold text-zinc-500 shrink-0">
                          {q.currentCount}/{q.targetCount}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

        </div>

      </div>

      {/* RIGHT SIDEBAR: Streak, achievements stats & Notifications */}
      <div className="space-y-8">
        
        {/* Streak & Achievement Summary Card */}
        <div className="glass-panel border border-zinc-800 rounded-3xl p-6 text-center relative overflow-hidden">
          <div className="absolute left-0 bottom-0 h-28 w-28 rounded-full bg-orange-600/5 blur-[50px]" />
          
          <span className="text-xs font-semibold text-zinc-500 uppercase tracking-widest pl-0.5">LEARNER ACTIVITY</span>
          
          {/* Flame graphics */}
          <div className="flex flex-col items-center mt-5 mb-4">
            <div className="h-16 w-16 rounded-full bg-orange-500/10 border border-orange-500/20 flex items-center justify-center text-orange-500 mb-2">
              <Flame className="h-9 w-9 fill-orange-500/20 animate-flame" />
            </div>
            <span className="text-3xl font-black text-zinc-100">{dash.streak.currentCount} Day Streak</span>
            <p className="text-zinc-500 text-xs mt-1">Longest Streak: {dash.streak.longestStreak} days</p>
          </div>

          <div className="grid grid-cols-2 gap-4 border-t border-zinc-900 pt-4 mt-4">
            <div>
              <span className="text-xl font-bold text-zinc-200">{dash.badgesEarnedCount}</span>
              <p className="text-[10px] text-zinc-500 uppercase mt-0.5">Badges Earned</p>
            </div>
            <div>
              <span className="text-xl font-bold text-zinc-200">
                {Math.round((dash.badgesEarnedCount / (dash.allBadgesCount || 1)) * 100)}%
              </span>
              <p className="text-[10px] text-zinc-500 uppercase mt-0.5">Unlocked</p>
            </div>
          </div>
        </div>

        {/* Notifications Feed */}
        <div className="glass-panel border border-zinc-800 rounded-3xl p-5">
          <h3 className="text-lg font-bold text-zinc-200 flex items-center gap-2 mb-4 border-b border-zinc-900 pb-2">
            <Bell className="h-5 w-5 text-violet-400" />
            Activity Log
          </h3>

          {dash.notifications.length === 0 ? (
            <p className="text-zinc-600 text-xs py-4 text-center">No notifications yet. Earn XP to trigger alerts!</p>
          ) : (
            <div className="space-y-3.5 max-h-[350px] overflow-y-auto pr-1">
              {dash.notifications.map(notif => (
                <div
                  key={notif.id}
                  onClick={() => !notif.read && markNotificationRead(notif.id)}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    notif.read
                      ? 'bg-zinc-900/10 border-zinc-900/60 opacity-60'
                      : 'bg-violet-950/10 border-violet-500/20 shadow-[0_2px_10px_rgba(139,92,246,0.05)] cursor-pointer hover:border-violet-500/35'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className={`text-[10px] font-bold ${notif.read ? 'text-zinc-500' : 'text-violet-400'}`}>
                      {notif.title}
                    </span>
                    {!notif.read && (
                      <span className="h-2 w-2 rounded-full bg-violet-500 animate-ping shrink-0" />
                    )}
                  </div>
                  <p className="text-zinc-400 text-[10px] mt-1 leading-normal">
                    {notif.message}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>

    </div>
  );
}
