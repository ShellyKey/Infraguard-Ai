import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell, X, ShieldAlert, AlertTriangle, Lightbulb, Wrench,
  ArrowRight, CheckCheck, FileCode2, Activity,
} from 'lucide-react';
import { Badge } from './Badge';
import type { Finding, ScanResult, Severity } from '../types';
import type { UserSettings } from './AccountModal';

export interface NotificationItem {
  id: string;
  kind: 'summary' | 'finding';
  title: string;
  subtitle: string;
  time: string;
  dot: string;
  severity?: Severity;
  finding?: Finding;
  summaryInfo?: {
    readiness: number;
    total: number;
    critical: number;
    high: number;
    medium: number;
    low: number;
    files: string[];
    durationMs?: number;
  };
}

const SEVERITY_RANK: Record<Severity, number> = {
  critical: 4,
  high: 3,
  medium: 2,
  low: 1,
};

const MIN_RANK: Record<UserSettings['minAlertSeverity'], number> = {
  all: 1,
  medium: 2,
  high: 3,
  critical: 4,
};

const DOT_COLOR: Record<Severity, string> = {
  critical: '#F87171',
  high: '#FB923C',
  medium: '#FBBF24',
  low: '#60A5FA',
};

function formatTimeAgo(iso?: string): string {
  if (!iso) return 'just now';
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return 'just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  return `${Math.floor(diffSec / 3600)}h ago`;
}

function loadScanNotifications(minSeverity: UserSettings['minAlertSeverity']): NotificationItem[] {
  try {
    const raw = sessionStorage.getItem('infraguard_scan_result');
    if (!raw) {
      return [
        {
          id: 'welcome-ready',
          kind: 'summary',
          title: 'Scanner ready',
          subtitle: 'Upload IaC files or run the sample project',
          time: 'now',
          dot: '#A78BFA',
        },
      ];
    }
    const scan = JSON.parse(raw) as ScanResult;
    const files = scan.pipeline?.files_scanned ?? Array.from(new Set(scan.findings.map(f => f.file.split('/').pop() || f.file)));
    const timeLabel = formatTimeAgo(scan.created_at);

    const items: NotificationItem[] = [
      {
        id: `scan-${scan.scan_id}`,
        kind: 'summary',
        title: `Scan complete · ${scan.findings.length} issue(s)`,
        subtitle: `Readiness ${scan.scores.deployment_readiness}/100 across ${files.length} file(s)`,
        time: timeLabel,
        dot: scan.summary.critical > 0 ? '#F87171' : '#34D399',
        summaryInfo: {
          readiness: scan.scores.deployment_readiness,
          total: scan.findings.length,
          critical: scan.summary.critical,
          high: scan.summary.high,
          medium: scan.summary.medium,
          low: scan.summary.low,
          files,
          durationMs: scan.pipeline?.total_duration_ms,
        },
      },
    ];

    const threshold = MIN_RANK[minSeverity];
    const sorted = [...scan.findings]
      .filter(f => SEVERITY_RANK[f.severity] >= threshold)
      .sort((a, b) => SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity])
      .slice(0, 6);

    for (const f of sorted) {
      const fileName = f.file.split('/').pop() || f.file;
      items.push({
        id: `finding-${scan.scan_id}-${f.id}`,
        kind: 'finding',
        title: f.title,
        subtitle: `${fileName}${f.line != null ? `:${f.line}` : ''} · ${f.scanner}`,
        time: timeLabel,
        dot: DOT_COLOR[f.severity],
        severity: f.severity,
        finding: f,
      });
    }

    return items;
  } catch {
    return [];
  }
}

interface NotificationsBellProps {
  open: boolean;
  onToggle: () => void;
  onCloseDropdown: () => void;
  minAlertSeverity: UserSettings['minAlertSeverity'];
  routeKey: string;
}

export function NotificationsBell({
  open,
  onToggle,
  onCloseDropdown,
  minAlertSeverity,
  routeKey,
}: NotificationsBellProps) {
  const navigate = useNavigate();
  const [readIds, setReadIds] = useState<Record<string, boolean>>({});
  const [selected, setSelected] = useState<NotificationItem | null>(null);

  const notifications = useMemo(
    () => loadScanNotifications(minAlertSeverity),
    // Re-read when dropdown opens or route changes after a new scan
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [open, minAlertSeverity, routeKey],
  );

  const unreadCount = notifications.filter(n => !readIds[n.id]).length;

  const handleOpenNotification = (item: NotificationItem) => {
    setReadIds(prev => ({ ...prev, [item.id]: true }));
    onCloseDropdown();
    setSelected(item);
  };

  const handleMarkAllRead = () => {
    const next: Record<string, boolean> = {};
    notifications.forEach(n => { next[n.id] = true; });
    setReadIds(next);
  };

  return (
    <>
      <div className="relative">
        <button
          type="button"
          onClick={onToggle}
          aria-label="Notifications"
          className="relative p-2 rounded-xl transition-all"
          style={{ color: 'var(--text-secondary)', border: '1px solid transparent' }}
          onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.background = 'var(--bg-elevated)'; }}
          onMouseLeave={e => { e.currentTarget.style.borderColor = 'transparent'; e.currentTarget.style.background = 'transparent'; }}
        >
          <Bell className="w-4 h-4" />
          {unreadCount > 0 && (
            <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full animate-pulse-dot" style={{ background: '#A78BFA' }} />
          )}
        </button>

        {open && (
          <div
            className="absolute right-0 top-10 w-80 rounded-2xl p-3 z-50"
            style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', boxShadow: '0 20px 60px rgba(0,0,0,0.45)' }}
          >
            <div className="flex items-center justify-between mb-2 px-1">
              <p className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                Notifications {unreadCount > 0 && <span style={{ color: '#A78BFA' }}>({unreadCount})</span>}
              </p>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  className="inline-flex items-center gap-1 text-[11px] font-medium"
                  style={{ color: '#A78BFA' }}
                >
                  <CheckCheck className="w-3 h-3" /> Mark read
                </button>
              )}
            </div>

            <div className="space-y-1 max-h-80 overflow-y-auto">
              {notifications.map((n) => {
                const isRead = !!readIds[n.id];
                return (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => handleOpenNotification(n)}
                    className="w-full text-left flex items-start gap-3 p-2.5 rounded-xl cursor-pointer transition-all"
                    style={{ opacity: isRead ? 0.72 : 1 }}
                    onMouseEnter={e => (e.currentTarget.style.background = 'var(--bg-elevated)')}
                    onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                  >
                    <span className="w-2 h-2 rounded-full mt-1.5 shrink-0" style={{ background: n.dot }} />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium truncate" style={{ color: 'var(--text-primary)' }}>{n.title}</p>
                      <p className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>{n.subtitle}</p>
                    </div>
                    <span className="text-[10px] shrink-0 mt-0.5" style={{ color: 'var(--text-muted)' }}>{n.time}</span>
                  </button>
                );
              })}
            </div>
            <p className="text-[10px] text-center pt-2 mt-1" style={{ color: 'var(--text-muted)', borderTop: '1px solid var(--border)' }}>
              Tap any notification for detailed explanation
            </p>
          </div>
        )}
      </div>

      {/* Detailed Notification Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(6px)' }}
          onClick={() => setSelected(null)}
        >
          <div
            className="w-full max-w-lg max-h-[85vh] overflow-y-auto rounded-2xl"
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border)',
              boxShadow: '0 24px 80px rgba(0,0,0,0.55)',
            }}
            onClick={e => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div
              className="px-5 py-4 flex items-start justify-between gap-3 sticky top-0"
              style={{ background: 'var(--bg-card)', borderBottom: '1px solid var(--border)' }}
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 mb-1.5">
                  {selected.severity ? (
                    <Badge severity={selected.severity} />
                  ) : (
                    <span
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold"
                      style={{ background: 'rgba(124,58,237,0.18)', color: '#A78BFA' }}
                    >
                      <Activity className="w-3 h-3" /> Scan Summary
                    </span>
                  )}
                  <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{selected.time}</span>
                </div>
                <h3 className="text-sm font-bold leading-snug" style={{ color: 'var(--text-primary)' }}>
                  {selected.title}
                </h3>
                <p className="text-xs font-mono mt-1" style={{ color: 'var(--text-muted)' }}>
                  {selected.subtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close notification details"
                className="p-1.5 rounded-xl shrink-0"
                style={{ color: 'var(--text-muted)', border: '1px solid var(--border)' }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 space-y-3.5">
              {selected.finding ? (
                <>
                  <div className="p-3.5 rounded-xl" style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}>
                    <div className="flex items-center gap-2 mb-1.5">
                      <Lightbulb className="w-4 h-4" style={{ color: '#fbbf24' }} />
                      <span className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>Explanation</span>
                    </div>
                    <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                      {selected.finding.ai.explanation}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-3.5 rounded-xl" style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}>
                      <div className="flex items-center gap-2 mb-1.5">
                        <ShieldAlert className="w-4 h-4" style={{ color: '#f87171' }} />
                        <span className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>Risk</span>
                      </div>
                      <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                        {selected.finding.ai.risk}
                      </p>
                    </div>
                    <div className="p-3.5 rounded-xl" style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}>
                      <div className="flex items-center gap-2 mb-1.5">
                        <AlertTriangle className="w-4 h-4" style={{ color: '#fb923c' }} />
                        <span className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>Impact</span>
                      </div>
                      <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                        {selected.finding.ai.impact}
                      </p>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl" style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}>
                    <div className="flex items-center gap-2 mb-1.5">
                      <Wrench className="w-4 h-4" style={{ color: '#a78bfa' }} />
                      <span className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>Recommended Fix</span>
                    </div>
                    <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                      {selected.finding.ai.recommendation}
                    </p>
                  </div>

                  {selected.finding.ai.fixed_code && (
                    <div
                      className="rounded-xl p-3 overflow-x-auto"
                      style={{ background: 'rgba(74,222,128,0.07)', border: '1px solid rgba(74,222,128,0.22)' }}
                    >
                      <p className="text-[11px] font-semibold mb-1.5" style={{ color: '#4ade80' }}>
                        Suggested Fix Snippet
                      </p>
                      <pre className="text-xs font-mono whitespace-pre leading-relaxed" style={{ color: '#86efac' }}>
                        {selected.finding.ai.fixed_code}
                      </pre>
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-2">
                    <span className="text-[11px] font-mono" style={{ color: 'var(--text-muted)' }}>
                      Resource: {selected.finding.resource}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setSelected(null);
                        navigate('/findings');
                      }}
                      className="btn-glow inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white"
                    >
                      View in Findings <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </>
              ) : selected.summaryInfo ? (
                <>
                  <div className="grid grid-cols-4 gap-2">
                    {[
                      { label: 'Critical', val: selected.summaryInfo.critical, color: '#F87171' },
                      { label: 'High', val: selected.summaryInfo.high, color: '#FB923C' },
                      { label: 'Medium', val: selected.summaryInfo.medium, color: '#FBBF24' },
                      { label: 'Low', val: selected.summaryInfo.low, color: '#60A5FA' },
                    ].map(s => (
                      <div
                        key={s.label}
                        className="p-3 rounded-xl text-center"
                        style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
                      >
                        <p className="text-[10px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>{s.label}</p>
                        <p className="text-lg font-bold mt-0.5" style={{ color: s.color }}>{s.val}</p>
                      </div>
                    ))}
                  </div>

                  <div className="p-3.5 rounded-xl space-y-1.5" style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}>
                    <div className="flex items-center gap-2">
                      <FileCode2 className="w-4 h-4" style={{ color: '#60A5FA' }} />
                      <span className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                        Files Analyzed ({selected.summaryInfo.files.length})
                      </span>
                    </div>
                    <p className="text-xs font-mono leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                      {selected.summaryInfo.files.join(', ')}
                    </p>
                    <p className="text-xs pt-1" style={{ color: 'var(--text-muted)' }}>
                      Deployment Readiness Score: <strong style={{ color: '#A78BFA' }}>{selected.summaryInfo.readiness}/100</strong>
                      {selected.summaryInfo.durationMs ? ` · Completed in ${selected.summaryInfo.durationMs}ms` : ''}
                    </p>
                  </div>

                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setSelected(null);
                        navigate('/dashboard');
                      }}
                      className="btn-glow inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white"
                    >
                      Open Dashboard <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    Upload Terraform (`.tf`), Dockerfile, or Kubernetes YAML files on the Scan page, or run the pre-configured sample project to generate security findings and multi-agent pipeline telemetry.
                  </p>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setSelected(null);
                        navigate('/');
                      }}
                      className="btn-glow inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white"
                    >
                      Go to Scan <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
