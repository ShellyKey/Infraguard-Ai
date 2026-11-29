import type { Severity } from '../types';

const SEVERITY_STYLES: Record<Severity, { bg: string; text: string; dot: string; border: string }> = {
  critical: { bg: 'rgba(248,113,113,0.12)', text: '#F87171', dot: '#F87171', border: 'rgba(248,113,113,0.3)' },
  high:     { bg: 'rgba(251,146,60,0.12)',  text: '#FB923C', dot: '#FB923C', border: 'rgba(251,146,60,0.3)' },
  medium:   { bg: 'rgba(251,191,36,0.12)',  text: '#FBBF24', dot: '#FBBF24', border: 'rgba(251,191,36,0.3)' },
  low:      { bg: 'rgba(96,165,250,0.12)',  text: '#60A5FA', dot: '#60A5FA', border: 'rgba(96,165,250,0.3)' },
};

interface BadgeProps {
  severity: Severity;
  className?: string;
}

export function Badge({ severity, className = '' }: BadgeProps) {
  const s = SEVERITY_STYLES[severity];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${className}`}
      style={{ background: s.bg, color: s.text, border: `1px solid ${s.border}` }}
    >
      <span className="w-1.5 h-1.5 rounded-full" style={{ background: s.dot }} />
      {severity}
    </span>
  );
}

interface EstimatedBadgeProps {
  className?: string;
}

export function EstimatedBadge({ className = '' }: EstimatedBadgeProps) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium ${className}`}
      style={{ background: 'rgba(124,58,237,0.15)', color: '#A78BFA', border: '1px solid rgba(124,58,237,0.3)' }}
    >
      estimated
    </span>
  );
}
