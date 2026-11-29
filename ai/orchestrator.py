
import json
import time

from ai.agents.security_agent import analyze_finding
from ai.agents.risk_agent import assess_risk
from ai.agents.remediation_agent import generate_remediation
from ai.agents.compliance_agent import run_compliance_audit


def print_agent_output(agent_name, output):
    print(f"\n{'=' * 20} {agent_name} OUTPUT {'=' * 20}")

    if hasattr(output, "model_dump"):
        output = output.model_dump()

    print(json.dumps(output, indent=4, default=str))


def run_multi_agent_pipeline(finding):
    """
    Coordinate all four AI agents for one security finding.
    """

    print("\n\n" + "#" * 70)
    print("STARTING MULTI-AGENT SECURITY ANALYSIS")
    print("#" * 70)

    print("\n[INPUT] Security Finding:")
    print(json.dumps(finding, indent=4, default=str))

    # Agent 1: Security Analyst
    print("\n[1/4] Running Security Analyst Agent...")
    security = analyze_finding(finding)
    print_agent_output("SECURITY ANALYST", security)

    # Agent 2: Risk Assessment
    print("\n[2/4] Running Risk Assessment Agent...")
    risk = assess_risk(finding, security)
    print_agent_output("RISK ASSESSMENT", risk)

    # Agent 3: Remediation
    print("\n[3/4] Running Remediation Agent...")
    remediation = generate_remediation(
        finding,
        security,
        risk
    )
    print_agent_output("REMEDIATION", remediation)

    # Agent 4: Compliance Auditor
    print("\n[4/4] Running Compliance Auditor Agent...")
    audit = run_compliance_audit(
        finding,
        security,
        risk,
        remediation
    )
    print_agent_output("COMPLIANCE AUDITOR", audit)

    # Assemble final report
    final_report = {
        "finding": finding,
        "security_analysis": security.model_dump(),
        "risk_assessment": risk.model_dump(),
        "remediation": remediation.model_dump(),
        "compliance_audit": audit.model_dump(),
        "overall_status": audit.audit_status,
        "requires_human_review": audit.requires_human_review
    }

    print("\n" + "=" * 25 + " FINAL REPORT " + "=" * 25)
    print(json.dumps(final_report, indent=4, default=str))
    print("\nMULTI-AGENT PIPELINE COMPLETED")

    return final_report


def run_multi_agent_pipeline_for_findings(findings):
    """
    Run the complete pipeline for multiple findings
    with cooldown to prevent Groq rate limits.
    """

    reports = []
    total = len(findings)

    for index, finding in enumerate(findings, start=1):
        print(f"\n\nPROCESSING FINDING {index}/{total}")

        report = run_multi_agent_pipeline(finding)
        reports.append(report)

        # Cooldown between findings
        if index < total:
            print("\n[COOLDOWN] Waiting 60 seconds before next finding...")
            time.sleep(60)

    final_result = {
        "total_findings": len(reports),
        "reports": reports
    }

    print("\n" + "#" * 70)
    print("ALL FINDINGS PROCESSED")
    print("#" * 70)

    return final_result
