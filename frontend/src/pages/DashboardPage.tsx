import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell,
} from 'recharts';
import {
  Shield, Scale, Server, DollarSign, Wrench, Gauge,
  FileWarning, ArrowRight, Activity, FileCode2,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { Card } from '../components/Card';
import { EstimatedBadge } from '../components/Badge';
import { ScoreGauge } from '../components/ScoreGauge';
import { SeverityDonut } from '../components/SeverityDonut';
import { EmptyState } from '../components/EmptyError';
import { AgentFlow } from '../components/AgentFlow';
import { AgentOutputsPanel } from '../components/AgentOutputsPanel';
import { ScanTrendsCard } from '../components/ScanTrendsCard';
import { AIInsightsCard } from '../components/AIInsightsCard';
import { useScanResult } from '../hooks/useScanResult';

const SCORE_CARDS = [
  { key: 'security'        as const, label: 'Security',        icon: Shield,     from: '#7C3AED', to: '#6366F1' },
  { key: 'compliance'      as const, label: 'Compliance',      icon: Scale,      from: '#8B5CF6', to: '#A78BFA' },
  { key: 'reliability'     as const, label: 'Reliability',     icon: Server,     from: '#06B6D4', to: '#38BDF8' },
  { key: 'cost'            as const, label: 'Cost',            icon: DollarSign, from: '#10B981', to: '#34D399' },
  { key: 'maintainability' as const, label: 'Maintainability', icon: Wrench,     from: '#F59E0B', to: '#FCD34D' },
  { key: 'performance'     as const, label: 'Performance',     icon: Gauge,      from: '#EC4899', to: '#F472B6' },
];

const SCANNER_COLORS = ['#7C3AED', '#3B82F6', '#06B6D4', '#10B981'];

const darkTooltipStyle = {
  background: '#1E2035',
  border: '1px solid rgba(255,255,255,0.1)',
  borderRadius: 12,
  boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
  fontSize: 12,
  color: '#F1F5F9',
};

function scoreStatusLabel(v: number): { text: string; color: string } {
  if (v >= 80) return { text: 'Healthy', color: '#4ade80' };
  if (v >= 55) return { text: 'Moderate', color: '#fbbf24' };
  return { text: 'At Risk', color: '#f87171' };
}

export function DashboardPage() {
  const navigate = useNavigate();
  const result = useScanResult();

  if (!result) {
    return <EmptyState message="No scan results yet. Run a scan to see your dashboard." />;
  }

  const { scores, summary, findings, pipeline } = result;
  const filesScanned = pipeline?.files_scanned ?? Array.from(new Set(findings.map(f => f.file.split('/').pop() || f.file)));
  const sourceLabel = pipeline?.source === 'uploaded-files'
    ? 'Uploaded Files'
    : pipeline?.source === 'sample-backend'
    ? 'Live Backend Scan'
    : 'Sample Project';

  const scannerData = useMemo(() => {
    const map = new Map<string, number>();
    findings.forEach(f => map.set(f.scanner, (map.get(f.scanner) ?? 0) + 1));
    return Array.from(map.entries()).map(([name, count]) => ({ name, count }));
  }, [findings]);

  const riskyFiles = useMemo(() => {
    const map = new Map<string, { critical: number; high: number; total: number }>();
    findings.forEach(f => {
      const e = map.get(f.file) ?? { critical: 0, high: 0, total: 0 };
      if (f.severity === 'critical') e.critical++;
      if (f.severity === 'high') e.high++;
      e.total++;
      map.set(f.file, e);
    });
    return Array.from(map.entries())
      .map(([file, data]) => ({ file, ...data }))
      .sort((a, b) => (b.critical * 10 + b.high * 5 + b.total) - (a.critical * 10 + a.high * 5 + a.total))
      .slice(0, 5);
  }, [findings]);

  const recentActivity = useMemo(() => findings.slice(0, 5), [findings]);

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
            Security <span className="gradient-text">Dashboard</span>
          </h1>
          <p className="text-sm mt-0.5 flex flex-wrap items-center gap-2" style={{ color: 'var(--text-muted)' }}>
            <span>{sourceLabel}</span>
            <span>·</span>
            <span>{filesScanned.length} file(s): {filesScanned.join(', ')}</span>
            <span>·</span>
            <span>{new Date(result.created_at).toLocaleTimeString()}</span>
            {result.ai_status === 'skipped' && <span>· AI analysis skipped</span>}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium"
            style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', color: 'var(--text-secondary)' }}
          >
            <FileCode2 className="w-3.5 h-3.5" style={{ color: '#60A5FA' }} />
            {findings.length} Findings
          </span>
          {scores.estimated && <EstimatedBadge />}
          <button
            onClick={() => navigate('/findings')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold transition-all"
            style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', color: 'var(--text-secondary)' }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(124,58,237,0.4)'; e.currentTarget.style.color = '#a78bfa'; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--text-secondary)'; }}
          >
            View Findings <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Top Row: Bento Grid */}
      <div className="grid grid-cols-12 gap-5">
        {/* Deployment Readiness */}
        <Card className="col-span-12 lg:col-span-3 p-6 flex flex-col items-center justify-center gap-3" glow>
          <p className="text-xs font-semibold uppercase tracking-wider text-center" style={{ color: 'var(--text-muted)' }}>
            Deployment Readiness
          </p>
          <ScoreGauge value={scores.deployment_readiness} label="/100" />
          <p className="text-xs text-center" style={{ color: 'var(--text-muted)' }}>
            {summary.critical} critical · {summary.high} high · {summary.medium + summary.low} other
          </p>
        </Card>

        {/* Severity Donut */}
        <Card className="col-span-12 sm:col-span-6 lg:col-span-3 p-6">
          <p className="text-xs font-semibold uppercase tracking-wider mb-4" style={{ color: 'var(--text-muted)' }}>
            Severity Breakdown
          </p>
          <SeverityDonut summary={summary} size={180} />
        </Card>

        {/* 6 Bento Score Cards */}
        <div className="col-span-12 lg:col-span-6 grid grid-cols-2 sm:grid-cols-3 gap-3">
          {SCORE_CARDS.map(({ key, label, icon: Icon, from, to }, i) => {
            const val = scores[key];
            const status = scoreStatusLabel(val);
            return (
              <motion.div
                key={key}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: i * 0.05 }}
                whileHover={{ y: -2 }}
                onClick={() => navigate('/findings')}
                className="p-4 rounded-2xl cursor-pointer transition-colors flex flex-col justify-between"
                style={{
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border)',
                  boxShadow: 'var(--glow-card)',
                }}
              >
                <div className="flex items-center gap-2 mb-3">
                  <div
                    className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                    style={{ background: `linear-gradient(135deg, ${from}25, ${to}15)`, border: `1px solid ${from}30` }}
                  >
                    <Icon className="w-4 h-4" style={{ color: from }} />
                  </div>
                  <span className="text-xs font-semibold truncate" style={{ color: 'var(--text-muted)' }}>{label}</span>
                </div>

                <div className="flex items-end justify-between gap-2 mb-3">
                  <div className="flex items-end gap-1">
                    <span className="text-2xl font-bold leading-none" style={{ color: 'var(--text-primary)' }}>
                      {val}
                    </span>
                    <span className="text-xs mb-0.5" style={{ color: 'var(--text-muted)' }}>/100</span>
                  </div>
                  <span
                    className="text-[11px] font-semibold px-2 py-0.5 rounded-md"
                    style={{ color: status.color, background: `${status.color}18` }}
                  >
                    {status.text}
                  </span>
                </div>

                <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
                  <div
                    className="h-full rounded-full transition-all duration-1000 ease-out"
                    style={{
                      width: `${val}%`,
                      background: `linear-gradient(90deg, ${from}, ${to})`,
                      boxShadow: `0 0 8px ${from}60`,
                    }}
                  />
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Scan Trends + AI Insights */}
      <div className="grid grid-cols-12 gap-5">
        <ScanTrendsCard result={result} className="col-span-12 lg:col-span-7" />
        <AIInsightsCard result={result} className="col-span-12 lg:col-span-5" />
      </div>

      {result.ai_status !== 'skipped' && (
        <>
          <AgentFlow result={result} />
          <AgentOutputsPanel findings={findings} />
        </>
      )}

            {result.ai_status === 'skipped' && (
        <section className="rounded-xl border border-slate-700 p-6" aria-label="Individual Agent Outputs">
          <h2 className="text-sm font-semibold">Individual Agent Outputs</h2>
          <p className="mt-2 text-sm" style={{ color: 'var(--text-muted)' }}>
            AI analysis was skipped. Configure GROQ_API_KEY on the backend and scan a file with findings to run the four agents.
          </p>
        </section>
      )}

{/* Bottom Row: Scanner Bar + Risky Files + Detected Issues */}
      <div className="grid grid-cols-12 gap-5">
        {/* Findings by Scanner */}
        <Card className="col-span-12 lg:col-span-5 p-6">
          <p className="text-xs font-semibold uppercase tracking-wider mb-5" style={{ color: 'var(--text-muted)' }}>
            Findings by Scanner
          </p>
          <div className="h-64">
            {scannerData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm" style={{ color: 'var(--text-muted)' }}>
                No policy violations detected!
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={scannerData} barSize={40}>
                  <defs>
                    {SCANNER_COLORS.map((c, i) => (
                      <linearGradient key={i} id={`barGrad${i}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={c} stopOpacity={1} />
                        <stop offset="100%" stopColor={c} stopOpacity={0.55} />
                      </linearGradient>
                    ))}
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip contentStyle={darkTooltipStyle} itemStyle={{ color: '#F1F5F9' }} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
                  <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                    {scannerData.map((_, i) => (
                      <Cell key={i} fill={`url(#barGrad${i % SCANNER_COLORS.length})`} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        {/* Top Risky Files */}
        <Card className="col-span-12 md:col-span-6 lg:col-span-4 p-6">
          <div className="flex items-center gap-2 mb-5">
            <FileWarning className="w-4 h-4" style={{ color: '#fb923c' }} />
            <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              Top Risky Files
            </p>
          </div>
          {riskyFiles.length === 0 ? (
            <p className="text-sm py-8 text-center" style={{ color: 'var(--text-muted)' }}>
              All scanned files passed cleanly.
            </p>
          ) : (
            <div className="space-y-2.5">
              {riskyFiles.map(rf => (
                <div
                  key={rf.file}
                  onClick={() => navigate('/findings')}
                  className="flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-all"
                  style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(124,58,237,0.35)'; e.currentTarget.style.background = 'rgba(124,58,237,0.06)'; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.background = 'var(--bg-elevated)'; }}
                >
                  <div
                    className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 font-mono text-xs font-bold"
                    style={{ background: 'rgba(124,58,237,0.12)', color: '#a78bfa' }}
                  >
                    {rf.total}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium font-mono truncate" style={{ color: 'var(--text-primary)' }}>
                      {rf.file.split('/').pop()}
                    </p>
                    <div className="flex gap-2 mt-0.5">
                      {rf.critical > 0 && <span className="text-xs font-semibold" style={{ color: '#f87171' }}>{rf.critical} critical</span>}
                      {rf.high > 0 && <span className="text-xs font-semibold" style={{ color: '#fb923c' }}>{rf.high} high</span>}
                      {rf.critical === 0 && rf.high === 0 && <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{rf.total} issue(s)</span>}
                    </div>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--text-muted)' }} />
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Top Detected Issues */}
        <Card className="col-span-12 md:col-span-6 lg:col-span-3 p-6">
          <div className="flex items-center gap-2 mb-5">
            <Activity className="w-4 h-4" style={{ color: '#A78BFA' }} />
            <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              Detected Issues
            </p>
          </div>
          {recentActivity.length === 0 ? (
            <p className="text-sm py-8 text-center" style={{ color: 'var(--text-muted)' }}>
              No issues detected.
            </p>
          ) : (
            <div className="space-y-3">
              {recentActivity.map((item) => (
                <div
                  key={item.id}
                  onClick={() => navigate('/findings')}
                  className="flex items-start gap-2.5 p-2.5 rounded-xl cursor-pointer transition-colors"
                  onMouseEnter={e => (e.currentTarget.style.background = 'var(--bg-elevated)')}
                  onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                >
                  <span
                    className="w-2 h-2 rounded-full mt-1.5 shrink-0"
                    style={{
                      background: item.severity === 'critical' ? '#F87171' : item.severity === 'high' ? '#FB923C' : item.severity === 'medium' ? '#FBBF24' : '#60A5FA',
                    }}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium truncate" style={{ color: 'var(--text-primary)' }}>{item.title}</p>
                    <p className="text-[11px] font-mono truncate" style={{ color: 'var(--text-muted)' }}>
                      {item.file.split('/').pop()}{item.line != null ? `:${item.line}` : ''} · {item.scanner}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
