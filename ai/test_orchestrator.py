
import json

from ai.orchestrator import run_multi_agent_pipeline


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

print("\nStarting InfraGuard AI Multi-Agent Pipeline...")

report = run_multi_agent_pipeline(finding)

print("\n========== FINAL MULTI-AGENT REPORT ==========")
print(json.dumps(report, indent=2))

print("\n========== PIPELINE SUMMARY ==========")
print("Overall Status:", report["overall_status"])
print("Human Review Required:", report["requires_human_review"])

print("\nMULTI-AGENT PIPELINE TEST COMPLETED")
