from ai.agents.security_agent import analyze_finding
from ai.agents.risk_agent import assess_risk
from ai.agents.remediation_agent import generate_remediation
from ai.agents.compliance_agent import run_compliance_audit


finding = {
    "scanner": "Checkov",
    "rule_id": "CKV_AWS_53",
    "severity": "HIGH",
    "title": "S3 bucket should block public ACLs",
    "file": "main.tf",
    "line": 8,
    "resource": "aws_s3_bucket.infraguard_demo",
    "insecure_code": "block_public_acls = false"
}


print("\n1. Running Security Analyst...")
security = analyze_finding(finding)

print("\n2. Running Risk Agent...")
risk = assess_risk(finding, security)

print("\n3. Running Remediation Agent...")
remediation = generate_remediation(
    finding,
    security,
    risk
)

print("\n4. Running Compliance Auditor...")

audit = run_compliance_audit(
    finding,
    security,
    risk,
    remediation
)

print("\n========== COMPLIANCE AUDIT RESULT ==========")
print(audit.model_dump_json(indent=2))

print("\nCOMPLIANCE AUDITOR TEST COMPLETED")