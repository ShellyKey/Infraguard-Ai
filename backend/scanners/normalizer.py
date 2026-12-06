import hashlib


def normalize_checkov_results(raw_results):
    """Convert a Checkov report or a list of framework reports into findings."""
    reports = [raw_results] if isinstance(raw_results, dict) else raw_results
    return [
        normalize_finding(result, report.get("check_type"))
        for report in reports
        for result in report.get("results", {}).get("failed_checks", [])
    ]


def normalize_finding(result, framework):
    check_id = result.get("check_id", "UNKNOWN")
    resource = result.get("resource", "Unknown resource")
    file_path = (result.get("file_path") or "Unknown file").replace("\\", "/")
    line_range = result.get("file_line_range") or []
    unique_key = f"{check_id}|{resource}|{file_path}"

    return {
        "finding_id": hashlib.sha256(unique_key.encode("utf-8")).hexdigest()[:16],
        "check_id": check_id,
        "title": result.get("check_name", "Security issue detected"),
        "resource": resource,
        "severity": result.get("severity") or "UNKNOWN",
        "status": "FAILED",
        "file": file_path,
        "line": line_range[0] if line_range else None,
        "framework": framework,
        "guideline": result.get("guideline") or "",
    }
