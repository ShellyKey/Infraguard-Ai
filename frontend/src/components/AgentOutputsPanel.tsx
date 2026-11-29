import { useState, useMemo } from 'react';
import {
  Terminal, Copy, Check, Sparkles, ShieldAlert, Wrench, ClipboardCheck, Layers,
} from 'lucide-react';
import { Card } from './Card';
import { Badge } from './Badge';
import type { Finding } from '../types';

interface AgentOutputsPanelProps {
  findings: Finding[];
  selectedAgentId?: string;
}

type AgentTab = 'all' | 'security-agent' | 'risk-agent' | 'remediation-agent' | 'compliance-agent';

const TABS: { id: AgentTab; label: string; module: string; color: string; icon: typeof Terminal }[] = [
  { id: 'all',               label: 'Orchestrator Stream', module: 'ai/orchestrator.py',               color: '#A78BFA', icon: Terminal },
  { id: 'security-agent',    label: '1. Security Analyst', module: 'ai/agents/security_agent.py',    color: '#A78BFA', icon: Sparkles },
  { id: 'risk-agent',        label: '2. Risk Assessment',  module: 'ai/agents/risk_agent.py',        color: '#FB923C', icon: ShieldAlert },
  { id: 'remediation-agent', label: '3. Remediation',      module: 'ai/agents/remediation_agent.py', color: '#06B6D4', icon: Wrench },
  { id: 'compliance-agent',  label: '4. Compliance Audit', module: 'ai/agents/compliance_agent.py',  color: '#34D399', icon: ClipboardCheck },
];

function buildTerminalText(finding: Finding, tab: AgentTab): string {
  const r = finding.agentReport;
  const secObj = r?.security_analysis ?? finding.ai;
  const riskObj = r?.risk_assessment;
  const remObj = r?.remediation;
  const auditObj = r?.compliance_audit;

  if (tab === 'security-agent') {
    return [
      `[1/4] Running Security Analyst Agent...`,
      `==================== SECURITY ANALYST OUTPUT ====================`,
      JSON.stringify(secObj, null, 4),
    ].join('\n');
  }
  if (tab === 'risk-agent') {
    return [
      `[2/4] Running Risk Assessment Agent...`,
      `==================== RISK ASSESSMENT OUTPUT ====================`,
      JSON.stringify(riskObj ?? { note: 'No risk assessment available' }, null, 4),
    ].join('\n');
  }
  if (tab === 'remediation-agent') {
    return [
      `[3/4] Running Remediation Agent...`,
      `==================== REMEDIATION OUTPUT ====================`,
      JSON.stringify(remObj ?? { note: 'No remediation plan available' }, null, 4),
    ].join('\n');
  }
  if (tab === 'compliance-agent') {
    return [
      `[4/4] Running Compliance Auditor Agent...`,
      `==================== COMPLIANCE AUDITOR OUTPUT ====================`,
      JSON.stringify(auditObj ?? { note: 'No audit report available' }, null, 4),
    ].join('\n');
  }

  return [
    `######################################################################`,
    `STARTING MULTI-AGENT SECURITY ANALYSIS`,
    `######################################################################`,
    ``,
    `[INPUT] Security Finding:`,
    JSON.stringify({
      id: finding.id,
      title: finding.title,
      severity: finding.severity.toUpperCase(),
      scanner: finding.scanner,
      file: finding.file,
      line: finding.line,
      resource: finding.resource,
    }, null, 4),
    ``,
    `[1/4] Running Security Analyst Agent...`,
    `==================== SECURITY ANALYST OUTPUT ====================`,
    JSON.stringify(secObj, null, 4),
    ``,
    `[2/4] Running Risk Assessment Agent...`,
    `==================== RISK ASSESSMENT OUTPUT ====================`,
    JSON.stringify(riskObj ?? {}, null, 4),
    ``,
    `[3/4] Running Remediation Agent...`,
    `==================== REMEDIATION OUTPUT ====================`,
    JSON.stringify(remObj ?? {}, null, 4),
    ``,
    `[4/4] Running Compliance Auditor Agent...`,
    `==================== COMPLIANCE AUDITOR OUTPUT ====================`,
    JSON.stringify(auditObj ?? {}, null, 4),
    ``,
    `========================= FINAL REPORT =========================`,
    JSON.stringify({
      overall_status: r?.overall_status ?? 'NEEDS_REVIEW',
      requires_human_review: r?.requires_human_review ?? false,
    }, null, 4),
    `MULTI-AGENT PIPELINE COMPLETED`,
  ].join('\n');
}

export function AgentOutputsPanel({ findings, selectedAgentId }: AgentOutputsPanelProps) {
  const [selectedFindingId, setSelectedFindingId] = useState<string>(() => findings[0]?.id ?? '');
  const [activeTab, setActiveTab] = useState<AgentTab>('all');
  const [viewMode, setViewMode] = useState<'terminal' | 'structured'>('terminal');
  const [copied, setCopied] = useState(false);

  // Sync if user clicks an agent node in AgentFlow
  const effectiveTab: AgentTab = useMemo(() => {
    if (
      selectedAgentId === 'security-agent' ||
      selectedAgentId === 'risk-agent' ||
      selectedAgentId === 'remediation-agent' ||
      selectedAgentId === 'compliance-agent'
    ) {
      return activeTab === 'all' ? 'all' : activeTab;
    }
    return activeTab;
  }, [activeTab, selectedAgentId]);

  const activeFinding = useMemo(
    () => findings.find(f => f.id === selectedFindingId) ?? findings[0] ?? null,
    [findings, selectedFindingId],
  );

  if (!activeFinding) return null;

  const terminalText = buildTerminalText(activeFinding, effectiveTab);
  const report = activeFinding.agentReport;

  const handleCopy = async () => {
    await navigator.clipboard.writeText(terminalText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Card className="p-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          <div
            className="w-8 h-8 rounded-xl flex items-center justify-center"
            style={{ background: 'rgba(6,182,212,0.14)', border: '1px solid rgba(6,182,212,0.3)' }}
          >
            <Terminal className="w-4 h-4" style={{ color: '#22D3EE' }} />
          </div>
          <div>
            <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
              Individual Agent Outputs (Live Terminal View)
            </h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Inspect exact output from each agent in <code className="font-mono">ai/orchestrator.py</code> per finding
            </p>
          </div>
        </div>

        {/* View Toggle: Terminal vs Structured */}
        <div
          className="inline-flex rounded-xl p-1"
          style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
        >
          <button
            type="button"
            onClick={() => setViewMode('terminal')}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition-all"
            style={viewMode === 'terminal' ? {
              background: 'rgba(124,58,237,0.22)',
              color: '#A78BFA',
            } : { color: 'var(--text-muted)' }}
          >
            <Terminal className="w-3.5 h-3.5" /> Terminal Output
          </button>
          <button
            type="button"
            onClick={() => setViewMode('structured')}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition-all"
            style={viewMode === 'structured' ? {
              background: 'rgba(124,58,237,0.22)',
              color: '#A78BFA',
            } : { color: 'var(--text-muted)' }}
          >
            <Layers className="w-3.5 h-3.5" /> Structured Cards
          </button>
        </div>
      </div>

      {/* Finding Selector */}
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>Finding:</span>
        <select
          value={activeFinding.id}
          onChange={e => setSelectedFindingId(e.target.value)}
          aria-label="Select finding to inspect agent outputs"
          className="flex-1 min-w-[240px] max-w-2xl px-3 py-1.5 rounded-xl text-xs font-medium outline-none"
          style={{
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border)',
            color: 'var(--text-primary)',
          }}
        >
          {findings.map((f, i) => (
            <option key={f.id} value={f.id}>
              #{i + 1} [{f.severity.toUpperCase()}] {f.title} ({f.file.split('/').pop()})
            </option>
          ))}
        </select>
        <Badge severity={activeFinding.severity} />
        {report && (
          <span
            className="text-[11px] font-bold px-2.5 py-1 rounded-lg"
            style={{
              background: report.overall_status === 'PASS'
                ? 'rgba(74,222,128,0.14)'
                : report.overall_status === 'NEEDS_REVIEW'
                ? 'rgba(251,191,36,0.14)'
                : 'rgba(248,113,113,0.14)',
              color: report.overall_status === 'PASS'
                ? '#4ade80'
                : report.overall_status === 'NEEDS_REVIEW'
                ? '#fbbf24'
                : '#f87171',
            }}
          >
            {report.overall_status}
          </span>
        )}
      </div>

      {/* Agent Tabs */}
      <div className="flex flex-wrap gap-2 mb-4">
        {TABS.map(tab => {
          const Icon = tab.icon;
          const active = effectiveTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all"
              style={active ? {
                background: `${tab.color}20`,
                border: `1px solid ${tab.color}60`,
                color: tab.color,
              } : {
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border)',
                color: 'var(--text-secondary)',
              }}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Output Body */}
      {viewMode === 'terminal' ? (
        <div
          className="rounded-2xl overflow-hidden"
          style={{ background: '#070912', border: '1px solid rgba(255,255,255,0.1)' }}
        >
          {/* Terminal Window Chrome */}
          <div
            className="px-4 py-2.5 flex items-center justify-between"
            style={{ background: 'rgba(255,255,255,0.03)', borderBottom: '1px solid rgba(255,255,255,0.08)' }}
          >
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-red-400/80" />
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80" />
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/80" />
              <span className="text-[11px] font-mono ml-2" style={{ color: '#94A3B8' }}>
                python -m ai.orchestrator · {TABS.find(t => t.id === effectiveTab)?.module}
              </span>
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors"
              style={{ background: 'rgba(255,255,255,0.06)', color: '#CBD5E1' }}
            >
              {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
              {copied ? 'Copied' : 'Copy Log'}
            </button>
          </div>
          <pre
            className="p-4 text-xs font-mono leading-relaxed overflow-x-auto max-h-[420px] overflow-y-auto whitespace-pre-wrap"
            style={{ color: '#E2E8F0' }}
          >
            {terminalText}
          </pre>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {/* 1. Security Analyst */}
          {(effectiveTab === 'all' || effectiveTab === 'security-agent') && (
            <div
              className="p-4 rounded-2xl space-y-2"
              style={{ background: 'var(--bg-elevated)', border: '1px solid rgba(167,139,250,0.3)' }}
            >
              <p className="text-xs font-bold" style={{ color: '#A78BFA' }}>1. Security Analyst Agent</p>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                <strong>Explanation:</strong> {activeFinding.ai.explanation}
              </p>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                <strong>Risk:</strong> {activeFinding.ai.risk}
              </p>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                <strong>Impact:</strong> {activeFinding.ai.impact}
              </p>
            </div>
          )}

          {/* 2. Risk Assessment */}
          {(effectiveTab === 'all' || effectiveTab === 'risk-agent') && report?.risk_assessment && (
            <div
              className="p-4 rounded-2xl space-y-2"
              style={{ background: 'var(--bg-elevated)', border: '1px solid rgba(251,146,60,0.3)' }}
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold" style={{ color: '#FB923C' }}>2. Risk Assessment Agent</p>
                <span className="text-xs font-bold px-2 py-0.5 rounded-md" style={{ background: 'rgba(251,146,60,0.15)', color: '#FB923C' }}>
                  {report.risk_assessment.priority} · {report.risk_assessment.risk_score}/10
                </span>
              </div>
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                <strong>Level:</strong> {report.risk_assessment.risk_level} · <strong>Likelihood:</strong> {report.risk_assessment.likelihood} · <strong>Impact:</strong> {report.risk_assessment.impact}
              </p>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                <strong>Reasoning:</strong> {report.risk_assessment.reasoning}
              </p>
              <p className="text-xs font-medium" style={{ color: '#FBBF24' }}>
                Urgency: {report.risk_assessment.mitigation_urgency}
              </p>
            </div>
          )}

          {/* 3. Remediation */}
          {(effectiveTab === 'all' || effectiveTab === 'remediation-agent') && report?.remediation && (
            <div
              className="p-4 rounded-2xl space-y-2"
              style={{ background: 'var(--bg-elevated)', border: '1px solid rgba(6,182,212,0.3)' }}
            >
              <p className="text-xs font-bold" style={{ color: '#06B6D4' }}>3. Remediation Agent</p>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                {report.remediation.remediation_summary}
              </p>
              <ul className="list-disc list-inside text-xs space-y-1" style={{ color: 'var(--text-muted)' }}>
                {report.remediation.implementation_steps.map((s, i) => <li key={i}>{s}</li>)}
              </ul>
            </div>
          )}

          {/* 4. Compliance Auditor */}
          {(effectiveTab === 'all' || effectiveTab === 'compliance-agent') && report?.compliance_audit && (
            <div
              className="p-4 rounded-2xl space-y-2"
              style={{ background: 'var(--bg-elevated)', border: '1px solid rgba(52,211,153,0.3)' }}
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold" style={{ color: '#34D399' }}>4. Compliance Auditor Agent</p>
                <span className="text-xs font-bold px-2 py-0.5 rounded-md" style={{ background: 'rgba(52,211,153,0.15)', color: '#34D399' }}>
                  {report.compliance_audit.audit_status} · {report.compliance_audit.compliance_status}
                </span>
              </div>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                {report.compliance_audit.audit_summary}
              </p>
              <p className="text-xs" style={{ color: report.compliance_audit.requires_human_review ? '#FB923C' : '#34D399' }}>
                Human Review Required: {report.compliance_audit.requires_human_review ? 'Yes' : 'No'}
              </p>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
