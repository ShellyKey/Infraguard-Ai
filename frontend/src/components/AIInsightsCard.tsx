import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, Check, CheckCircle2, AlertTriangle, ShieldAlert, ArrowRight } from 'lucide-react';
import { Card } from './Card';
import type { ScanResult } from '../types';

interface AIInsightsCardProps {
  result: ScanResult;
  className?: string;
}

export function AIInsightsCard({ result, className = '' }: AIInsightsCardProps) {
  const navigate = useNavigate();
  const { summary, scores, findings } = result;

  const statusInfo = useMemo(() => {
    if (summary.critical === 0 && summary.high === 0) {
      return {
        tone: 'good' as const,
        color: '#4ade80',
        bg: 'rgba(74,222,128,0.12)',
        border: 'rgba(74,222,128,0.28)',
        icon: CheckCircle2,
        headline: 'No major risks detected!',
        subtitle:
          findings.length === 0
            ? 'All scanned infrastructure checks passed cleanly.'
            : 'Your deployment is in good shape, with only minor issues to address.',
      };
    }
    if (summary.critical > 0) {
      return {
        tone: 'critical' as const,
        color: '#f87171',
        bg: 'rgba(248,113,113,0.12)',
        border: 'rgba(248,113,113,0.28)',
        icon: ShieldAlert,
        headline: `${summary.critical} critical risk${summary.critical > 1 ? 's' : ''} require action!`,
        subtitle: `Readiness is ${scores.deployment_readiness}/100. Fix critical exposures before deploying to production.`,
      };
    }
    return {
      tone: 'warn' as const,
      color: '#fbbf24',
      bg: 'rgba(251,191,36,0.12)',
      border: 'rgba(251,191,36,0.28)',
      icon: AlertTriangle,
      headline: `${summary.high} high-severity issue${summary.high > 1 ? 's' : ''} found`,
      subtitle: `Readiness is ${scores.deployment_readiness}/100. Hardening these resources will raise your security posture.`,
    };
  }, [summary, scores.deployment_readiness, findings.length]);

  const recommendations = useMemo(() => {
    const rank: Record<string, number> = { critical: 4, high: 3, medium: 2, low: 1 };
    const sorted = [...findings].sort((a, b) => (rank[b.severity] ?? 0) - (rank[a.severity] ?? 0));
    const unique: string[] = [];
    for (const f of sorted) {
      const rec = (f.agentReport?.remediation?.remediation_summary ?? f.ai.recommendation ?? '').trim();
      if (!rec) continue;
      const short = rec.length > 72 ? `${rec.slice(0, 69)}…` : rec;
      if (!unique.includes(short)) unique.push(short);
      if (unique.length >= 3) break;
    }
    if (unique.length === 0) {
      return [
        'Keep S3 public access blocks enabled',
        'Enforce KMS encryption at rest',
        'Follow least-privilege IAM policies',
      ];
    }
    return unique;
  }, [findings]);

  const StatusIcon = statusInfo.icon;

  return (
    <Card className={`p-6 relative overflow-hidden flex flex-col justify-between ${className}`}>
      {/* Subtle AI ambient glow */}
      <div
        className="pointer-events-none absolute -right-10 -bottom-10 w-44 h-44 rounded-full blur-3xl opacity-35"
        style={{ background: 'radial-gradient(circle, #7C3AED 0%, #3B82F6 60%, transparent 100%)' }}
      />

      <div>
        {/* Header */}
        <div className="flex items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <div
              className="w-7 h-7 rounded-lg flex items-center justify-center"
              style={{ background: 'rgba(124,58,237,0.18)', border: '1px solid rgba(124,58,237,0.35)' }}
            >
              <Sparkles className="w-3.5 h-3.5" style={{ color: '#A78BFA' }} />
            </div>
            <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
              {result.ai_status === 'skipped' ? 'Scan Insights' : 'AI Insights'}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('/findings')}
            className="btn-glow inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold text-white"
          >
            View Details <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Status Banner */}
        <div
          className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl mb-3"
          style={{ background: statusInfo.bg, border: `1px solid ${statusInfo.border}` }}
        >
          <StatusIcon className="w-4 h-4 shrink-0" style={{ color: statusInfo.color }} />
          <span className="text-xs font-semibold" style={{ color: statusInfo.color }}>
            {statusInfo.headline}
          </span>
        </div>

        <p className="text-xs leading-relaxed mb-4" style={{ color: 'var(--text-secondary)' }}>
          {statusInfo.subtitle}
        </p>
      </div>

      {/* Quick Recommendations + AI Bot Visual */}
      <div className="flex items-end justify-between gap-3 relative z-10">
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>
            Quick Recommendations
          </p>
          <ul className="space-y-1.5">
            {recommendations.map((rec, i) => (
              <li key={i} className="flex items-start gap-2 text-xs" style={{ color: 'var(--text-secondary)' }}>
                <Check className="w-3.5 h-3.5 mt-0.5 shrink-0" style={{ color: '#4ade80' }} />
                <span className="leading-snug">{rec}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Sleek AI Shield Guardian Illustration */}
        <svg
          viewBox="0 0 96 96"
          className="w-20 h-20 shrink-0 hidden sm:block drop-shadow-[0_0_16px_rgba(124,58,237,0.45)]"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="botHead" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#E2E8F0" />
              <stop offset="100%" stopColor="#94A3B8" />
            </linearGradient>
            <linearGradient id="botShield" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#8B5CF6" />
              <stop offset="100%" stopColor="#3B82F6" />
            </linearGradient>
          </defs>
          {/* Antenna */}
          <line x1="56" y1="10" x2="56" y2="18" stroke="#A78BFA" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="56" cy="9" r="3" fill="#38BDF8" />
          {/* Head */}
          <rect x="34" y="18" width="44" height="32" rx="14" fill="url(#botHead)" />
          {/* Visor */}
          <rect x="40" y="25" width="32" height="17" rx="8" fill="#0F172A" />
          {/* Glowing Eyes */}
          <circle cx="49" cy="33.5" r="3.2" fill="#38BDF8" />
          <circle cx="63" cy="33.5" r="3.2" fill="#38BDF8" />
          {/* Body */}
          <rect x="40" y="52" width="32" height="28" rx="11" fill="url(#botHead)" />
          {/* Core Glow */}
          <circle cx="56" cy="65" r="5" fill="#7C3AED" opacity="0.85" />
          {/* Shield */}
          <path
            d="M22 48 L38 54 V68 C38 77 30 83 22 86 C14 83 6 77 6 68 V54 Z"
            fill="url(#botShield)"
            stroke="#C4B5FD"
            strokeWidth="1.5"
          />
          <path
            d="M16 66 L20.5 70.5 L28.5 61.5"
            fill="none"
            stroke="#4ADE80"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    </Card>
  );
}
