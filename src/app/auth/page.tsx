'use client';

import { useState, useEffect } from 'react';
import { useGameStore } from '@/lib/store';
import { useRouter, useSearchParams } from 'next/navigation';
import { Sparkles, Mail, Lock, User as UserIcon, AlertCircle } from 'lucide-react';
import { signIn } from 'next-auth/react';

export default function AuthPage() {
  const searchParams = useSearchParams();
  const initialTab = searchParams.get('tab') === 'login' ? 'login' : 'register';
  
  const [activeTab, setActiveTab] = useState<'login' | 'register'>(initialTab);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState('');
  const [loadingForm, setLoadingForm] = useState(false);

  const [googleMocked, setGoogleMocked] = useState(false);
  const [showMockModal, setShowMockModal] = useState(false);
  const [mockEmail, setMockEmail] = useState('');

  const { user, setUser, playSound } = useGameStore();
  const router = useRouter();

  // Fetch Google auth configuration on load
  useEffect(() => {
    fetch('/api/auth/config')
      .then(res => res.json())
      .then(data => {
        if (data && data.mockGoogle) {
          setGoogleMocked(true);
        }
      })
      .catch(err => {
        console.error('Error fetching auth config:', err);
        setGoogleMocked(true);
      });
  }, []);

  // If already logged in, redirect straight to dashboard
  useEffect(() => {
    if (user) {
      router.push('/dashboard');
    }
  }, [user, router]);

  // Support updating tab from URL param query changes
  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam === 'login' || tabParam === 'register') {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoadingForm(true);
    playSound('click');

    try {
      const res = await signIn('credentials', {
        redirect: false,
        email,
        password,
        displayName: activeTab === 'register' ? displayName : undefined,
      });

      if (res?.error) {
        setError(res.error || 'Something went wrong');
        playSound('incorrect');
      } else {
        // Hydration happens via LayoutClientWrapper fetching /api/auth/me
        playSound('correct');
        router.push('/dashboard');
      }
    } catch (err) {
      console.error('Submit Auth error:', err);
      setError('Connection failed. Please check if server is running.');
      playSound('incorrect');
    } finally {
      setLoadingForm(false);
    }
  };

  const handleTabChange = (tab: 'login' | 'register') => {
    playSound('click');
    setActiveTab(tab);
    setError('');
  };

  return (
    <div className="flex min-h-[75vh] flex-col items-center justify-center py-6">
      
      {/* Auth Card */}
      <div className="glass-panel w-full max-w-md border border-zinc-800 rounded-3xl p-8 shadow-[0_20px_50px_rgba(0,0,0,0.5)]">
        
        {/* Header */}
        <div className="flex flex-col items-center mb-8">
          <div className="h-12 w-12 rounded-xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center text-violet-400 mb-3 animate-pulse">
            <Sparkles className="h-6 w-6" />
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-white">
            {activeTab === 'register' ? 'Create Your Account' : 'Welcome Back'}
          </h2>
          <p className="text-zinc-500 text-xs mt-1">
            {activeTab === 'register' ? 'Join GameFide and start your quests' : 'Enter your credentials to resume learning'}
          </p>
        </div>

        {/* Tab Selection */}
        <div className="grid grid-cols-2 bg-zinc-900/60 border border-zinc-800/80 p-1 rounded-xl mb-6">
          <button
            onClick={() => handleTabChange('register')}
            className={`py-2 px-3 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
              activeTab === 'register'
                ? 'bg-zinc-800 text-white shadow-sm'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Sign Up
          </button>
          <button
            onClick={() => handleTabChange('login')}
            className={`py-2 px-3 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
              activeTab === 'login'
                ? 'bg-zinc-800 text-white shadow-sm'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Sign In
          </button>
        </div>

        {/* Display Error */}
        {error && (
          <div className="flex items-start gap-2.5 px-4 py-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs mb-6 animate-pulse">
            <AlertCircle className="h-4.5 w-4.5 shrink-0" />
            <p className="font-medium">{error}</p>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          
          {/* Display Name Input (Only on register) */}
          {activeTab === 'register' && (
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1.5 pl-0.5">DISPLAY NAME</label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-zinc-500">
                  <UserIcon className="h-4.5 w-4.5" />
                </div>
                <input
                  type="text"
                  required
                  placeholder="CodingNinja"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl py-3 pl-10 pr-4 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-violet-500/60 transition-all"
                />
              </div>
            </div>
          )}

          {/* Email Input */}
          <div>
            <label className="block text-xs font-semibold text-zinc-400 mb-1.5 pl-0.5">EMAIL ADDRESS</label>
            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-zinc-500">
                <Mail className="h-4.5 w-4.5" />
              </div>
              <input
                type="email"
                required
                placeholder="ninja@code.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl py-3 pl-10 pr-4 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-violet-500/60 transition-all"
              />
            </div>
            {activeTab === 'login' && email === '' && (
              <span className="text-[10px] text-zinc-600 block mt-1 pl-0.5">
                Tip: Type "admin@gamefide.com" with any password to login as Admin.
              </span>
            )}
          </div>

          {/* Password Input */}
          <div>
            <label className="block text-xs font-semibold text-zinc-400 mb-1.5 pl-0.5">PASSWORD</label>
            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-zinc-500">
                <Lock className="h-4.5 w-4.5" />
              </div>
              <input
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl py-3 pl-10 pr-4 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-violet-500/60 transition-all"
              />
            </div>
          </div>

          {/* Submit button */}
          <button
            type="submit"
            disabled={loadingForm}
            className="w-full py-3.5 px-4 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white font-bold text-sm shadow-[0_4px_12px_rgba(139,92,246,0.25)] transition-all transform hover:-translate-y-0.5 active:translate-y-0 cursor-pointer mt-6 flex justify-center items-center"
          >
            {loadingForm ? (
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
            ) : (
              activeTab === 'register' ? 'START ADVENTURE' : 'SIGN IN TO PLATFORM'
            )}
          </button>

        </form>

        <div className="mt-6 flex items-center">
          <div className="flex-1 border-t border-zinc-800"></div>
          <span className="px-3 text-xs text-zinc-500">OR</span>
          <div className="flex-1 border-t border-zinc-800"></div>
        </div>

        <button
          type="button"
          onClick={() => {
            playSound('click');
            if (googleMocked) {
              setShowMockModal(true);
            } else {
              signIn('google', { callbackUrl: '/dashboard' });
            }
          }}
          className="w-full mt-6 py-3 px-4 rounded-xl border border-zinc-700 bg-zinc-800/50 hover:bg-zinc-800 text-white font-medium text-sm transition-all flex justify-center items-center gap-2 cursor-pointer"
        >
          <svg viewBox="0 0 24 24" width="20" height="20" xmlns="http://www.w3.org/2000/svg">
            <g transform="matrix(1, 0, 0, 1, 27.009001, -39.238998)">
              <path fill="#4285F4" d="M -3.264 51.509 C -3.264 50.719 -3.334 49.969 -3.454 49.239 L -14.754 49.239 L -14.754 53.749 L -8.284 53.749 C -8.574 55.229 -9.424 56.479 -10.684 57.329 L -10.684 60.329 L -6.824 60.329 C -4.564 58.239 -3.264 55.159 -3.264 51.509 Z"/>
              <path fill="#34A853" d="M -14.754 63.239 C -11.514 63.239 -8.804 62.159 -6.824 60.329 L -10.684 57.329 C -11.764 58.049 -13.134 58.489 -14.754 58.489 C -17.884 58.489 -20.534 56.379 -21.484 53.529 L -25.464 53.529 L -25.464 56.619 C -23.494 60.539 -19.444 63.239 -14.754 63.239 Z"/>
              <path fill="#FBBC05" d="M -21.484 53.529 C -21.734 52.809 -21.864 52.039 -21.864 51.239 C -21.864 50.439 -21.724 49.669 -21.484 48.949 L -21.484 45.859 L -25.464 45.859 C -26.284 47.479 -26.754 49.299 -26.754 51.239 C -26.754 53.179 -26.284 54.999 -25.464 56.619 L -21.484 53.529 Z"/>
              <path fill="#EA4335" d="M -14.754 43.989 C -12.984 43.989 -11.404 44.599 -10.154 45.789 L -6.734 42.369 C -8.804 40.429 -11.514 39.239 -14.754 39.239 C -19.444 39.239 -23.494 41.939 -25.464 45.859 L -21.484 48.949 C -20.534 46.099 -17.884 43.989 -14.754 43.989 Z"/>
            </g>
          </svg>
          Sign in with Google
        </button>

      </div>

      {/* Mock Google Login Modal */}
      {showMockModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in p-4">
          <div className="glass-panel w-full max-w-sm border border-zinc-800 bg-zinc-950/95 rounded-3xl p-6 shadow-2xl relative">
            <h3 className="text-lg font-bold text-white flex items-center gap-2 mb-2">
              <Sparkles className="h-5 w-5 text-violet-400" />
              Mock Google Login
            </h3>
            <p className="text-zinc-400 text-xs mb-5 leading-relaxed">
              Google OAuth is not configured. Enter any Google/Gmail address to log in directly for local testing.
            </p>
            
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!mockEmail.trim()) return;
                playSound('click');
                setLoadingForm(true);
                
                try {
                  const res = await signIn('credentials', {
                    redirect: false,
                    email: mockEmail.trim().toLowerCase(),
                    password: 'mock-google-password',
                    displayName: mockEmail.trim().split('@')[0],
                  });

                  if (res?.error) {
                    setError(res.error || 'Mock login failed');
                    playSound('incorrect');
                  } else {
                    playSound('correct');
                    setShowMockModal(false);
                    router.push('/dashboard');
                  }
                } catch (err) {
                  setError('Mock sign in error');
                  playSound('incorrect');
                } finally {
                  setLoadingForm(false);
                }
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-[10px] font-bold text-zinc-400 mb-1.5 pl-0.5">GOOGLE EMAIL ADDRESS</label>
                <div className="relative">
                  <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-zinc-500">
                    <Mail className="h-4.5 w-4.5" />
                  </div>
                  <input
                    type="email"
                    required
                    placeholder="e.g. administrator@gmail.com"
                    value={mockEmail}
                    onChange={(e) => setMockEmail(e.target.value)}
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl py-3 pl-10 pr-4 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-violet-500/60 transition-all"
                  />
                </div>
                <span className="text-[10px] text-zinc-500 block mt-2 pl-0.5">
                  Tip: Include "admin" in your email to instantly grant admin permissions.
                </span>
              </div>

              <div className="flex gap-3 mt-6 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setShowMockModal(false);
                  }}
                  className="flex-1 py-3 px-4 rounded-xl border border-zinc-800 hover:bg-zinc-900 text-zinc-400 font-bold text-xs transition-all cursor-pointer"
                >
                  CANCEL
                </button>
                <button
                  type="submit"
                  disabled={loadingForm || !mockEmail.trim()}
                  className="flex-1 py-3 px-4 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white font-bold text-xs transition-all cursor-pointer shadow-md"
                >
                  DIRECT LOGIN
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
