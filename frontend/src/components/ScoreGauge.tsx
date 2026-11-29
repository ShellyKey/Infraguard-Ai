import { useEffect, useState } from 'react';

interface ScoreGaugeProps {
  value: number;
  size?: number;
  label?: string;
  showStatus?: boolean;
}

function getStatus(value: number): { text: string; color: string; glow: string } {
  if (value >= 80) return { text: 'Ready',      color: '#4ade80', glow: 'rgba(74,222,128,0.3)' };
  if (value >= 50) return { text: 'Needs Work', color: '#fbbf24', glow: 'rgba(251,191,36,0.3)' };
  return             { text: 'Not Ready',  color: '#f87171', glow: 'rgba(248,113,113,0.3)' };
}

function getStrokeColor(value: number): [string, string] {
  if (value >= 80) return ['#4ade80', '#22c55e'];
  if (value >= 60) return ['#a3e635', '#84cc16'];
  if (value >= 40) return ['#fbbf24', '#f59e0b'];
  if (value >= 20) return ['#fb923c', '#f97316'];
  return ['#f87171', '#ef4444'];
}

export function ScoreGauge({ value, size = 200, label, showStatus = true }: ScoreGaugeProps) {
  const [animated, setAnimated] = useState(0);
  const strokeWidth = size * 0.075;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const status = getStatus(value);
  const [c1, c2] = getStrokeColor(animated);
  const gradId = `gauge-grad-${size}`;

  useEffect(() => {
    const timer = setTimeout(() => setAnimated(value), 150);
    return () => clearTimeout(timer);
  }, [value]);

  const offset = circumference - (animated / 100) * circumference;

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={c1} />
              <stop offset="100%" stopColor={c2} />
            </linearGradient>
          </defs>
          {/* Track */}
          <circle
            cx={size / 2} cy={size / 2} r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.05)"
            strokeWidth={strokeWidth}
          />
          {/* Progress */}
          <circle
            cx={size / 2} cy={size / 2} r={radius}
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            className="transition-all duration-1000 ease-out"
            style={{ filter: `drop-shadow(0 0 8px ${status.glow})` }}
          />
        </svg>
        {/* Center */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-bold leading-none" style={{ fontSize: size * 0.22, color: 'var(--text-primary)' }}>
            {animated}
          </span>
          {label && (
            <span className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>{label}</span>
          )}
        </div>
      </div>
      {showStatus && (
        <span
          className="text-sm font-semibold px-4 py-1 rounded-full"
          style={{ color: status.color, background: `${status.glow}`, border: `1px solid ${status.color}40` }}
        >
          {status.text}
        </span>
      )}
    </div>
  );
}
