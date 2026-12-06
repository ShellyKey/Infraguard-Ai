// ─── UI Model Types ────────────────────────────────────────────

export type Severity = 'critical' | 'high' | 'medium' | 'low';

export interface SeveritySummary {
  critical: number;
  high: number;
  medium: number;
  low: number;
}

export interface Scores {
  security: number;
  compliance: number;
  reliability: number;
  cost: number;
  maintainability: number;
  performance: number;
  deployment_readiness: number;
  estimated: boolean;
}

export interface AIAnalysis {
  explanation: string;
  risk: string;
  impact: string;
  recommendation: string;
  insecure_code?: string;
  fixed_code?: string;
}

export interface RiskAssessment {
  risk_score: number;
  risk_level: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  likelihood: 'LOW' | 'MEDIUM' | 'HIGH';
  impact: 'LOW' | 'MEDIUM' | 'HIGH';
  priority: 'P1' | 'P2' | 'P3' | 'P4';
  reasoning: string;
  mitigation_urgency: string;
}

export interface RemediationPlan {
  remediation_summary: string;
  terraform_code: string;
  implementation_steps: string[];
  validation_steps: string[];
  cautions: string[];
}

export interface ComplianceAudit {
  audit_status: 'PASS' | 'NEEDS_REVIEW' | 'FAIL';
  compliance_status: 'COMPLIANT' | 'PARTIALLY_COMPLIANT' | 'NON_COMPLIANT';
  issues_found: string[];
  verified_recommendations: string[];
  unsupported_claims: string[];
  audit_summary: string;
  requires_human_review: boolean;
}

export interface MultiAgentReport {
  finding?: Record<string, unknown>;
  security_analysis?: AIAnalysis;
  risk_assessment: RiskAssessment;
  remediation: RemediationPlan;
  compliance_audit: ComplianceAudit;
  overall_status: 'PASS' | 'NEEDS_REVIEW' | 'FAIL';
  requires_human_review: boolean;
}

export interface Finding {
  id: string;
  scanner: string;
  severity: Severity;
  title: string;
  file: string;
  line: number | null;
  resource: string;
  guideline?: string;
  ai: AIAnalysis;
  group_id: string;
  agentReport?: MultiAgentReport;
}

export type PipelineStageId =
  | 'scanner'
  | 'security-agent'
  | 'risk-agent'
  | 'remediation-agent'
  | 'compliance-agent'
  // Legacy stage IDs kept for backwards compatibility
  | 'normalizer'
  | 'rule-engine'
  | 'llm-agent'
  | 'scoring';

export interface PipelineStageTelemetry {
  id: PipelineStageId;
  duration_ms: number;
  items_processed: number;
  total_items: number;
  load_pct: number;
  detail: string;
}

export interface PipelineTelemetry {
  source: 'uploaded-files' | 'sample-backend' | 'sample-mock';
  files_scanned: string[];
  total_duration_ms: number;
  stages: PipelineStageTelemetry[];
}

export interface ScanResult {
  scan_id: string;
  created_at: string;
  summary: SeveritySummary;
  scores: Scores;
  findings: Finding[];
  ai_status?: 'completed' | 'skipped';
  pipeline?: PipelineTelemetry;
}

// ─── Scan Progress ────────────────────────────────────────────

export type ScanPhase =
  | 'idle'
  | 'uploading'
  | 'scanning'
  | 'normalizing'
  | 'analyzing'
  | 'complete'
  | 'error';

export interface ScanProgress {
  phase: ScanPhase;
  message: string;
  percent: number;
}

// ─── Backend Finding ──────────────────────────────────────────

export interface BackendFinding {
  check_id: string;
  scanner?: string;
  title: string;
  resource: string;
  severity: string;
  status: string;
  file: string;
  line?: number | null;
  guideline: string;
  insecure_code?: string;
  fixed_code?: string;

  // Current backend AI response
  ai?: {
    explanation: string;
    risk: string;
    impact: string;
    recommendation: string;
    insecure_code?: string;
    fixed_code?: string;
  };

  // Older backend AI response
  ai_analysis?: {
    explanation: string;
    risk: string;
    impact: string;
    recommendation: string;
    insecure_code?: string;
    fixed_code?: string;
  };

  // Current backend top-level fields
  explanation?: string;
  impact?: string;
  remediation?: string;
}

// ─── Backend Scan Response ───────────────────────────────────

export interface BackendScanResponse {
  status: string;
  message: string;
  total_findings: number;
  findings: BackendFinding[];
  multi_agent_reports?: MultiAgentReport[];
  ai_status?: ScanResult['ai_status'];
  files_scanned?: string[];
  summary?: SeveritySummary;
  scores?: Scores;
  scan_id?: string;
  created_at?: string;
  pipeline?: PipelineTelemetry;
}
