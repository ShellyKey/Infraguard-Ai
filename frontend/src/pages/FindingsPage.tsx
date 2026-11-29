import { useState } from 'react';
import { Card } from '../components/Card';
import { FindingsTable } from '../components/FindingsTable';
import { FindingDrawer } from '../components/FindingDrawer';
import { EmptyState } from '../components/EmptyError';
import { useScanResult } from '../hooks/useScanResult';
import type { Finding } from '../types';

const SEV_CONFIG = [
  { key: 'critical' as const, label: 'Critical', color: '#F87171', glow: 'rgba(248,113,113,0.15)', border: 'rgba(248,113,113,0.25)' },
  { key: 'high'     as const, label: 'High',     color: '#FB923C', glow: 'rgba(251,146,60,0.15)',  border: 'rgba(251,146,60,0.25)' },
  { key: 'medium'   as const, label: 'Medium',   color: '#FBBF24', glow: 'rgba(251,191,36,0.15)',  border: 'rgba(251,191,36,0.25)' },
  { key: 'low'      as const, label: 'Low',      color: '#60A5FA', glow: 'rgba(96,165,250,0.15)',   border: 'rgba(96,165,250,0.25)' },
];

export function FindingsPage() {
  const [selectedFinding, setSelectedFinding] = useState<Finding | null>(null);
  const result = useScanResult();

  if (!result) {
    return <EmptyState message="No scan results yet. Run a scan to see findings." />;
  }

  return (
    <div className="space-y-5 page-enter">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
          Security <span className="gradient-text">Findings</span>
        </h1>
        <p className="text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>
          {result.findings.length} issues found across {new Set(result.findings.map(f => f.file)).size} files
        </p>
      </div>

      {/* Severity summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {SEV_CONFIG.map(({ key, label, color, glow, border }, i) => (
          <div
            key={key}
            className="p-4 rounded-2xl flex items-center gap-3 card-in"
            style={{
              background: glow,
              border: `1px solid ${border}`,
              animationDelay: `${i * 60}ms`,
            }}
          >
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 text-lg font-bold"
              style={{ background: `${color}20`, color }}
            >
              {result.summary[key]}
            </div>
            <div>
              <p className="text-xs font-medium" style={{ color: 'rgba(255,255,255,0.5)' }}>{label}</p>
              <p className="text-xl font-bold leading-tight" style={{ color }}>{result.summary[key]}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Findings Table */}
      <Card className="p-5">
        <FindingsTable
          findings={result.findings}
          onRowClick={f => setSelectedFinding(f)}
        />
      </Card>

      {/* Detail Drawer */}
      <FindingDrawer
        finding={selectedFinding}
        allFindings={result.findings}
        onClose={() => setSelectedFinding(null)}
      />
    </div>
  );
}
