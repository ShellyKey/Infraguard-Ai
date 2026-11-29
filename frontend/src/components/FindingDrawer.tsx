import { useState } from 'react';
import { X, Copy, Check, AlertTriangle, Lightbulb, ShieldAlert, Wrench, Link } from 'lucide-react';
import { Badge } from './Badge';
import type { Finding } from '../types';

interface FindingDrawerProps {
  finding: Finding | null;
  allFindings: Finding[];
  onClose: () => void;
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button
      onClick={copy}
      className="absolute top-2 right-2 p-1.5 rounded-lg transition-all"
      style={{
        background: 'rgba(255,255,255,0.08)',
        border: '1px solid rgba(255,255,255,0.1)',
        color: 'var(--text-secondary)',
      }}
      title="Copy to clipboard"
    >
      {copied
        ? <Check className="w-3.5 h-3.5" style={{ color: '#4ade80' }} />
        : <Copy className="w-3.5 h-3.5" />}
    </button>
  );
}

function Section({ icon: Icon, iconColor, title, children }: {
  icon: typeof Lightbulb;
  iconColor: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section
      className="p-4 rounded-2xl"
      style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
    >
      <div className="flex items-center gap-2 mb-2">
        <Icon className="w-4 h-4" style={{ color: iconColor }} />
        <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{title}</h3>
      </div>
      <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{children}</p>
    </section>
  );
}

export function FindingDrawer({ finding, allFindings, onClose }: FindingDrawerProps) {
  if (!finding) return null;

  const relatedFindings = allFindings.filter(
    f => f.group_id === finding.group_id && f.id !== finding.id,
  );

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 transition-opacity"
        style={{ background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(6px)' }}
        onClick={onClose}
      />

      {/* Drawer */}
      <div
        className="fixed right-0 top-0 h-full w-full max-w-2xl z-50 overflow-y-auto animate-slide-in"
        style={{
          background: 'var(--bg-card)',
          borderLeft: '1px solid var(--border)',
          boxShadow: '-24px 0 80px rgba(0,0,0,0.6)',
        }}
      >
        {/* Header */}
        <div
          className="sticky top-0 px-6 py-4 flex items-start justify-between z-10"
          style={{
            background: 'rgba(22,24,37,0.9)',
            borderBottom: '1px solid var(--border)',
            backdropFilter: 'blur(12px)',
          }}
        >
          <div className="flex-1 min-w-0 pr-4">
            <div className="flex items-center gap-2 mb-1.5">
              <Badge severity={finding.severity} />
              <span
                className="text-xs font-semibold px-2 py-0.5 rounded-lg"
                style={{ background: 'rgba(255,255,255,0.05)', color: 'var(--text-muted)' }}
              >
                {finding.scanner}
              </span>
            </div>
            <h2 className="text-base font-semibold leading-snug" style={{ color: 'var(--text-primary)' }}>
              {finding.title}
            </h2>
            <p className="text-xs font-mono mt-1.5" style={{ color: 'var(--text-muted)' }}>
              {finding.file}{finding.line != null && `:${finding.line}`}
              <span className="mx-2" style={{ color: 'var(--border-hover)' }}>·</span>
              {finding.resource}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl transition-all"
            style={{ color: 'var(--text-muted)', border: '1px solid var(--border)' }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--border-hover)'; e.currentTarget.style.color = 'var(--text-primary)'; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--text-muted)'; }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-4">
          <Section icon={Lightbulb} iconColor="#fbbf24" title="Explanation">
            {finding.ai.explanation}
          </Section>
          <Section icon={ShieldAlert} iconColor="#f87171" title="Risk">
            {finding.ai.risk}
          </Section>
          <Section icon={AlertTriangle} iconColor="#fb923c" title="Impact">
            {finding.ai.impact}
          </Section>
          <Section icon={Wrench} iconColor="#a78bfa" title="Recommended Fix">
            {finding.ai.recommendation}
          </Section>

          {/* Code Comparison */}
          {(finding.ai.insecure_code ?? finding.ai.fixed_code) && (
            <div>
              <h3 className="text-sm font-semibold mb-3" style={{ color: 'var(--text-primary)' }}>
                Code Comparison
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {finding.ai.insecure_code && (
                  <div>
                    <div className="flex items-center gap-1.5 mb-1.5">
                      <span className="w-2 h-2 rounded-full bg-red-400" />
                      <span className="text-xs font-semibold" style={{ color: '#f87171' }}>Insecure</span>
                    </div>
                    <div
                      className="relative rounded-xl p-3.5 overflow-x-auto"
                      style={{ background: 'rgba(248,113,113,0.07)', border: '1px solid rgba(248,113,113,0.2)' }}
                    >
                      <pre className="text-xs font-mono whitespace-pre leading-relaxed" style={{ color: '#fca5a5' }}>
                        {finding.ai.insecure_code}
                      </pre>
                      <CopyButton text={finding.ai.insecure_code} />
                    </div>
                  </div>
                )}
                {finding.ai.fixed_code && (
                  <div>
                    <div className="flex items-center gap-1.5 mb-1.5">
                      <span className="w-2 h-2 rounded-full bg-green-400" />
                      <span className="text-xs font-semibold" style={{ color: '#4ade80' }}>Recommended</span>
                    </div>
                    <div
                      className="relative rounded-xl p-3.5 overflow-x-auto"
                      style={{ background: 'rgba(74,222,128,0.07)', border: '1px solid rgba(74,222,128,0.2)' }}
                    >
                      <pre className="text-xs font-mono whitespace-pre leading-relaxed" style={{ color: '#86efac' }}>
                        {finding.ai.fixed_code}
                      </pre>
                      <CopyButton text={finding.ai.fixed_code} />
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Related Findings */}
          {relatedFindings.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <Link className="w-4 h-4" style={{ color: '#a78bfa' }} />
                <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Related Findings ({relatedFindings.length})
                </h3>
              </div>
              <div className="space-y-2">
                {relatedFindings.map(rf => (
                  <div
                    key={rf.id}
                    className="flex items-center gap-3 p-3 rounded-xl transition-all cursor-default"
                    style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
                    onMouseEnter={e => (e.currentTarget.style.borderColor = 'var(--border-hover)')}
                    onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--border)')}
                  >
                    <Badge severity={rf.severity} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate" style={{ color: 'var(--text-primary)' }}>{rf.title}</p>
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{rf.scanner}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Guideline link */}
          {finding.guideline && (
            <a
              href={finding.guideline}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm transition-colors"
              style={{ color: '#a78bfa' }}
              onMouseEnter={e => (e.currentTarget.style.color = '#c4b5fd')}
              onMouseLeave={e => (e.currentTarget.style.color = '#a78bfa')}
            >
              <Link className="w-3.5 h-3.5" />
              View Checkov guideline
            </a>
          )}
        </div>
      </div>
    </>
  );
}
