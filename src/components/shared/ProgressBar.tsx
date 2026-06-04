'use client';

interface ProgressBarProps {
  value: number; // 0 to 100
  color?: 'violet' | 'orange' | 'green' | 'rose' | 'amber';
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
}

export default function ProgressBar({
  value,
  color = 'violet',
  size = 'md',
  showLabel = false,
}: ProgressBarProps) {
  const percent = Math.max(0, Math.min(100, value));

  const colors = {
    violet: 'bg-gradient-to-r from-violet-600 to-indigo-500 shadow-[0_0_8px_rgba(139,92,246,0.4)]',
    orange: 'bg-gradient-to-r from-orange-500 to-amber-500 shadow-[0_0_8px_rgba(249,115,22,0.4)]',
    green: 'bg-gradient-to-r from-emerald-500 to-green-500 shadow-[0_0_8px_rgba(16,185,129,0.4)]',
    rose: 'bg-gradient-to-r from-rose-500 to-red-500 shadow-[0_0_8px_rgba(244,63,94,0.4)]',
    amber: 'bg-gradient-to-r from-amber-500 to-yellow-500 shadow-[0_0_8px_rgba(245,158,11,0.4)]',
  };

  const sizes = {
    sm: 'h-1.5',
    md: 'h-3',
    lg: 'h-5',
  };

  return (
    <div className="w-full">
      {showLabel && (
        <div className="flex justify-between items-center mb-1 text-xs font-semibold text-zinc-400">
          <span>Progress</span>
          <span>{percent}%</span>
        </div>
      )}
      <div className={`w-full bg-zinc-800/80 rounded-full overflow-hidden border border-zinc-700/30 ${sizes[size]}`}>
        <div
          className={`h-full rounded-full transition-all duration-500 ease-out ${colors[color]}`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
