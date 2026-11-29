import { useState, useMemo, useCallback } from 'react';
import { Search, ChevronDown, ChevronUp, ChevronLeft, ChevronRight } from 'lucide-react';
import { Badge } from './Badge';
import type { Finding, Severity } from '../types';

const PAGE_SIZE = 10;

interface FindingsTableProps {
  findings: Finding[];
  onRowClick: (finding: Finding) => void;
}

type SortField = 'severity' | 'scanner' | 'title' | 'file';
type SortDir = 'asc' | 'desc';

const SEVERITY_ORDER: Record<Severity, number> = { critical: 0, high: 1, medium: 2, low: 3 };

const inputStyle = {
  background: 'var(--bg-input)',
  border: '1px solid var(--border)',
  color: 'var(--text-primary)',
  borderRadius: 10,
  fontSize: 13,
  outline: 'none',
  transition: 'border-color 0.15s',
} as const;

export function FindingsTable({ findings, onRowClick }: FindingsTableProps) {
  const [search, setSearch]           = useState('');
  const [severityFilter, setSeverityFilter] = useState<Severity | 'all'>('all');
  const [scannerFilter, setScannerFilter]   = useState<string>('all');
  const [sortField, setSortField]     = useState<SortField>('severity');
  const [sortDir, setSortDir]         = useState<SortDir>('asc');
  const [page, setPage]               = useState(0);

  const scanners = useMemo(() => ['all', ...new Set(findings.map(f => f.scanner))], [findings]);

  const toggleSort = useCallback((field: SortField) => {
    if (sortField === field) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortField(field); setSortDir('asc'); }
    setPage(0);
  }, [sortField]);

  const filtered = useMemo(() => {
    let data = [...findings];
    if (search) {
      const q = search.toLowerCase();
      data = data.filter(f =>
        f.title.toLowerCase().includes(q) ||
        f.file.toLowerCase().includes(q) ||
        f.resource.toLowerCase().includes(q) ||
        f.scanner.toLowerCase().includes(q)
      );
    }
    if (severityFilter !== 'all') data = data.filter(f => f.severity === severityFilter);
    if (scannerFilter !== 'all')  data = data.filter(f => f.scanner === scannerFilter);
    data.sort((a, b) => {
      let cmp = 0;
      if (sortField === 'severity') cmp = SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity];
      else if (sortField === 'scanner') cmp = a.scanner.localeCompare(b.scanner);
      else if (sortField === 'title')   cmp = a.title.localeCompare(b.title);
      else if (sortField === 'file')    cmp = a.file.localeCompare(b.file);
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return data;
  }, [findings, search, severityFilter, scannerFilter, sortField, sortDir]);

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const paged = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return <ChevronDown className="w-3.5 h-3.5" style={{ color: 'var(--text-muted)' }} />;
    return sortDir === 'asc'
      ? <ChevronUp   className="w-3.5 h-3.5" style={{ color: '#A78BFA' }} />
      : <ChevronDown className="w-3.5 h-3.5" style={{ color: '#A78BFA' }} />;
  };

  return (
    <div className="space-y-4">
      {/* Controls */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: 'var(--text-muted)' }} />
          <input
            type="text"
            placeholder="Search findings…"
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(0); }}
            style={{ ...inputStyle, paddingLeft: 36, paddingRight: 14, paddingTop: 9, paddingBottom: 9, width: '100%' }}
            onFocus={e => (e.currentTarget.style.borderColor = 'rgba(124,58,237,0.5)')}
            onBlur={e => (e.currentTarget.style.borderColor = 'var(--border)')}
          />
        </div>
        <select
          value={severityFilter}
          onChange={e => { setSeverityFilter(e.target.value as Severity | 'all'); setPage(0); }}
          style={{ ...inputStyle, padding: '9px 12px', cursor: 'pointer' }}
          onFocus={e => (e.currentTarget.style.borderColor = 'rgba(124,58,237,0.5)')}
          onBlur={e => (e.currentTarget.style.borderColor = 'var(--border)')}
        >
          <option value="all">All Severities</option>
          <option value="critical">Critical</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
        <select
          value={scannerFilter}
          onChange={e => { setScannerFilter(e.target.value); setPage(0); }}
          style={{ ...inputStyle, padding: '9px 12px', cursor: 'pointer' }}
          onFocus={e => (e.currentTarget.style.borderColor = 'rgba(124,58,237,0.5)')}
          onBlur={e => (e.currentTarget.style.borderColor = 'var(--border)')}
        >
          {scanners.map(s => (
            <option key={s} value={s}>{s === 'all' ? 'All Scanners' : s}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div
        className="overflow-x-auto rounded-2xl"
        style={{ border: '1px solid var(--border)' }}
      >
        <table className="w-full text-sm">
          <thead>
            <tr style={{ background: 'var(--bg-elevated)' }}>
              {([
                ['severity', 'Severity'],
                ['scanner', 'Scanner'],
                ['title', 'Title'],
                ['file', 'File'],
              ] as const).map(([field, label]) => (
                <th
                  key={field}
                  onClick={() => toggleSort(field)}
                  className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider cursor-pointer select-none transition-colors"
                  style={{ color: 'var(--text-muted)', borderBottom: '1px solid var(--border)' }}
                  onMouseEnter={e => (e.currentTarget.style.color = 'var(--text-secondary)')}
                  onMouseLeave={e => (e.currentTarget.style.color = 'var(--text-muted)')}
                >
                  <span className="inline-flex items-center gap-1">
                    {label} <SortIcon field={field} />
                  </span>
                </th>
              ))}
              <th
                className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider"
                style={{ color: 'var(--text-muted)', borderBottom: '1px solid var(--border)' }}
              >
                Resource
              </th>
            </tr>
          </thead>
          <tbody>
            {paged.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-5 py-14 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
                  No findings match your filters.
                </td>
              </tr>
            ) : (
              paged.map(f => (
                <tr
                  key={f.id}
                  onClick={() => onRowClick(f)}
                  className="cursor-pointer transition-all"
                  style={{ borderTop: '1px solid var(--border)' }}
                  onMouseEnter={e => (e.currentTarget.style.background = 'rgba(124,58,237,0.06)')}
                  onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                >
                  <td className="px-5 py-3.5"><Badge severity={f.severity} /></td>
                  <td className="px-5 py-3.5">
                    <span
                      className="text-xs font-semibold px-2 py-0.5 rounded-lg"
                      style={{ background: 'rgba(255,255,255,0.05)', color: 'var(--text-secondary)' }}
                    >
                      {f.scanner}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 font-medium max-w-xs truncate" style={{ color: 'var(--text-primary)' }}>
                    {f.title}
                  </td>
                  <td className="px-5 py-3.5 font-mono text-xs" style={{ color: 'var(--text-muted)' }}>
                    {f.file}{f.line != null && `:${f.line}`}
                  </td>
                  <td className="px-5 py-3.5 text-xs max-w-[200px] truncate" style={{ color: 'var(--text-muted)' }}>
                    {f.resource}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between px-1">
          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
            Showing {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, filtered.length)} of {filtered.length}
          </span>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setPage(p => Math.max(0, p - 1))}
              disabled={page === 0}
              className="p-1.5 rounded-lg disabled:opacity-30 transition-all"
              style={{ color: 'var(--text-secondary)' }}
              onMouseEnter={e => !e.currentTarget.disabled && (e.currentTarget.style.background = 'var(--bg-elevated)')}
              onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            {Array.from({ length: totalPages }, (_, i) => (
              <button
                key={i}
                onClick={() => setPage(i)}
                className="w-8 h-8 rounded-lg text-xs font-medium transition-all"
                style={i === page
                  ? { background: 'linear-gradient(135deg,#7C3AED,#3B82F6)', color: '#fff' }
                  : { color: 'var(--text-secondary)' }
                }
                onMouseEnter={e => { if (i !== page) e.currentTarget.style.background = 'var(--bg-elevated)'; }}
                onMouseLeave={e => { if (i !== page) e.currentTarget.style.background = 'transparent'; }}
              >
                {i + 1}
              </button>
            ))}
            <button
              onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
              disabled={page === totalPages - 1}
              className="p-1.5 rounded-lg disabled:opacity-30 transition-all"
              style={{ color: 'var(--text-secondary)' }}
              onMouseEnter={e => !e.currentTarget.disabled && (e.currentTarget.style.background = 'var(--bg-elevated)')}
              onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
