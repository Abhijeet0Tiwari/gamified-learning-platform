'use client';

import { useEffect } from 'react';
import { useGameStore } from '@/lib/store';
import confetti from 'canvas-confetti';

export default function ConfettiCanvas() {
  const { confettiTriggered, resetConfetti } = useGameStore();

  useEffect(() => {
    if (confettiTriggered) {
      // Fire confetti bursts
      const duration = 2 * 1000;
      const animationEnd = Date.now() + duration;
      const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 100 };

      const randomInRange = (min: number, max: number) => {
        return Math.random() * (max - min) + min;
      };

      const interval: any = setInterval(() => {
        const timeLeft = animationEnd - Date.now();

        if (timeLeft <= 0) {
          clearInterval(interval);
          resetConfetti();
          return;
        }

        const particleCount = 50 * (timeLeft / duration);
        
        // Confetti pops from two sides
        confetti({
          ...defaults,
          particleCount,
          origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 },
        });
        confetti({
          ...defaults,
          particleCount,
          origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 },
        });
      }, 250);

      return () => clearInterval(interval);
    }
  }, [confettiTriggered, resetConfetti]);

  return null;
}
