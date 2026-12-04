import type { ScanResult } from '../types';

export interface ScanTrendPoint {
  id: string;
  label: string;
  timestamp: string;
  securityScore: number;
  findings: number;
  riskLevel: number;
  source: string;
}

const HISTORY_KEY = 'infraguard_scan_history';
const MAX_HISTORY = 14;

export function computeRiskIndex(result: ScanResult): number {
  const reports = result.findings
    .map(f => f.agentReport?.risk_assessment?.risk_score)
    .filter((n): n is number => typeof n === 'number');
  if (reports.length > 0) {
    const maxScore = Math.max(...reports);
    const avgScore = reports.reduce((a, b) => a + b, 0) / reports.length;
    return Math.min(100, Math.round((avgScore * 0.65 + maxScore * 0.35) * 10));
  }
  const { critical, high, medium, low } = result.summary;
  return Math.min(100, critical * 24 + high * 14 + medium * 6 + low * 2);
}

function toTrendPoint(result: ScanResult, labelOverride?: string): ScanTrendPoint {
  const d = new Date(result.created_at);
  const label =
    labelOverride ??
    d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return {
    id: result.scan_id,
    label,
    timestamp: result.created_at,
    securityScore: result.scores.deployment_readiness,
    findings: result.findings.length,
    riskLevel: computeRiskIndex(result),
    source: result.pipeline?.source ?? 'sample-mock',
  };
}

export function loadScanHistory(): ScanTrendPoint[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ScanTrendPoint[]) : [];
  } catch {
    return [];
  }
}

export function recordScanHistory(result: ScanResult): ScanTrendPoint[] {
  const current = toTrendPoint(result);
  const existing = loadScanHistory().filter(p => p.id !== current.id);
  const next = [...existing, current].slice(-MAX_HISTORY);
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return next;
}

export function getScanTrendSeries(current: ScanResult): ScanTrendPoint[] {
  const history = loadScanHistory();
  const hasCurrent = history.some(p => p.id === current.scan_id);
  const realPoints = hasCurrent ? history : [...history, toTrendPoint(current)];

  if (realPoints.length >= 6) {
    return realPoints;
  }

  // Build baseline history leading smoothly into the real scans so the trend chart
  // is meaningful on first visit and updates live as new scans run.
  const latest = realPoints[realPoints.length - 1]!;
  const needed = 6 - realPoints.length;
  const baselineOffsets = [-22, -11, -16, -4, -8];
  const now = Date.now();
  const baseline: ScanTrendPoint[] = [];

  for (let i = 0; i < needed; i++) {
    const daysAgo = needed - i + (realPoints.length - 1);
    const dt = new Date(now - daysAgo * 86_400_000);
    const label = dt.toLocaleDateString([], { month: 'short', day: 'numeric' });
    const score = Math.max(15, Math.min(98, latest.securityScore + (baselineOffsets[i] ?? -8)));
    const findingsCount = Math.max(0, latest.findings + (score < latest.securityScore ? 2 : 0));
    const risk = Math.max(10, Math.min(98, Math.round(100 - score * 0.75)));
    baseline.push({
      id: `baseline-${i}`,
      label,
      timestamp: dt.toISOString(),
      securityScore: score,
      findings: findingsCount,
      riskLevel: risk,
      source: 'baseline',
    });
  }

  return [...baseline, ...realPoints];
}
