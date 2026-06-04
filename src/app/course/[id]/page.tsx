'use client';

import { useEffect, useState, use } from 'react';
import { useGameStore } from '@/lib/store';
import Link from 'next/link';
import ProgressBar from '@/components/shared/ProgressBar';
import { ChevronLeft, Lock, CheckCircle2, PlayCircle, Sword, BookOpen, Compass, Award } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface Lesson {
  id: string;
  moduleId: string;
  title: string;
  type: 'video' | 'text' | 'audio';
  order: number;
  xpReward: number;
  status: 'locked' | 'unlocked' | 'completed';
}

interface Module {
  id: string;
  courseId: string;
  title: string;
  order: number;
  lessons: Lesson[];
}

interface CourseDetailData {
  course: {
    id: string;
    title: string;
    description: string;
    enrollmentStatus: 'not_enrolled' | 'active' | 'completed';
    xpReward: number;
  };
  modules: Module[];
}

export default function CourseDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { playSound, showXPToast } = useGameStore();
  const [data, setData] = useState<CourseDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(false);

  const fetchDetail = async () => {
    try {
      const res = await fetch(`/api/courses/${id}`);
      if (!res.ok) {
        router.push('/catalog');
        return;
      }
      const resData = await res.json();
      setData(resData);
    } catch (e) {
      console.error(e);
      router.push('/catalog');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetail();
  }, [id]);

  const handleEnroll = async () => {
    if (!data) return;
    playSound('click');
    setEnrolling(true);
    try {
      const res = await fetch(`/api/courses/${data.course.id}`, { method: 'POST' });
      const enrollData = await res.json();
      if (enrollData && enrollData.success) {
        showXPToast(0, `Enrolled in ${data.course.title}!`);
        await fetchDetail();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setEnrolling(false);
    }
  };

  if (loading || !data) {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-violet-500 border-t-transparent"></div>
        <p className="mt-4 text-sm text-zinc-500">Loading syllabus outline...</p>
      </div>
    );
  }

  // Calculate course completion progress
  const allLessons = data.modules.flatMap(m => m.lessons);
  const completedLessons = allLessons.filter(l => l.status === 'completed');
  const completionPercentage = allLessons.length > 0
    ? Math.round((completedLessons.length / allLessons.length) * 100)
    : 0;

  const isEnrolled = data.course.enrollmentStatus !== 'not_enrolled';

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      
      {/* Back button */}
      <div>
        <Link
          href="/catalog"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-400 hover:text-zinc-200 transition-all"
          onClick={() => playSound('click')}
        >
          <ChevronLeft className="h-4.5 w-4.5" />
          Back to Catalog
        </Link>
      </div>

      {/* Course Header Banner */}
      <div className="glass-panel border border-zinc-800 rounded-3xl p-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 h-40 w-40 rounded-full bg-violet-600/5 blur-[80px]" />
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <span className="text-xs font-bold text-violet-400 uppercase tracking-widest pl-0.5">LEARNING PATHWAY</span>
            <h1 className="text-3xl font-extrabold text-white leading-tight">{data.course.title}</h1>
            <p className="text-sm text-zinc-400 max-w-2xl">{data.course.description}</p>
          </div>

          <div className="shrink-0">
            {isEnrolled ? (
              <div className="text-right">
                <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider block">Syllabus Completion</span>
                <span className="text-2xl font-black text-white">{completionPercentage}%</span>
              </div>
            ) : (
              <button
                onClick={handleEnroll}
                disabled={enrolling}
                className="py-3 px-6 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white font-bold text-sm shadow-[0_4px_12px_rgba(139,92,246,0.25)] transition-all cursor-pointer flex items-center gap-2"
              >
                {enrolling ? (
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
                ) : (
                  <>
                    <Award className="h-4.5 w-4.5" />
                    Enroll in Path
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {isEnrolled && (
          <div className="mt-6 border-t border-zinc-900 pt-5">
            <ProgressBar value={completionPercentage} color={completionPercentage === 100 ? 'green' : 'violet'} size="md" />
            <div className="flex justify-between items-center mt-2 text-xs font-semibold text-zinc-500">
              <span>{completedLessons.length} Completed</span>
              <span>{allLessons.length} Total Lessons</span>
            </div>
          </div>
        )}
      </div>

      {/* Module Timeline Outline */}
      <div className="space-y-6">
        <h3 className="text-lg font-bold text-zinc-200 flex items-center gap-2 border-b border-zinc-900 pb-2.5">
          <BookOpen className="h-5 w-5 text-violet-400" />
          Modules Outline
        </h3>

        {data.modules.length === 0 ? (
          <p className="text-zinc-600 text-xs py-4 text-center">This course is empty.</p>
        ) : (
          <div className="space-y-8 relative pl-4 border-l border-zinc-900/60 ml-2.5">
            {data.modules.map((mod, modIdx) => (
              <div key={mod.id} className="relative space-y-4">
                
                {/* Module dot marker */}
                <div className="absolute -left-[22px] top-1 h-3.5 w-3.5 rounded-full bg-zinc-900 border border-zinc-700/80 ring-4 ring-zinc-950 flex items-center justify-center">
                  <div className="h-1.5 w-1.5 rounded-full bg-violet-400" />
                </div>

                {/* Module title header */}
                <div>
                  <span className="text-[10px] font-extrabold text-zinc-500 uppercase tracking-widest">
                    MODULE {modIdx + 1}
                  </span>
                  <h4 className="text-lg font-bold text-zinc-200 mt-0.5">{mod.title}</h4>
                </div>

                {/* Lessons list card matrix */}
                <div className="grid grid-cols-1 gap-3">
                  {mod.lessons.map(lesson => {
                    const isBoss = lesson.id.includes('_boss');
                    
                    // We lock lessons if user is not enrolled
                    const isLocked = !isEnrolled;
                    
                    return (
                      <div
                        key={lesson.id}
                        className={`flex flex-col md:flex-row md:items-center justify-between p-4 rounded-2xl border transition-all ${
                          lesson.status === 'completed'
                            ? 'bg-zinc-900/20 border-emerald-500/10'
                            : isBoss
                            ? 'bg-rose-950/5 border-rose-500/15'
                            : 'bg-zinc-900/40 border-zinc-800/80 hover:border-zinc-700/50'
                        } ${isLocked ? 'opacity-50 pointer-events-none' : ''}`}
                      >
                        <div className="flex items-center gap-3">
                          {/* Left icon marker */}
                          <div className="shrink-0">
                            {lesson.status === 'completed' ? (
                              <div className="h-9 w-9 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                                <CheckCircle2 className="h-5 w-5 fill-emerald-500/10" />
                              </div>
                            ) : isBoss ? (
                              <div className="h-9 w-9 rounded-full bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 animate-pulse">
                                <Sword className="h-5 w-5" />
                              </div>
                            ) : (
                              <div className="h-9 w-9 rounded-full bg-zinc-800/60 border border-zinc-700/40 flex items-center justify-center text-zinc-400">
                                <PlayCircle className="h-5 w-5" />
                              </div>
                            )}
                          </div>

                          <div>
                            <div className="flex items-center gap-2">
                              <h5 className="font-bold text-sm text-zinc-200">
                                {lesson.title}
                              </h5>
                              {isBoss && (
                                <span className="text-[9px] font-black uppercase text-rose-400 bg-rose-500/10 px-1.5 py-0.5 rounded animate-pulse">
                                  Boss Fight
                                </span>
                              )}
                            </div>
                            <p className="text-[10px] text-zinc-500 mt-1">
                              {isBoss ? 'High-stakes quiz' : 'Lesson & Quizzes'} • Earn {lesson.xpReward} XP
                            </p>
                          </div>
                        </div>

                        <div className="mt-3 md:mt-0 flex items-center justify-end">
                          {isLocked ? (
                            <span className="flex items-center gap-1.5 text-xs font-semibold text-zinc-600 bg-zinc-900 border border-zinc-800 px-3 py-1.5 rounded-xl">
                              <Lock className="h-3.5 w-3.5" />
                              Locked
                            </span>
                          ) : lesson.status === 'completed' ? (
                            <Link
                              href={isBoss ? `/quiz/${lesson.id}` : `/player/${lesson.id}`}
                              className="text-xs font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1.5 rounded-xl hover:bg-emerald-500/15 transition-all cursor-pointer"
                              onClick={() => playSound('click')}
                            >
                              Completed
                            </Link>
                          ) : (
                            <Link
                              href={isBoss ? `/quiz/${lesson.id}` : `/player/${lesson.id}`}
                              className={`text-xs font-bold px-3.5 py-1.5 rounded-xl border transition-all cursor-pointer ${
                                isBoss
                                  ? 'text-rose-400 bg-rose-500/10 border-rose-500/20 hover:bg-rose-500/15 shadow-[0_0_10px_rgba(244,63,94,0.1)]'
                                  : 'text-violet-400 bg-violet-500/10 border-violet-500/20 hover:bg-violet-500/15'
                              }`}
                              onClick={() => playSound('click')}
                            >
                              {isBoss ? 'Engage Battle' : 'Start Lesson'}
                            </Link>
                          )}
                        </div>

                      </div>
                    );
                  })}
                </div>

              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
}
