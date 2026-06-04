'use client';

import { useEffect, useState, use } from 'react';
import { useGameStore } from '@/lib/store';
import Link from 'next/link';
import { ChevronLeft, Bookmark, FileText, CheckCircle2, Award, Plus, Calendar, BookOpen, ExternalLink, PlayCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface Lesson {
  id: string;
  moduleId: string;
  title: string;
  content: string;
  type: 'video' | 'text' | 'audio';
  contentUrl: string;
  order: number;
  xpReward: number;
}

interface LessonProgress {
  status: 'started' | 'completed';
  notes: string[];
  bookmarks: string[];
}

export default function LessonPlayer({ params }: { params: Promise<{ lessonId: string }> }) {
  const { lessonId } = use(params);
  const router = useRouter();
  const { playSound, showXPToast, showLevelUp, setUser } = useGameStore();

  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [progress, setProgress] = useState<LessonProgress | null>(null);
  const [loading, setLoading] = useState(true);
  
  // Note inputs
  const [newNote, setNewNote] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [completing, setCompleting] = useState(false);

  const fetchLessonDetails = async () => {
    try {
      const res = await fetch(`/api/lessons/${lessonId}`);
      if (!res.ok) {
        router.push('/dashboard');
        return;
      }
      const data = await res.json();
      setLesson(data.lesson);
      setProgress(data.progress);
    } catch (e) {
      console.error(e);
      router.push('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLessonDetails();
  }, [lessonId]);

  const handleToggleBookmark = async () => {
    if (!lesson) return;
    playSound('click');
    try {
      const res = await fetch(`/api/lessons/${lesson.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'bookmark' }),
      });
      const data = await res.json();
      if (data && data.success) {
        setProgress(data.progress);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNote.trim() || !lesson) return;
    playSound('click');
    setSavingNote(true);

    try {
      const res = await fetch(`/api/lessons/${lesson.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'note', noteText: newNote.trim() }),
      });
      const data = await res.json();
      if (data && data.success) {
        setProgress(data.progress);
        setNewNote('');
        showXPToast(0, 'Note saved successfully!');
      }
    } catch (err) {
      console.error('Save note error:', err);
    } finally {
      setSavingNote(false);
    }
  };

  const handleComplete = async () => {
    if (!lesson || completing) return;
    setCompleting(true);
    playSound('click');

    try {
      const res = await fetch(`/api/lessons/${lesson.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'complete' }),
      });
      const data = await res.json();
      if (data && data.success) {
        setProgress(data.progress);

        // Award XP and show floating notification
        if (data.xpEarned > 0) {
          showXPToast(data.xpEarned, `Completed Lesson: ${lesson.title}`);
        }

        // Trigger Level up modal if level changed
        if (data.levelUp) {
          showLevelUp(data.newLevel);
        }

        // Refresh user profile details inside Zustand store
        const authRes = await fetch('/api/auth/me');
        const authData = await authRes.json();
        if (authData && authData.user) {
          setUser(authData.user);
        }
      }
    } catch (err) {
      console.error('Completion error:', err);
    } finally {
      setCompleting(false);
    }
  };

  if (loading || !lesson || !progress) {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-violet-500 border-t-transparent"></div>
        <p className="mt-4 text-sm text-zinc-500">Loading lesson workspace...</p>
      </div>
    );
  }

  const isCompleted = progress.status === 'completed';

  return (
    <div className="space-y-8">
      
      {/* Navigation and Actions */}
      <div className="flex items-center justify-between border-b border-zinc-900 pb-4">
        <div>
          <button
            onClick={() => {
              playSound('click');
              router.back();
            }}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-400 hover:text-zinc-200 transition-all cursor-pointer"
          >
            <ChevronLeft className="h-4.5 w-4.5" />
            Back to Syllabus
          </button>
        </div>

        {/* Bookmark Tag */}
        <button
          onClick={handleToggleBookmark}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
            progress.bookmarks.includes(`bookmark_${lesson.id}`)
              ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
              : 'bg-zinc-900/60 border-zinc-800 text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Bookmark className={`h-4 w-4 ${progress.bookmarks.includes(`bookmark_${lesson.id}`) ? 'fill-amber-400/20' : ''}`} />
          {progress.bookmarks.includes(`bookmark_${lesson.id}`) ? 'Bookmarked' : 'Bookmark'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* CENTER CONTENT: Lesson Text & Media */}
        <div className="lg:col-span-2 space-y-6">
          <div className="glass-panel border border-zinc-800 rounded-3xl p-6 md:p-8 space-y-6">
            
            {/* Title Header */}
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold text-violet-400 uppercase tracking-widest bg-violet-500/10 px-2 py-0.5 rounded">
                  {lesson.type.toUpperCase()}
                </span>
                <span className="text-zinc-500 text-xs font-semibold">Lesson {lesson.order}</span>
              </div>
              <h1 className="text-3xl font-extrabold text-white mt-2">{lesson.title}</h1>
            </div>

            {/* Video Player Emulation if applicable */}
            {lesson.type === 'video' && (
              <div className="aspect-video w-full rounded-2xl bg-zinc-950 border border-zinc-800 flex flex-col items-center justify-center relative overflow-hidden group shadow-inner">
                <PlayCircle className="h-16 w-16 text-violet-400/80 group-hover:text-violet-400 group-hover:scale-105 transition-all animate-pulse" />
                <span className="text-xs font-bold text-zinc-500 mt-3 uppercase tracking-widest">
                  Click to stream multimedia lecture
                </span>
                <span className="absolute bottom-4 right-4 text-[10px] text-zinc-600 bg-zinc-900/80 px-2 py-1 rounded">
                  Duration: 12m 45s
                </span>
              </div>
            )}

            {/* Lesson Body Content */}
            <div className="prose prose-invert max-w-none text-zinc-300 text-sm md:text-base leading-relaxed space-y-4">
              {lesson.content.split('\n\n').map((para, pIdx) => {
                if (para.startsWith('###')) {
                  return (
                    <h3 key={pIdx} className="text-lg font-bold text-zinc-100 mt-6 mb-2 border-b border-zinc-900 pb-1 pl-0.5">
                      {para.replace('###', '').trim()}
                    </h3>
                  );
                }
                if (para.startsWith('-') || para.startsWith('*')) {
                  return (
                    <ul key={pIdx} className="list-disc pl-5 space-y-2 mt-2">
                      {para.split('\n').map((li, lIdx) => (
                        <li key={lIdx} className="text-zinc-300 text-sm">
                          {li.replace(/^-\s*/, '').replace(/^\*\s*/, '').trim()}
                        </li>
                      ))}
                    </ul>
                  );
                }
                if (para.includes('`')) {
                  // Standard regex check to replace code blocks nicely
                  const parts = para.split(/`([^`]+)`/g);
                  return (
                    <p key={pIdx}>
                      {parts.map((p, idx) => 
                        idx % 2 === 1 
                          ? <code key={idx} className="bg-zinc-900 border border-zinc-800 text-violet-400 font-mono text-xs px-1.5 py-0.5 rounded">{p}</code> 
                          : p
                      )}
                    </p>
                  );
                }
                return <p key={pIdx}>{para}</p>;
              })}
            </div>

            {/* Complete action footer */}
            <div className="mt-8 pt-6 border-t border-zinc-900 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="text-xs text-zinc-500 font-semibold">Finish the lesson to lock in your progress:</span>
              </div>

              <div>
                {isCompleted ? (
                  <div className="flex flex-col sm:flex-row gap-3">
                    <span className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-bold text-sm">
                      <CheckCircle2 className="h-4.5 w-4.5 fill-emerald-500/15" />
                      Lesson Completed
                    </span>
                    <Link
                      href={`/quiz/${lesson.id}`}
                      className="py-3 px-5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-sm shadow-[0_4px_12px_rgba(139,92,246,0.25)] transition-all cursor-pointer flex items-center gap-1.5"
                      onClick={() => playSound('click')}
                    >
                      <Award className="h-4.5 w-4.5" />
                      Take Practice Quiz
                    </Link>
                  </div>
                ) : (
                  <button
                    onClick={handleComplete}
                    disabled={completing}
                    className="py-3.5 px-6 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white font-bold text-sm shadow-[0_4px_16px_rgba(139,92,246,0.3)] transition-all cursor-pointer flex items-center gap-2"
                  >
                    {completing ? (
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
                    ) : (
                      <>
                        <CheckCircle2 className="h-4.5 w-4.5" />
                        Complete Lesson & Earn {lesson.xpReward} XP
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>

          </div>
        </div>

        {/* RIGHT SIDEBAR: Note Taking Panel */}
        <div className="space-y-6">
          <div className="glass-panel border border-zinc-800 rounded-3xl p-5">
            <h3 className="text-base font-bold text-zinc-200 flex items-center gap-2 mb-4 border-b border-zinc-900 pb-2">
              <FileText className="h-4.5 w-4.5 text-violet-400" />
              Interactive Notepad
            </h3>

            {/* Note submission Form */}
            <form onSubmit={handleAddNote} className="space-y-3 mb-6">
              <textarea
                placeholder="Take custom notes on selectors, Grid properties or coding syntax here..."
                required
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl p-3 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-violet-500/60 transition-all resize-none h-24"
              />
              <button
                type="submit"
                disabled={savingNote || !newNote.trim()}
                className="w-full py-2 px-3 rounded-lg bg-zinc-850 hover:bg-zinc-800 disabled:opacity-40 text-zinc-300 hover:text-white font-bold text-xs border border-zinc-800/80 transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                {savingNote ? (
                  <div className="h-3 w-3 animate-spin rounded-full border-2 border-zinc-400 border-t-transparent"></div>
                ) : (
                  <>
                    <Plus className="h-3.5 w-3.5" />
                    Save Notebook entry
                  </>
                )}
              </button>
            </form>

            {/* Notes list */}
            <div>
              <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider block mb-3 pl-0.5">
                SAVED ENTRIES ({progress.notes.length})
              </span>

              {progress.notes.length === 0 ? (
                <p className="text-zinc-600 text-xs py-4 text-center border border-dashed border-zinc-900 rounded-xl">
                  Notepad is currently empty.
                </p>
              ) : (
                <div className="space-y-3 max-h-[250px] overflow-y-auto pr-1">
                  {progress.notes.map((noteText, nIdx) => (
                    <div key={nIdx} className="p-3 rounded-xl bg-zinc-900/60 border border-zinc-800/50 text-left">
                      <p className="text-zinc-300 text-xs leading-relaxed">{noteText}</p>
                      <div className="flex items-center gap-1 text-[9px] text-zinc-500 mt-2 pl-0.5">
                        <Calendar className="h-3 w-3" />
                        <span>Saved note</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
