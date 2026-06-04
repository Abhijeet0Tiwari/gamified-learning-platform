'use client';

import { useEffect, useState } from 'react';
import { useGameStore } from '@/lib/store';
import { Award, Star, Zap, Flame, User as UserIcon, ShieldCheck, Settings } from 'lucide-react';
import ProgressBar from '@/components/shared/ProgressBar';

interface Badge {
  id: string;
  title: string;
  description: string;
  icon: string;
  xpRequired: number;
}

interface RadarItem {
  subject: string;
  score: number; // 0 to 100
  totalAttempts: number;
}

interface ProfileData {
  enrolledCourses: any[];
  weaknessRadar: RadarItem[];
  streak: {
    currentCount: number;
    longestStreak: number;
  };
  totalCompletedLessons: number;
  badgesCount: number;
  quizAttempts: any[];
  xpTransactions: any[];
}

export default function Profile() {
  const { user, playSound, showXPToast, setUser } = useGameStore();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [allBadges, setAllBadges] = useState<Badge[]>([]);
  const [earnedBadgeIds, setEarnedBadgeIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  // Profile preferences form state
  const [displayName, setDisplayName] = useState('');
  const [role, setRole] = useState<'learner' | 'guardian'>('learner');
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    async function loadProfile() {
      try {
        const pRes = await fetch('/api/me/progress');
        const pData = await pRes.json();
        setProfile(pData);

        const rRes = await fetch('/api/me/rewards');
        const rData = await rRes.json();
        if (rData) {
          setAllBadges(rData.allBadges || []);
          setEarnedBadgeIds(rData.earnedBadges || []);
        }

        if (user) {
          setDisplayName(user.displayName);
          setRole(user.role as any || 'learner');
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    loadProfile();
  }, [user]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim() || updating || !user) return;
    playSound('click');
    setUpdating(true);

    try {
      const res = await fetch('/api/me/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ displayName: displayName.trim(), role }),
      });
      const data = await res.json();
      if (data && data.user) {
        setUser(data.user);
        showXPToast(0, 'Identity settings updated!');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setUpdating(false);
    }
  };

  if (loading || !profile || !user) {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-violet-500 border-t-transparent"></div>
        <p className="mt-4 text-sm text-zinc-500">Loading user achievements...</p>
      </div>
    );
  }

  // Math variables for SVG Radar Spider Chart
  // 5 Subjects mapping: HTML Basics, HTML Semantics, CSS Selectors, Flexbox, AI Fundamentals
  const radarItems = profile.weaknessRadar;
  const numPoints = radarItems.length;
  const center = 135;
  const maxRadius = 90;

  // Compute angles for radar (360 / 5 = 72 degrees each, starting pointing straight up)
  const getCoordinates = (index: number, score: number) => {
    const angle = (Math.PI * 2 / numPoints) * index - Math.PI / 2;
    const valueRadius = (score / 100) * maxRadius;
    const x = center + valueRadius * Math.cos(angle);
    const y = center + valueRadius * Math.sin(angle);
    return { x, y };
  };

  // Generate shaded radar polygon points
  const pointsStr = radarItems.map((item, idx) => {
    const { x, y } = getCoordinates(idx, item.score);
    return `${x},${y}`;
  }).join(' ');

  // Outer grid gridlines (50% and 100% boundary lines)
  const getGridPointsStr = (scale: number) => {
    return radarItems.map((_, idx) => {
      const { x, y } = getCoordinates(idx, 100 * scale);
      return `${x},${y}`;
    }).join(' ');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      
      {/* LEFT COLUMN: User details & Settings preferences */}
      <div className="space-y-6">
        
        {/* User Card */}
        <div className="glass-panel border border-zinc-800 rounded-3xl p-6 text-center relative overflow-hidden">
          <div className="absolute top-0 right-0 h-24 w-24 rounded-full bg-violet-600/5 blur-[40px]" />
          
          <img
            src={user.avatarUrl}
            alt={user.displayName}
            className="h-20 w-20 rounded-2xl bg-zinc-900 border-2 border-violet-500 shadow-[0_0_15px_rgba(139,92,246,0.3)] mx-auto object-cover"
          />

          <h3 className="text-xl font-bold text-zinc-100 mt-4 flex items-center justify-center gap-1.5">
            {user.displayName}
            {user.role === 'admin' && (
              <span title="Admin User">
                <ShieldCheck className="h-4.5 w-4.5 text-rose-400" />
              </span>
            )}
          </h3>
          <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest block">
            Level {user.level} Programmer
          </span>

          <div className="grid grid-cols-3 gap-2 border-t border-zinc-900 pt-5 mt-5 text-center">
            <div>
              <span className="text-base font-black text-zinc-200">{user.xp}</span>
              <p className="text-[9px] text-zinc-500 uppercase mt-0.5">Total XP</p>
            </div>
            <div>
              <span className="text-base font-black text-zinc-200">{profile.totalCompletedLessons}</span>
              <p className="text-[9px] text-zinc-500 uppercase mt-0.5">Lessons</p>
            </div>
            <div>
              <span className="text-base font-black text-zinc-200">{profile.streak.currentCount}d</span>
              <p className="text-[9px] text-zinc-500 uppercase mt-0.5">Streak</p>
            </div>
          </div>
        </div>

        {/* Profile Settings Preferences */}
        <div className="glass-panel border border-zinc-800 rounded-3xl p-5">
          <h3 className="text-base font-bold text-zinc-200 flex items-center gap-2 mb-4 border-b border-zinc-900 pb-2">
            <Settings className="h-4.5 w-4.5 text-zinc-500" />
            Identity Settings
          </h3>

          <form onSubmit={handleUpdateProfile} className="space-y-4">
            <div>
              <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1.5 pl-0.5">
                Display Name
              </label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl py-2 px-3 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-violet-500/60 transition-all"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1.5 pl-0.5">
                Account Role
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as any)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl py-2 px-3 text-xs text-zinc-300 focus:outline-none focus:border-violet-500/60 transition-all"
              >
                <option value="learner">Student / Learner</option>
                <option value="guardian">Parent / Guardian</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={updating || (displayName.trim() === user.displayName && role === user.role)}
              className="w-full py-2 px-4 rounded-lg bg-zinc-850 hover:bg-zinc-800 disabled:opacity-40 text-zinc-300 font-bold text-xs border border-zinc-800/80 transition-all cursor-pointer flex items-center justify-center"
            >
              {updating ? 'Saving changes...' : 'Save settings'}
            </button>
          </form>
        </div>

      </div>

      {/* CENTER & RIGHT COLUMNS: Weakness Radar & Badges */}
      <div className="lg:col-span-2 space-y-6">
        
        {/* Weakness Radar Map */}
        <div className="glass-panel border border-zinc-800 rounded-3xl p-5">
          <h3 className="text-lg font-bold text-zinc-200 flex items-center gap-2 mb-4 border-b border-zinc-900 pb-2.5">
            <Zap className="h-5 w-5 text-violet-400" />
            Syllabus Strength Radar
          </h3>

          <div className="flex flex-col md:flex-row items-center gap-6">
            
            {/* SVG Radar Chart graph */}
            <div className="w-[270px] h-[270px] shrink-0 bg-zinc-950/40 rounded-2xl flex items-center justify-center relative border border-zinc-900">
              <svg width="270" height="270" className="overflow-visible">
                
                {/* 100% Boundary Ring */}
                <polygon
                  points={getGridPointsStr(1)}
                  fill="none"
                  stroke="#27272a"
                  strokeWidth="1"
                />

                {/* 50% Boundary Ring */}
                <polygon
                  points={getGridPointsStr(0.5)}
                  fill="none"
                  stroke="#18181b"
                  strokeWidth="1"
                  strokeDasharray="3,3"
                />

                {/* Axis lines and text labels */}
                {radarItems.map((item, idx) => {
                  const outer = getCoordinates(idx, 100);
                  const labelRadius = 112; // push labels further out
                  const labelAngle = (Math.PI * 2 / numPoints) * idx - Math.PI / 2;
                  const labelX = center + labelRadius * Math.cos(labelAngle);
                  const labelY = center + labelRadius * Math.sin(labelAngle) + 3; // vertical adjust

                  return (
                    <g key={idx}>
                      {/* Axis line */}
                      <line
                        x1={center} y1={center}
                        x2={outer.x} y2={outer.y}
                        stroke="#27272a"
                        strokeWidth="1"
                      />
                      
                      {/* Text label */}
                      <text
                        x={labelX}
                        y={labelY}
                        fill="#a1a1aa"
                        fontSize="9"
                        fontWeight="bold"
                        textAnchor="middle"
                        className="tracking-wider uppercase"
                      >
                        {item.subject.split(' ')[0]}
                      </text>
                    </g>
                  );
                })}

                {/* Shaded data polygon representing user's score mapping */}
                <polygon
                  points={pointsStr}
                  fill="rgba(139, 92, 246, 0.25)"
                  stroke="#8b5cf6"
                  strokeWidth="2.5"
                  className="drop-shadow-[0_0_10px_rgba(139,92,246,0.4)]"
                />

                {/* Data point dot pins */}
                {radarItems.map((item, idx) => {
                  const { x, y } = getCoordinates(idx, item.score);
                  return (
                    <circle
                      key={idx}
                      cx={x} cy={y}
                      r="4"
                      fill="#c084fc"
                      stroke="#8b5cf6"
                      strokeWidth="1"
                    />
                  );
                })}
              </svg>
            </div>

            {/* Explanations text sheet */}
            <div className="flex-1 space-y-3 w-full">
              {radarItems.map((item, idx) => (
                <div key={idx} className="space-y-1.5">
                  <div className="flex justify-between items-center text-xs font-semibold">
                    <span className="text-zinc-300">{item.subject}</span>
                    <span className={`font-bold ${
                      item.score >= 80 ? 'text-emerald-400' :
                      item.score >= 50 ? 'text-amber-400' : 'text-rose-400'
                    }`}>
                      {item.score}% Mastery
                    </span>
                  </div>
                  <ProgressBar value={item.score} color={item.score >= 85 ? 'green' : item.score >= 55 ? 'violet' : 'rose'} size="sm" />
                </div>
              ))}
            </div>

          </div>
        </div>

        {/* Badges Collection Grid */}
        <div className="glass-panel border border-zinc-800 rounded-3xl p-5">
          <h3 className="text-lg font-bold text-zinc-200 flex items-center gap-2 mb-4 border-b border-zinc-900 pb-2.5">
            <Award className="h-5 w-5 text-violet-400" />
            Unlocked Trophies
          </h3>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {allBadges.map(badge => {
              const isEarned = earnedBadgeIds.includes(badge.id);

              return (
                <div
                  key={badge.id}
                  className={`p-4 rounded-2xl border text-center flex flex-col items-center justify-center transition-all ${
                    isEarned
                      ? 'bg-zinc-900/60 border-zinc-800 hover:border-violet-500/25 shadow-md'
                      : 'bg-zinc-950 border-zinc-950 opacity-40 grayscale select-none'
                  }`}
                  title={badge.description}
                >
                  <span className="text-3xl mb-2.5 animate-pulse">{badge.icon}</span>
                  <h4 className="text-xs font-bold text-zinc-200">{badge.title}</h4>
                  <p className="text-[9px] text-zinc-500 mt-1 leading-normal max-w-[120px]">
                    {badge.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

      </div>

    </div>
  );
}
