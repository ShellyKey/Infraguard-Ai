
import hashlib


def normalize_checkov_results(raw_results):
    """
    Convert raw Checkov JSON into normalized findings
    with stable IDs for frontend matching.
    """

    normalized_findings = []

    failed_checks = raw_results.get("results", {}).get("failed_checks", [])

    for result in failed_checks:
        check_id = result.get("check_id", "UNKNOWN")
        resource = result.get("resource", "Unknown resource")
        file_path = result.get("file_path", "Unknown file")

        # Generate a deterministic ID for the same finding.
        unique_key = f"{check_id}|{resource}|{file_path}"
        finding_id = hashlib.sha256(
            unique_key.encode("utf-8")
        ).hexdigest()[:16]

        finding = {
            "finding_id": finding_id,
            "check_id": check_id,
            "title": result.get("check_name", "Security issue detected"),
            "resource": resource,
            "severity": result.get("severity") or "UNKNOWN",
            "status": "FAILED",
            "file": file_path,
            "guideline": result.get("guideline", ""),
        }

        normalized_findings.append(finding)

    return normalized_findings
