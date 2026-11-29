import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import type { SeveritySummary } from '../types';

const COLORS: Record<string, string> = {
  critical: '#F87171',
  high:     '#FB923C',
  medium:   '#FBBF24',
  low:      '#60A5FA',
};

interface SeverityDonutProps {
  summary: SeveritySummary;
  size?: number;
}

export function SeverityDonut({ summary, size = 220 }: SeverityDonutProps) {
  const data = [
    { name: 'Critical', value: summary.critical, color: COLORS['critical'] },
    { name: 'High',     value: summary.high,     color: COLORS['high'] },
    { name: 'Medium',   value: summary.medium,   color: COLORS['medium'] },
    { name: 'Low',      value: summary.low,      color: COLORS['low'] },
  ].filter(d => d.value > 0);

  const total = summary.critical + summary.high + summary.medium + summary.low;

  return (
    <div className="flex flex-col items-center">
      <div style={{ width: size, height: size }} className="relative">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%" cy="50%"
              innerRadius={size * 0.33}
              outerRadius={size * 0.46}
              paddingAngle={3}
              dataKey="value"
              strokeWidth={0}
              animationBegin={0}
              animationDuration={900}
            >
              {data.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={entry.color}
                  style={{ filter: `drop-shadow(0 0 6px ${entry.color}60)` }}
                />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                background: '#1E2035',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: '12px',
                boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
                fontSize: '12px',
                color: '#F1F5F9',
              }}
              itemStyle={{ color: '#F1F5F9' }}
              labelStyle={{ color: '#94A3B8' }}
            />
          </PieChart>
        </ResponsiveContainer>
        {/* Center total */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-bold" style={{ color: 'var(--text-primary)' }}>{total}</span>
          <span className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>Total Issues</span>
        </div>
      </div>
      {/* Legend */}
      <div className="flex flex-wrap gap-3 mt-3 justify-center">
        {data.map(d => (
          <div key={d.name} className="flex items-center gap-1.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
            <span
              className="w-2 h-2 rounded-full"
              style={{ background: d.color, boxShadow: `0 0 6px ${d.color}80` }}
            />
            {d.name} ({d.value})
          </div>
        ))}
      </div>
    </div>
  );
}
