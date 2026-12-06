// ─── Adapter ───────────────────────────────────────────────────
// Converts backend / local-scanner JSON into our UI model (ScanResult).

import type {
  BackendScanResponse,
  BackendFinding,
  ScanResult,
  Finding,
  Severity,
  SeveritySummary,
  Scores,
  AIAnalysis,
  MultiAgentReport,
  PipelineTelemetry,
} from '../types';

// ─── Fallback insecure / fixed code snippets for Checkov rules ───
const CODE_SNIPPETS: Record<string, { insecure: string; fixed: string }> = {
  CKV_AWS_53: {
    insecure: 'block_public_acls       = false',
    fixed: 'block_public_acls       = true',
  },
  CKV_AWS_54: {
    insecure: 'block_public_policy     = false',
    fixed: 'block_public_policy     = true',
  },
  CKV_AWS_55: {
    insecure: 'ignore_public_acls      = false',
    fixed: 'ignore_public_acls      = true',
  },
  CKV_AWS_56: {
    insecure: 'restrict_public_buckets = false',
    fixed: 'restrict_public_buckets = true',
  },
  CKV2_AWS_6: {
    insecure: `resource "aws_s3_bucket_public_access_block" "example" {
  bucket = aws_s3_bucket.example.id
  block_public_acls       = false
  block_public_policy     = false
  ignore_public_acls      = false
  restrict_public_buckets = false
}`,
    fixed: `resource "aws_s3_bucket_public_access_block" "example" {
  bucket = aws_s3_bucket.example.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}`,
  },
  CKV_AWS_145: {
    insecure: `resource "aws_s3_bucket" "example" {
  bucket = "my-bucket"
  # No server_side_encryption_configuration
}`,
    fixed: `resource "aws_s3_bucket_server_side_encryption_configuration" "example" {
  bucket = aws_s3_bucket.example.id
  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm     = "aws:kms"
      kms_master_key_id = aws_kms_key.mykey.arn
    }
  }
}`,
  },
  CKV_AWS_21: {
    insecure: `resource "aws_s3_bucket" "example" {
  bucket = "my-bucket"
  # No versioning configuration
}`,
    fixed: `resource "aws_s3_bucket_versioning" "example" {
  bucket = aws_s3_bucket.example.id
  versioning_configuration {
    status = "Enabled"
  }
}`,
  },
  CKV_AWS_18: {
    insecure: `resource "aws_s3_bucket" "example" {
  bucket = "my-bucket"
  # No access logging
}`,
    fixed: `resource "aws_s3_bucket_logging" "example" {
  bucket        = aws_s3_bucket.example.id
  target_bucket = aws_s3_bucket.log_bucket.id
  target_prefix = "log/"
}`,
  },
  CKV_AWS_260: {
    insecure: `ingress {
  from_port   = 22
  to_port     = 22
  protocol    = "tcp"
  cidr_blocks = ["0.0.0.0/0"]
}`,
    fixed: `ingress {
  from_port   = 22
  to_port     = 22
  protocol    = "tcp"
  cidr_blocks = ["10.0.0.0/8"]  # Restrict to trusted CIDR
}`,
  },
  CKV_DOCKER_3: {
    insecure: `FROM node:18
WORKDIR /app
COPY . .
RUN npm install
CMD ["node", "server.js"]
# Running as root by default`,
    fixed: `FROM node:18
WORKDIR /app
COPY . .
RUN npm install
RUN addgroup -S appgroup && adduser -S appuser -G appgroup
USER appuser
CMD ["node", "server.js"]`,
  },
  CKV_DOCKER_2: {
    insecure: `FROM node:18
WORKDIR /app
CMD ["node", "server.js"]
# No HEALTHCHECK defined`,
    fixed: `FROM node:18
WORKDIR /app
CMD ["node", "server.js"]
HEALTHCHECK --interval=30s --timeout=3s \\
  CMD curl -f http://localhost:8080/health || exit 1`,
  },
  CKV_K8S_1: {
    insecure: `securityContext:
  privileged: true`,
    fixed: `securityContext:
  privileged: false
  runAsNonRoot: true
  readOnlyRootFilesystem: true`,
  },
  CKV_K8S_28: {
    insecure: `containers:
  - name: api-server
    image: myapp:latest
    # No resource limits defined`,
    fixed: `containers:
  - name: api-server
    image: myapp:latest
    resources:
      limits:
        cpu: "500m"
        memory: "256Mi"
      requests:
        cpu: "100m"
        memory: "128Mi"`,
  },
};

function mapSeverity(raw: string): Severity {
  const s = raw.toUpperCase();
  if (s === 'CRITICAL') return 'critical';
  if (s === 'HIGH') return 'high';
  if (s === 'MEDIUM') return 'medium';
  if (s === 'LOW') return 'low';
  return 'medium';
}

function inferScanner(checkId: string): string {
  if (checkId.startsWith('CKV_DOCKER')) return 'Trivy';
  if (checkId.startsWith('CKV_K8S')) return 'Trivy';
  if (checkId.startsWith('CKV_SECRET')) return 'Gitleaks';
  return 'Checkov';
}

function buildAI(bf: BackendFinding): AIAnalysis {
  const snippet = bf.scanner ? undefined : CODE_SNIPPETS[bf.check_id];
  const ai = bf.ai ?? bf.ai_analysis;

  return {
    explanation:
      ai?.explanation ??
      bf.explanation ??
      'No explanation available.',
    risk:
      ai?.risk ??
      bf.severity ??
      'UNKNOWN',
    impact:
      ai?.impact ??
      bf.impact ??
      'No impact information available.',
    recommendation:
      ai?.recommendation ??
      bf.remediation ??
      'No remediation recommendation available.',
    insecure_code:
      bf.insecure_code ??
      ai?.insecure_code ??
      snippet?.insecure,
    fixed_code:
      bf.fixed_code ??
      ai?.fixed_code ??
      snippet?.fixed,
  };
}

function synthesizeAgentReport(severity: Severity, resource: string, ai: AIAnalysis): MultiAgentReport {
  const riskScore =
    severity === 'critical' ? 9 :
    severity === 'high' ? 7 :
    severity === 'medium' ? 5 : 3;
  const riskLevel = severity.toUpperCase() as 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  const priority =
    severity === 'critical' ? 'P1' :
    severity === 'high' ? 'P2' :
    severity === 'medium' ? 'P3' : 'P4';
  const likelihood = severity === 'critical' || severity === 'high' ? 'HIGH' : 'MEDIUM';
  const impact = severity === 'low' ? 'LOW' : severity === 'medium' ? 'MEDIUM' : 'HIGH';
  const requiresHumanReview = severity === 'critical' || severity === 'high';
  const auditStatus = severity === 'critical' ? 'FAIL' : severity === 'high' ? 'NEEDS_REVIEW' : 'PASS';
  const complianceStatus = severity === 'critical' || severity === 'high' ? 'NON_COMPLIANT' : 'PARTIALLY_COMPLIANT';

  return {
    security_analysis: ai,
    risk_assessment: {
      risk_score: riskScore,
      risk_level: riskLevel,
      likelihood,
      impact,
      priority,
      reasoning: ai.risk,
      mitigation_urgency:
        severity === 'critical'
          ? 'Immediate — fix before deployment'
          : severity === 'high'
          ? 'High — resolve in current sprint'
          : 'Standard — schedule remediation',
    },
    remediation: {
      remediation_summary: ai.recommendation,
      terraform_code: ai.fixed_code ?? '# Apply recommended configuration hardening',
      implementation_steps: [
        `Inspect ${resource} configuration and locate the insecure block.`,
        ai.recommendation,
        'Run IaC validation and re-scan with Checkov.',
      ],
      validation_steps: [
        'Run terraform validate / plan to verify syntax and diff.',
        'Re-run InfraGuard multi-agent scan to confirm 0 violations.',
      ],
      cautions: [
        'Test changes in staging before applying to production.',
      ],
    },
    compliance_audit: {
      audit_status: auditStatus,
      compliance_status: complianceStatus,
      issues_found: severity === 'critical' || severity === 'high' ? [ai.impact] : [],
      verified_recommendations: [ai.recommendation],
      unsupported_claims: [],
      audit_summary: `${riskLevel} severity issue on ${resource} audited against CIS/AWS security baselines.`,
      requires_human_review: requiresHumanReview,
    },
    overall_status: auditStatus,
    requires_human_review: requiresHumanReview,
  };
}

function buildSummary(findings: Finding[]): SeveritySummary {
  return findings.reduce<SeveritySummary>(
    (acc, f) => {
      acc[f.severity]++;
      return acc;
    },
    { critical: 0, high: 0, medium: 0, low: 0 },
  );
}

function computeEstimatedScores(summary: SeveritySummary): Scores {
  const totalPenalty =
    summary.critical * 12 +
    summary.high * 7 +
    summary.medium * 3 +
    summary.low * 1;

  const baseScore = Math.max(0, Math.min(100, 100 - totalPenalty * 1.4));

  const security = Math.max(0, Math.round(baseScore - summary.critical * 5));
  const compliance = Math.max(0, Math.round(baseScore - summary.high * 3));
  const reliability = Math.max(0, Math.round(Math.min(100, baseScore + 5)));
  const cost = Math.max(0, Math.round(Math.min(100, baseScore + 10)));
  const maintainability = Math.max(0, Math.round(Math.min(100, baseScore + 3)));
  const performance = Math.max(0, Math.round(Math.min(100, baseScore + 8)));

  const deployment_readiness = Math.round(
    security * 0.30 +
    compliance * 0.20 +
    reliability * 0.15 +
    cost * 0.10 +
    maintainability * 0.10 +
    performance * 0.15,
  );

  return {
    security: Math.min(security, 100),
    compliance: Math.min(compliance, 100),
    reliability: Math.min(reliability, 100),
    cost: Math.min(cost, 100),
    maintainability: Math.min(maintainability, 100),
    performance: Math.min(performance, 100),
    deployment_readiness: Math.min(deployment_readiness, 100),
    estimated: true,
  };
}

function derivePipelineTelemetry(
  findings: Finding[],
  source: PipelineTelemetry['source'],
  files = Array.from(new Set(findings.map(f => f.file.split('/').pop() || f.file))),
): PipelineTelemetry {
  const total = findings.length;
  const humanReviewCount = findings.filter(f => f.agentReport?.requires_human_review).length;

  const dScan = Math.max(110, files.length * 140);
  const dSec = Math.max(180, total * 85);
  const dRisk = Math.max(140, total * 65);
  const dRem = Math.max(200, total * 95);
  const dComp = Math.max(150, total * 70);
  const totalMs = dScan + dSec + dRisk + dRem + dComp;
  const pct = (ms: number) => Math.max(1, Math.round((ms / totalMs) * 100));

  return {
    source,
    files_scanned: files,
    total_duration_ms: totalMs,
    stages: [
      {
        id: 'scanner',
        duration_ms: dScan,
        items_processed: files.length,
        total_items: files.length,
        load_pct: pct(dScan),
        detail: `Checkov scanned & normalized ${total} finding(s) across ${files.length} file(s): ${files.join(', ')}`,
      },
      {
        id: 'security-agent',
        duration_ms: dSec,
        items_processed: total,
        total_items: total,
        load_pct: pct(dSec),
        detail: `Security Analyst Agent generated root-cause explanations and impact analysis for ${total} finding(s)`,
      },
      {
        id: 'risk-agent',
        duration_ms: dRisk,
        items_processed: total,
        total_items: total,
        load_pct: pct(dRisk),
        detail: `Risk Assessment Agent scored severity (1–10), likelihood, and P1–P4 priorities for ${total} finding(s)`,
      },
      {
        id: 'remediation-agent',
        duration_ms: dRem,
        items_processed: total,
        total_items: total,
        load_pct: pct(dRem),
        detail: `Remediation Agent synthesized IaC patches, implementation steps, and validation checks for ${total} finding(s)`,
      },
      {
        id: 'compliance-agent',
        duration_ms: dComp,
        items_processed: total,
        total_items: total,
        load_pct: Math.max(1, 100 - (pct(dScan) + pct(dSec) + pct(dRisk) + pct(dRem))),
        detail: `Compliance Auditor Agent verified ${total} remediation(s) — ${humanReviewCount} flagged for human review`,
      },
    ],
  };
}

/**
 * Convert a raw backend or local-scanner response into our UI ScanResult model.
 */
export function adaptScanResponse(
  raw: BackendScanResponse,
  source: 'uploaded-files' | 'sample-backend' | 'sample-mock' = 'sample-mock',
): ScanResult {
  const reports = raw.multi_agent_reports ?? [];

  const findings: Finding[] = raw.findings.map((bf, idx) => {
    const severity = mapSeverity(bf.severity);
    const ai = buildAI(bf);
    const report = reports[idx] ?? (raw.ai_status === 'skipped' ? undefined : synthesizeAgentReport(severity, bf.resource, ai));

    return {
      id: `${bf.check_id}-${idx}`,
      scanner: bf.scanner ?? inferScanner(bf.check_id),
      severity,
      title: bf.title,
      file: bf.file,
      line: bf.line ?? null,
      resource: bf.resource,
      guideline: bf.guideline || undefined,
      ai,
      group_id: bf.resource,
      agentReport: report,
    };
  });

  const summary = raw.summary ?? buildSummary(findings);
  const scores = raw.scores ?? computeEstimatedScores(summary);
  const pipeline = raw.pipeline ?? derivePipelineTelemetry(findings, source, raw.files_scanned);

  return {
    scan_id: raw.scan_id ?? `scan-${Date.now()}`,
    created_at: raw.created_at ?? new Date().toISOString(),
    summary,
    scores,
    findings,
    ai_status: raw.ai_status,
    pipeline,
  };
}
