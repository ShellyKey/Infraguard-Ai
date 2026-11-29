
from ai.agents.risk_agent import assess_risk


# Sample finding for independent testing
finding = {
    "scanner": "Checkov",
    "rule_id": "CKV_AWS_53",
    "severity": "HIGH",
    "title": "S3 bucket should block public ACLs",
    "file": "main.tf",
    "line": 8
}

# Simulated output from the Security Analyst
security_analysis = {
    "explanation": (
        "The S3 bucket configuration does not block public ACLs."
    ),
    "risk": (
        "Public ACLs may allow unintended access "
        "to stored objects if permissions permit."
    ),
    "impact": (
        "Sensitive data may be exposed to unauthorized users."
    ),
    "recommendation": (
        "Set block_public_acls to true."
    )
}


print("\n======================================")
print("   INFRAGUARD RISK AGENT TEST")
print("======================================")

print("\nSending finding to Risk Agent...")

result = assess_risk(
    finding,
    security_analysis
)

print("\n[RISK ASSESSMENT]")
print("Risk Score:", result.risk_score, "/ 10")
print("Risk Level:", result.risk_level)
print("Likelihood:", result.likelihood)
print("Impact:", result.impact)
print("Priority:", result.priority)
print("Reasoning:", result.reasoning)
print("Mitigation Urgency:", result.mitigation_urgency)

print("\n======================================")
print("   RISK AGENT TEST COMPLETED")
print("======================================")
