'use client';

import { useState } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Shield, Lock, User, ArrowRight, AlertCircle } from 'lucide-react';
import { useGameStore } from '@/lib/store';

export default function AdminLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();
  const { playSound } = useGameStore();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    playSound('click');

    // Admin login must use an admin credential (we check if it contains admin for now based on current auth options)
    if (!email.toLowerCase().includes('admin')) {
      setError('Unauthorized: Admin credentials required.');
      setLoading(false);
      return;
    }

    try {
      const res = await signIn('credentials', {
        redirect: false,
        email,
        password,
        displayName: 'Administrator'
      });

      if (res?.error) {
        setError('Invalid admin credentials.');
      } else {
        router.push('/admin');
      }
    } catch (err) {
      setError('An error occurred during authentication.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-slate-50 flex items-center justify-center p-4 font-sans">
      <div className="w-full max-w-md animate-in fade-in zoom-in-95 duration-500">
        
        {/* Header */}
        <div className="text-center mb-8">
          <div className="mx-auto h-20 w-20 bg-white rounded-2xl shadow-sm border border-emerald-100 flex items-center justify-center mb-6 relative">
            <div className="absolute inset-0 rounded-2xl bg-emerald-500/10 animate-pulse" />
            <Shield className="h-10 w-10 text-emerald-600 relative z-10" />
          </div>
          <h1 className="text-3xl font-black text-slate-800 tracking-tight">Admin Portal</h1>
          <p className="text-slate-500 text-sm mt-2 font-medium">Secure Access Authentication</p>
        </div>

        {/* Login Card */}
        <div className="bg-white shadow-xl shadow-slate-200/50 rounded-3xl p-8 border border-slate-100 relative overflow-hidden">
          <div className="absolute top-0 right-0 h-32 w-32 bg-emerald-500/5 rounded-full blur-[50px] -mr-10 -mt-10 pointer-events-none" />
          
          {error && (
            <div className="mb-6 flex items-center gap-3 bg-red-50 text-red-600 p-4 rounded-xl border border-red-100 text-sm animate-in slide-in-from-top-2">
              <AlertCircle className="h-5 w-5 flex-shrink-0" />
              <p className="font-semibold">{error}</p>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-5 relative z-10">
            <div>
              <label className="block text-xs font-black text-slate-500 uppercase tracking-wider mb-2 pl-1">
                Admin Identifier
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                  <User className="h-5 w-5" />
                </div>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@platform.com"
                  className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl py-3.5 pl-11 pr-4 text-sm text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-black text-slate-500 uppercase tracking-wider mb-2 pl-1">
                Security Key
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                  <Lock className="h-5 w-5" />
                </div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl py-3.5 pl-11 pr-4 text-sm text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white transition-all"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-sm shadow-lg shadow-emerald-600/20 transition-all flex items-center justify-center gap-2 group mt-2"
            >
              {loading ? (
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
              ) : (
                <>
                  AUTHORIZE ACCESS
                  <ArrowRight className="h-4.5 w-4.5 group-hover:translate-x-1 transition-transform" />
                </>
              )}
            </button>
          </form>

          <div className="mt-8 text-center">
            <button
              onClick={() => router.push('/auth')}
              className="text-xs font-bold text-slate-400 hover:text-emerald-600 transition-colors"
            >
              Return to Learner Login
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
