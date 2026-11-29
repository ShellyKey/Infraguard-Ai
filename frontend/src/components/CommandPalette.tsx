import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Upload, LayoutDashboard, FileSearch, ShieldAlert, X, CornerDownLeft } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import type { ScanResult } from '../types';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

export function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  const findings = useMemo(() => {
    try {
      const raw = sessionStorage.getItem('infraguard_scan_result');
      if (!raw) return [];
      const parsed = JSON.parse(raw) as ScanResult;
      return parsed.findings ?? [];
    } catch {
      return [];
    }
  }, [open]);

  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  const navActions = [
    { id: 'nav-scan', label: 'Go to Scanner', sub: 'Upload IaC files or run sample scan', icon: Upload, to: '/' },
    { id: 'nav-dash', label: 'Go to Dashboard', sub: 'Deployment readiness & scores', icon: LayoutDashboard, to: '/dashboard' },
    { id: 'nav-find', label: 'Go to Findings', sub: 'Search & remediate security issues', icon: FileSearch, to: '/findings' },
  ].filter(a => !query || a.label.toLowerCase().includes(query.toLowerCase()) || a.sub.toLowerCase().includes(query.toLowerCase()));

  const matchedFindings = useMemo(() => {
    if (!query.trim()) return findings.slice(0, 4);
    const q = query.toLowerCase();
    return findings
      .filter(f => f.title.toLowerCase().includes(q) || f.file.toLowerCase().includes(q) || f.resource.toLowerCase().includes(q))
      .slice(0, 5);
  }, [findings, query]);

  const go = (to: string) => {
    navigate(to);
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 z-50"
            style={{ background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(6px)' }}
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -12 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="fixed left-1/2 top-[15%] -translate-x-1/2 w-[92vw] max-w-lg z-50 rounded-2xl overflow-hidden"
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border-hover)',
              boxShadow: '0 24px 80px rgba(0,0,0,0.75), var(--glow-accent)',
            }}
            role="dialog"
            aria-modal="true"
            aria-label="Command palette"
          >
            {/* Search Input */}
            <div className="flex items-center gap-3 px-4 py-3.5" style={{ borderBottom: '1px solid var(--border)' }}>
              <Search className="w-4 h-4 shrink-0" style={{ color: '#A78BFA' }} />
              <input
                autoFocus
                type="text"
                value={query}
                onChange={e => setQuery(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Escape') onClose();
                  if (e.key === 'Enter' && navActions[0]) go(navActions[0].to);
                }}
                placeholder="Search pages, findings, files…"
                className="flex-1 bg-transparent text-sm outline-none"
                style={{ color: 'var(--text-primary)' }}
              />
              <button
                onClick={onClose}
                className="p-1 rounded-lg transition-colors"
                style={{ color: 'var(--text-muted)' }}
                aria-label="Close search"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Results */}
            <div className="max-h-80 overflow-y-auto p-2 space-y-3">
              {navActions.length > 0 && (
                <div>
                  <p className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                    Navigation
                  </p>
                  {navActions.map(({ id, label, sub, icon: Icon, to }) => (
                    <button
                      key={id}
                      onClick={() => go(to)}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-colors"
                      onMouseEnter={e => (e.currentTarget.style.background = 'rgba(124,58,237,0.12)')}
                      onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                    >
                      <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style={{ background: 'var(--bg-elevated)' }}>
                        <Icon className="w-4 h-4" style={{ color: '#A78BFA' }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{label}</p>
                        <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>{sub}</p>
                      </div>
                      <CornerDownLeft className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--text-muted)' }} />
                    </button>
                  ))}
                </div>
              )}

              {matchedFindings.length > 0 && (
                <div>
                  <p className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                    Findings
                  </p>
                  {matchedFindings.map(f => (
                    <button
                      key={f.id}
                      onClick={() => go('/findings')}
                      className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-left transition-colors"
                      onMouseEnter={e => (e.currentTarget.style.background = 'rgba(124,58,237,0.12)')}
                      onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                    >
                      <ShieldAlert className="w-4 h-4 shrink-0" style={{ color: f.severity === 'critical' ? '#F87171' : f.severity === 'high' ? '#FB923C' : '#FBBF24' }} />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium truncate" style={{ color: 'var(--text-primary)' }}>{f.title}</p>
                        <p className="text-[11px] font-mono truncate" style={{ color: 'var(--text-muted)' }}>{f.file}</p>
                      </div>
                      <span className="text-[10px] uppercase font-semibold px-2 py-0.5 rounded-full" style={{ background: 'var(--bg-elevated)', color: 'var(--text-secondary)' }}>
                        {f.severity}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {navActions.length === 0 && matchedFindings.length === 0 && (
                <p className="py-8 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
                  No results found for "{query}"
                </p>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
