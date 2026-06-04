'use client';

import { useEffect, useState } from 'react';
import { useGameStore } from '@/lib/store';
import { Users, AlertCircle, Heart, Sword, Flame, Trophy, Plus, Settings, ChevronRight, BookOpen, Trash2, ShieldCheck, Zap } from 'lucide-react';
import { useRouter } from 'next/navigation';
import ProgressBar from '@/components/shared/ProgressBar';

interface Streak {
  currentCount: number;
  longestStreak: number;
}

interface Badge {
  id: string;
  title: string;
  description: string;
  icon: string;
}

interface CourseProgress {
  id: string;
  title: string;
  progressPercent: number;
  completedLessons: number;
  totalLessons: number;
}

interface RadarItem {
  subject: string;
  score: number;
  totalAttempts: number;
}

interface Student {
  id: string;
  displayName: string;
  email: string;
  xp: number;
  level: number;
  avatarUrl: string;
  streak: Streak;
  badges: Badge[];
  courses: CourseProgress[];
  weaknessRadar: RadarItem[];
  recentAttempts: any[];
}

export default function GuardianDashboard() {
  const { user, playSound, showXPToast } = useGameStore();
  const router = useRouter();

  const [students, setStudents] = useState<Student[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [studentEmail, setStudentEmail] = useState('');
  const [linking, setLinking] = useState(false);

  const fetchGuardianData = async () => {
    try {
      const res = await fetch('/api/guardian');
      if (!res.ok) {
        router.push('/dashboard');
        return;
      }
      const data = await res.json();
      setStudents(data.students || []);
      
      // Keep selected student synced or select the first one
      if (data.students?.length > 0) {
        if (selectedStudent) {
          const updated = data.students.find((s: Student) => s.id === selectedStudent.id);
          setSelectedStudent(updated || data.students[0]);
        } else {
          setSelectedStudent(data.students[0]);
        }
      } else {
        setSelectedStudent(null);
      }
    } catch (e) {
      console.error(e);
      router.push('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user || user.role !== 'guardian') {
      router.push('/dashboard');
      return;
    }
    fetchGuardianData();
  }, [user]);

  const handleLinkStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentEmail.trim()) return;
    setLinking(true);
    setError('');
    playSound('click');

    try {
      const res = await fetch('/api/guardian', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: studentEmail.trim() })
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to link student.');
      } else {
        setStudentEmail('');
        showXPToast(0, 'Student linked successfully!');
        await fetchGuardianData();
      }
    } catch (err) {
      setError('Connection failed.');
    } finally {
      setLinking(false);
    }
  };

  const handleUnlinkStudent = async (studentId: string) => {
    if (!confirm('Are you sure you want to stop monitoring this student?')) return;
    playSound('click');
    setError('');

    try {
      const res = await fetch(`/api/guardian?studentId=${studentId}`, {
        method: 'DELETE'
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.error || 'Failed to unlink student.');
      } else {
        showXPToast(0, 'Student unlinked.');
        await fetchGuardianData();
      }
    } catch (err) {
      setError('Connection failed.');
    }
  };

  if (loading || !user) {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-violet-500 border-t-transparent"></div>
        <p className="mt-4 text-sm text-zinc-500">Retrieving student directories...</p>
      </div>
    );
  }

  // Radar Map calculations
  const center = 120;
  const maxRadius = 80;
  const getCoordinates = (index: number, score: number, numPoints: number) => {
    const angle = (Math.PI * 2 / numPoints) * index - Math.PI / 2;
    const valueRadius = (score / 100) * maxRadius;
    const x = center + valueRadius * Math.cos(angle);
    const y = center + valueRadius * Math.sin(angle);
    return { x, y };
  };

  return (
    <div className="space-y-8">
      
      {/* Title */}
      <div className="flex items-center gap-3">
        <div className="h-12 w-12 rounded-xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-center text-orange-400">
          <Users className="h-6 w-6" />
        </div>
        <div>
          <h2 className="text-3xl font-extrabold text-white">Guardian Console</h2>
          <p className="text-zinc-400 text-sm mt-0.5">
            Link child accounts to monitor daily streaks, syllabus completions, and dynamic quiz scores.
          </p>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs animate-pulse">
          <AlertCircle className="h-4.5 w-4.5" />
          <p className="font-semibold">{error}</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: Link Student Form & Linked Student List */}
        <div className="space-y-6">
          
          {/* Link Student Form */}
          <div className="glass-panel border border-zinc-800 rounded-3xl p-5 text-left">
            <h3 className="text-sm font-bold text-zinc-200 mb-3 pb-2 border-b border-zinc-900 flex items-center gap-1.5">
              <Plus className="h-4 w-4 text-violet-400" />
              Link New Student
            </h3>
            
            <form onSubmit={handleLinkStudent} className="space-y-3">
              <input
                type="email"
                required
                disabled={linking}
                placeholder="Enter student's registered email"
                value={studentEmail}
                onChange={(e) => setStudentEmail(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl py-2 px-3.5 text-xs text-white placeholder-zinc-650 focus:outline-none focus:border-violet-500/50 transition-all disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={linking || !studentEmail.trim()}
                className="w-full py-2.5 px-4 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white font-bold text-xs shadow-md transition-all cursor-pointer flex items-center justify-center"
              >
                {linking ? 'Linking Student...' : 'LINK STUDENT PROFILE'}
              </button>
            </form>
          </div>

          {/* Linked Student Directories */}
          <div className="glass-panel border border-zinc-800 rounded-3xl p-5 text-left">
            <h3 className="text-sm font-bold text-zinc-200 mb-4 pb-2 border-b border-zinc-900">
              Linked Learners ({students.length})
            </h3>

            {students.length === 0 ? (
              <p className="text-zinc-600 text-xs py-4 text-center">No student profiles linked yet.</p>
            ) : (
              <div className="space-y-2">
                {students.map(student => {
                  const isSelected = selectedStudent && selectedStudent.id === student.id;
                  return (
                    <div
                      key={student.id}
                      onClick={() => {
                        playSound('click');
                        setSelectedStudent(student);
                        setError('');
                      }}
                      className={`flex items-center justify-between p-3 rounded-2xl border transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-violet-950/15 border-violet-500/30'
                          : 'bg-zinc-900/30 border-zinc-800 hover:border-zinc-700/60'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <img
                          src={student.avatarUrl}
                          alt={student.displayName}
                          className="h-9 w-9 rounded-xl border border-zinc-800 object-cover"
                        />
                        <div>
                          <h4 className="font-bold text-xs text-zinc-100">{student.displayName}</h4>
                          <span className="text-[9px] text-zinc-500">LV {student.level} • {student.xp} XP</span>
                        </div>
                      </div>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleUnlinkStudent(student.id);
                        }}
                        className="p-1.5 rounded-lg text-zinc-600 hover:text-rose-400 hover:bg-rose-500/10 transition-all"
                        title="Unlink student"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

        </div>

        {/* Center & Right Columns: Progress Dashboard of Selected Student */}
        <div className="lg:col-span-2">
          
          {!selectedStudent ? (
            <div className="glass-panel border border-zinc-800 rounded-3xl p-12 text-center flex flex-col items-center justify-center h-full">
              <Users className="h-12 w-12 text-zinc-700 mb-3 animate-pulse" />
              <h4 className="text-zinc-400 font-bold text-sm">No Student Selected</h4>
              <p className="text-zinc-500 text-xs mt-1 max-w-sm">
                Link or select a student from the directory on the left to monitor their interactive game statistics.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              
              {/* Student Overview Header */}
              <div className="glass-panel border border-zinc-800 rounded-3xl p-5 text-left flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 relative overflow-hidden">
                <div className="absolute right-0 top-0 h-28 w-28 rounded-full bg-violet-600/5 blur-[55px]" />
                
                <div className="flex items-center gap-4">
                  <img
                    src={selectedStudent.avatarUrl}
                    alt={selectedStudent.displayName}
                    className="h-16 w-16 rounded-2xl border-2 border-violet-500 object-cover shadow-[0_0_15px_rgba(139,92,246,0.2)]"
                  />
                  <div>
                    <h3 className="text-lg font-bold text-white">{selectedStudent.displayName}</h3>
                    <p className="text-xs text-zinc-500 mt-0.5">{selectedStudent.email}</p>
                    <div className="flex gap-2 mt-2">
                      <span className="text-[9px] font-black text-violet-400 bg-violet-500/10 px-2 py-0.5 rounded border border-violet-500/10">
                        LEVEL {selectedStudent.level}
                      </span>
                      <span className="text-[9px] font-black text-orange-400 bg-orange-500/10 px-2 py-0.5 rounded border border-orange-500/10 flex items-center gap-0.5">
                        <Flame className="h-3 w-3 fill-orange-500/20" />
                        {selectedStudent.streak.currentCount}d STREAK
                      </span>
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest block">Accumulated Loot</span>
                  <span className="text-2xl font-black text-white block mt-1">{selectedStudent.xp} XP</span>
                </div>
              </div>

              {/* Learning Progress & Radar strength grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Course Enrollments Status */}
                <div className="glass-panel border border-zinc-800 rounded-3xl p-5 text-left space-y-4">
                  <h3 className="text-sm font-bold text-zinc-200 border-b border-zinc-900 pb-2 flex items-center gap-1.5">
                    <BookOpen className="h-4 w-4 text-violet-400" />
                    Syllabus Completions
                  </h3>

                  {selectedStudent.courses.length === 0 ? (
                    <p className="text-zinc-600 text-xs py-4 text-center">Student has not enrolled in any courses.</p>
                  ) : (
                    <div className="space-y-4 max-h-[220px] overflow-y-auto pr-1">
                      {selectedStudent.courses.map(course => (
                        <div key={course.id} className="space-y-1.5">
                          <div className="flex justify-between items-center text-xs">
                            <span className="text-zinc-300 font-semibold">{course.title}</span>
                            <span className="text-zinc-500 font-bold">{course.progressPercent}%</span>
                          </div>
                          <ProgressBar value={course.progressPercent} color={course.progressPercent === 100 ? 'green' : 'violet'} size="sm" />
                          <span className="text-[9px] text-zinc-500 block">
                            {course.completedLessons} of {course.totalLessons} lessons completed
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Strength Radar Chart */}
                <div className="glass-panel border border-zinc-800 rounded-3xl p-5 text-left flex flex-col items-center">
                  <h3 className="text-sm font-bold text-zinc-200 border-b border-zinc-900 pb-2 w-full flex items-center gap-1.5">
                    <Zap className="h-4 w-4 text-violet-400" />
                    Subject Mastery Radar
                  </h3>

                  <div className="w-[180px] h-[180px] mt-4 flex items-center justify-center relative bg-zinc-950/40 rounded-2xl border border-zinc-900">
                    <svg width="240" height="240" viewBox="0 0 240 240" className="overflow-visible scale-75">
                      
                      {/* Grid boundaries */}
                      <polygon
                        points={selectedStudent.weaknessRadar.map((_, i) => {
                          const { x, y } = getCoordinates(i, 100, selectedStudent.weaknessRadar.length);
                          return `${x},${y}`;
                        }).join(' ')}
                        fill="none"
                        stroke="#27272a"
                        strokeWidth="1"
                      />
                      <polygon
                        points={selectedStudent.weaknessRadar.map((_, i) => {
                          const { x, y } = getCoordinates(i, 50, selectedStudent.weaknessRadar.length);
                          return `${x},${y}`;
                        }).join(' ')}
                        fill="none"
                        stroke="#18181b"
                        strokeWidth="1"
                        strokeDasharray="2,2"
                      />

                      {/* Axes */}
                      {selectedStudent.weaknessRadar.map((item, i) => {
                        const outer = getCoordinates(i, 100, selectedStudent.weaknessRadar.length);
                        const labelAngle = (Math.PI * 2 / selectedStudent.weaknessRadar.length) * i - Math.PI / 2;
                        const labelX = center + 95 * Math.cos(labelAngle);
                        const labelY = center + 95 * Math.sin(labelAngle) + 3;

                        return (
                          <g key={i}>
                            <line x1={center} y1={center} x2={outer.x} y2={outer.y} stroke="#27272a" strokeWidth="1" />
                            <text x={labelX} y={labelY} fill="#a1a1aa" fontSize="10" fontWeight="bold" textAnchor="middle" className="uppercase">
                              {item.subject.split(' ')[0]}
                            </text>
                          </g>
                        );
                      })}

                      {/* Data polygon */}
                      <polygon
                        points={selectedStudent.weaknessRadar.map((item, i) => {
                          const { x, y } = getCoordinates(i, item.score, selectedStudent.weaknessRadar.length);
                          return `${x},${y}`;
                        }).join(' ')}
                        fill="rgba(139, 92, 246, 0.25)"
                        stroke="#8b5cf6"
                        strokeWidth="2"
                      />
                    </svg>
                  </div>
                </div>

              </div>

              {/* Badges and recent quiz history */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Unlocked Badges */}
                <div className="glass-panel border border-zinc-800 rounded-3xl p-5 text-left space-y-4">
                  <h3 className="text-sm font-bold text-zinc-200 border-b border-zinc-900 pb-2 flex items-center gap-1.5">
                    <Trophy className="h-4 w-4 text-violet-400" />
                    Unlocked Badges ({selectedStudent.badges.length})
                  </h3>

                  {selectedStudent.badges.length === 0 ? (
                    <p className="text-zinc-600 text-xs py-4 text-center">No badges earned yet.</p>
                  ) : (
                    <div className="grid grid-cols-3 gap-3 max-h-[220px] overflow-y-auto pr-1">
                      {selectedStudent.badges.map(badge => (
                        <div key={badge.id} className="p-2.5 rounded-xl border border-zinc-850 bg-zinc-900/30 text-center flex flex-col items-center justify-center" title={badge.description}>
                          <span className="text-xl mb-1">{badge.icon}</span>
                          <span className="text-[9px] font-bold text-zinc-200 block truncate w-full">{badge.title}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Recent Quiz Attempts */}
                <div className="glass-panel border border-zinc-800 rounded-3xl p-5 text-left space-y-4">
                  <h3 className="text-sm font-bold text-zinc-200 border-b border-zinc-900 pb-2 flex items-center gap-1.5">
                    <Sword className="h-4 w-4 text-violet-400" />
                    Recent Activity Logs
                  </h3>

                  {selectedStudent.recentAttempts.length === 0 ? (
                    <p className="text-zinc-600 text-xs py-4 text-center">No recent quiz attempts found.</p>
                  ) : (
                    <div className="space-y-2.5 max-h-[220px] overflow-y-auto pr-1">
                      {selectedStudent.recentAttempts.map(attempt => (
                        <div key={attempt.id} className="flex justify-between items-center p-2 rounded-xl bg-zinc-900/40 border border-zinc-850/50">
                          <div>
                            <h4 className="text-[11px] font-bold text-zinc-200 truncate max-w-[150px]">
                              {attempt.lessonId.replace('less_', '').replace('_', ' ').toUpperCase()}
                            </h4>
                            <span className="text-[9px] text-zinc-500">
                              {new Date(attempt.attemptedAt).toLocaleDateString()}
                            </span>
                          </div>

                          <div className="text-right">
                            <span className={`text-[10px] font-black ${attempt.passed ? 'text-emerald-405' : 'text-rose-405'}`}>
                              {attempt.score}% Accuracy
                            </span>
                            <span className="text-[8px] text-zinc-500 block">+{attempt.xpEarned} XP</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

              </div>

            </div>
          )}

        </div>
      </div>

    </div>
  );
}
