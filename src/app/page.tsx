'use client';

import Link from 'next/link';
import { useGameStore } from '@/lib/store';
import { ArrowRight, Flame, Target, Trophy, ShieldAlert, Sparkles, BookOpen, Star } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function LandingPage() {
  const { user, playSound } = useGameStore();
  const router = useRouter();

  // If already logged in, redirect straight to dashboard
  useEffect(() => {
    if (user) {
      router.push('/dashboard');
    }
  }, [user, router]);

  return (
    <div className="flex flex-col items-center justify-center py-12 md:py-24 text-center">
      
      {/* Hero Badge */}
      <div className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-violet-500/10 border border-violet-500/20 text-violet-400 font-semibold text-xs animate-bounce mb-8">
        <Sparkles className="h-4 w-4" />
        THE FUTURE OF LEARNING IS HERE
      </div>

      {/* Main Heading */}
      <h1 className="max-w-4xl text-5xl md:text-7xl font-extrabold tracking-tight text-white leading-none">
        Master Tech Skills <br className="hidden md:inline" />
        Through{' '}
        <span className="bg-gradient-to-r from-violet-400 via-fuchsia-400 to-indigo-400 bg-clip-text text-transparent">
          Gamified Adventures
        </span>
      </h1>

      {/* Subtitle */}
      <p className="mt-6 max-w-2xl text-lg text-zinc-400">
        Combine the intense engagement loops of Duolingo with the educational depth of a full stack university. Learn HTML, CSS, React, and Artificial Intelligence with streaks, badges, and end-of-module Boss Battles!
      </p>

      {/* CTA Buttons */}
      <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center items-center">
        <Link
          href="/auth"
          className="group flex items-center gap-2 py-3.5 px-8 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-base shadow-[0_4px_20px_rgba(139,92,246,0.4)] transition-all transform hover:-translate-y-0.5"
          onClick={() => playSound('click')}
        >
          Start Your Quest Free
          <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
        </Link>
        <Link
          href="/auth?tab=login"
          className="py-3.5 px-8 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white hover:bg-zinc-800/60 font-bold text-base transition-all"
          onClick={() => playSound('click')}
        >
          Sign In
        </Link>
      </div>

      {/* Key Feature Pillars */}
      <div className="mt-24 grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl w-full text-left">
        
        {/* Learning Pillar */}
        <div className="glass-panel rounded-2xl p-6 border border-zinc-800">
          <div className="h-12 w-12 rounded-xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center text-violet-400 mb-6">
            <BookOpen className="h-6 w-6" />
          </div>
          <h3 className="text-xl font-bold text-zinc-100">Structured Syllabus</h3>
          <p className="mt-3 text-sm text-zinc-400 leading-relaxed">
            Progress through high-fidelity Modules and interactive Lessons. Take quizzes that check your understanding instantly.
          </p>
        </div>

        {/* Gamification Pillar */}
        <div className="glass-panel rounded-2xl p-6 border border-zinc-800">
          <div className="h-12 w-12 rounded-xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-center text-orange-400 mb-6">
            <Flame className="h-6 w-6 animate-flame" />
          </div>
          <h3 className="text-xl font-bold text-zinc-100">Streaks & Quests</h3>
          <p className="mt-3 text-sm text-zinc-400 leading-relaxed">
            Maintain daily streaks to multiplier rewards. Complete daily objectives and weekly quest challenges to claim massive bonus XP drops.
          </p>
        </div>

        {/* Boss Battle Pillar */}
        <div className="glass-panel rounded-2xl p-6 border border-zinc-800">
          <div className="h-12 w-12 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 mb-6">
            <Target className="h-6 w-6" />
          </div>
          <h3 className="text-xl font-bold text-zinc-100">Module Boss Fights</h3>
          <p className="mt-3 text-sm text-zinc-400 leading-relaxed">
            Complete a module and challenge the end-of-stage Boss! Answer questions within time limits under dynamic health bar battle mechanics.
          </p>
        </div>

      </div>

      {/* Social proof banner */}
      <div className="mt-24 p-8 glass-panel border border-zinc-800 rounded-3xl max-w-4xl w-full flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="text-left">
          <div className="flex items-center gap-1 text-amber-400 mb-2">
            {[1, 2, 3, 4, 5].map(i => <Star key={i} className="h-4 w-4 fill-amber-500" />)}
          </div>
          <h4 className="text-lg font-bold text-zinc-100">Loved by 10,000+ Learners</h4>
          <p className="text-sm text-zinc-400">"Duolingo for Web Dev. I actually finish coding courses now."</p>
        </div>
        <div className="flex -space-x-3 overflow-hidden">
          {[
            'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&h=100&q=80',
            'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=100&h=100&q=80',
            'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=100&h=100&q=80',
            'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=100&h=100&q=80'
          ].map((url, i) => (
            <img
              key={i}
              className="inline-block h-10 w-10 rounded-full ring-2 ring-zinc-950 object-cover"
              src={url}
              alt="User avatar"
            />
          ))}
        </div>
      </div>
      
    </div>
  );
}
