import { useMemo, useState } from 'react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import { TrendingUp } from 'lucide-react';
import { Card } from './Card';
import { getScanTrendSeries, type ScanTrendPoint } from '../utils/scanHistory';
import type { ScanResult } from '../types';

interface ScanTrendsCardProps {
  result: ScanResult;
  className?: string;
}

type TrendMetric = 'securityScore' | 'findings' | 'riskLevel';

const METRICS: {
  id: TrendMetric;
  label: string;
  color: string;
  suffix: string;
  isPct: boolean;
}[] = [
  { id: 'securityScore', label: 'Security Score', color: '#8B5CF6', suffix: '%', isPct: true },
  { id: 'findings',      label: 'Findings',       color: '#38BDF8', suffix: '',  isPct: false },
  { id: 'riskLevel',     label: 'Risk Level',     color: '#F87171', suffix: '%', isPct: true },
];

export function ScanTrendsCard({ result, className = '' }: ScanTrendsCardProps) {
  const [metric, setMetric] = useState<TrendMetric>('securityScore');

  const series = useMemo(() => getScanTrendSeries(result), [result]);
  const activeCfg = METRICS.find(m => m.id === metric) ?? METRICS[0]!;
  const latest = series[series.length - 1];
  const latestVal = latest ? latest[metric] : 0;

  return (
    <Card className={`p-6 flex flex-col ${className}`}>
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-2.5">
          <div
            className="w-8 h-8 rounded-xl flex items-center justify-center"
            style={{ background: 'rgba(139,92,246,0.16)', border: '1px solid rgba(139,92,246,0.3)' }}
          >
            <TrendingUp className="w-4 h-4" style={{ color: '#A78BFA' }} />
          </div>
          <div>
            <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
              Scan Trends
            </h2>
            <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              Latest: <span className="font-semibold" style={{ color: activeCfg.color }}>
                {latestVal}{activeCfg.suffix}
              </span> · {series.filter(p => p.source !== 'baseline').length} recorded scan(s)
            </p>
          </div>
        </div>

        {/* Metric Toggle Pills */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {METRICS.map(m => {
            const active = m.id === metric;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setMetric(m.id)}
                className="px-3 py-1 rounded-full text-xs font-semibold transition-all"
                style={active ? {
                  background: 'linear-gradient(135deg, #7C3AED, #6366F1)',
                  color: '#FFFFFF',
                  boxShadow: '0 0 16px rgba(124,58,237,0.45)',
                } : {
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border)',
                  color: 'var(--text-secondary)',
                }}
              >
                {m.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Area Chart */}
      <div className="flex-1 min-h-[210px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={series} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
            <defs>
              <linearGradient id={`trendFill-${metric}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={activeCfg.color} stopOpacity={0.35} />
                <stop offset="100%" stopColor={activeCfg.color} stopOpacity={0.0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 11, fill: '#64748B' }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              domain={activeCfg.isPct ? [0, 100] : [0, 'auto']}
              ticks={activeCfg.isPct ? [0, 25, 50, 75, 100] : undefined}
              tickFormatter={(v) => (activeCfg.isPct ? `${v}%` : `${v}`)}
              allowDecimals={false}
              tick={{ fontSize: 11, fill: '#64748B' }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              cursor={{ stroke: 'rgba(167,139,250,0.3)', strokeDasharray: '4 4' }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const pt = payload[0]!.payload as ScanTrendPoint;
                const val = pt[metric];
                return (
                  <div
                    className="px-3 py-2 rounded-xl text-center"
                    style={{
                      background: '#1E2035',
                      border: `1px solid ${activeCfg.color}55`,
                      boxShadow: '0 8px 28px rgba(0,0,0,0.5)',
                    }}
                  >
                    <p className="text-sm font-bold" style={{ color: '#F8FAFC' }}>
                      {val}{activeCfg.suffix}
                    </p>
                    <p className="text-[11px]" style={{ color: '#94A3B8' }}>
                      {pt.label}{pt.source === 'baseline' ? ' (baseline)' : ' (scan)'}
                    </p>
                  </div>
                );
              }}
            />
            <Area
              type="monotone"
              dataKey={metric}
              stroke={activeCfg.color}
              strokeWidth={3}
              fill={`url(#trendFill-${metric})`}
              dot={{
                r: 4,
                fill: '#FFFFFF',
                stroke: activeCfg.color,
                strokeWidth: 2,
              }}
              activeDot={{
                r: 6,
                fill: '#FFFFFF',
                stroke: activeCfg.color,
                strokeWidth: 3,
              }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
