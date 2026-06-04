import { create } from 'zustand';

interface UserSafe {
  id: string;
  email: string;
  role: 'admin' | 'learner' | 'guardian';
  displayName: string;
  avatarUrl: string;
  xp: number;
  level: number;
  preferences: {
    soundEffects: boolean;
    reducedMotion: boolean;
  };
  createdAt: string;
}

interface GameState {
  user: UserSafe | null;
  loading: boolean;
  soundEnabled: boolean;
  confettiTriggered: boolean;
  xpEarnedToast: { show: boolean; amount: number; reason: string } | null;
  levelUpModal: { show: boolean; newLevel: number } | null;
  
  // Actions
  setUser: (user: UserSafe | null) => void;
  setLoading: (loading: boolean) => void;
  setSoundEnabled: (enabled: boolean) => void;
  triggerConfetti: () => void;
  resetConfetti: () => void;
  showXPToast: (amount: number, reason: string) => void;
  hideXPToast: () => void;
  showLevelUp: (newLevel: number) => void;
  hideLevelUp: () => void;
  
  // Audio Player
  playSound: (type: 'correct' | 'incorrect' | 'level-up' | 'quest-complete' | 'click') => void;
}

export const useGameStore = create<GameState>((set, get) => ({
  user: null,
  loading: true,
  soundEnabled: true,
  confettiTriggered: false,
  xpEarnedToast: null,
  levelUpModal: null,

  setUser: (user) => set({ user }),
  setLoading: (loading) => set({ loading }),
  setSoundEnabled: (soundEnabled) => set({ soundEnabled }),
  
  triggerConfetti: () => {
    set({ confettiTriggered: true });
    get().playSound('quest-complete');
  },
  resetConfetti: () => set({ confettiTriggered: false }),
  
  showXPToast: (amount, reason) => {
    set({ xpEarnedToast: { show: true, amount, reason } });
    get().playSound('correct');
    setTimeout(() => {
      set({ xpEarnedToast: null });
    }, 3000);
  },
  hideXPToast: () => set({ xpEarnedToast: null }),
  
  showLevelUp: (newLevel) => {
    set({ levelUpModal: { show: true, newLevel } });
    get().playSound('level-up');
    get().triggerConfetti();
  },
  hideLevelUp: () => set({ levelUpModal: null }),

  playSound: (type) => {
    if (!get().soundEnabled) return;
    
    // We synthesize sounds using standard Web Audio API so we don't depend on external .mp3 assets!
    // This is 100% self-contained, lightweight, and works instantly without asset downloading!
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      
      if (type === 'click') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(400, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(100, ctx.currentTime + 0.1);
        gain.gain.setValueAtTime(0.05, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.1);
      } else if (type === 'correct') {
        // Double ding
        const playDing = (freq: number, start: number, duration: number) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, start);
          gain.gain.setValueAtTime(0.08, start);
          gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(start);
          osc.stop(start + duration);
        };
        playDing(523.25, ctx.currentTime, 0.15); // C5
        playDing(659.25, ctx.currentTime + 0.08, 0.3); // E5
      } else if (type === 'incorrect') {
        // Buzzer sound
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(180, ctx.currentTime);
        osc.frequency.linearRampToValueAtTime(130, ctx.currentTime + 0.3);
        gain.gain.setValueAtTime(0.12, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.3);
      } else if (type === 'level-up') {
        // Upward arpeggio C-E-G-C
        const notes = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99, 1046.50]; // C4, E4, G4, C5, E5, G5, C6
        notes.forEach((freq, idx) => {
          const start = ctx.currentTime + idx * 0.08;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, start);
          gain.gain.setValueAtTime(0.08, start);
          gain.gain.exponentialRampToValueAtTime(0.001, start + 0.25);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(start);
          osc.stop(start + 0.25);
        });
      } else if (type === 'quest-complete') {
        // Victory fanfare
        const playFanfare = (freq: number, start: number, dur: number) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, start);
          gain.gain.setValueAtTime(0.08, start);
          gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(start);
          osc.stop(start + dur);
        };
        playFanfare(392.00, ctx.currentTime, 0.15); // G4
        playFanfare(392.00, ctx.currentTime + 0.15, 0.15); // G4
        playFanfare(392.00, ctx.currentTime + 0.30, 0.15); // G4
        playFanfare(523.25, ctx.currentTime + 0.45, 0.50); // C5
      }
    } catch (e) {
      console.warn('Audio play failure:', e);
    }
  }
}));
