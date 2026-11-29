
import sys
import json
import tempfile
import zipfile
import traceback

from pathlib import Path, PurePosixPath

from fastapi import FastAPI, HTTPException, UploadFile, File

# Project root
PROJECT_ROOT = Path(__file__).resolve().parent.parent
BACKEND_DIR = PROJECT_ROOT / "backend"

sys.path.insert(0, str(PROJECT_ROOT))
sys.path.insert(0, str(BACKEND_DIR))

from scanners.checkov_scanner import run_checkov
from scanners.normalizer import normalize_checkov_results
from ai.analyzer import analyze_findings
from ai.orchestrator import run_multi_agent_pipeline_for_findings


app = FastAPI(
    title="InfraGuard AI API",
    description="AI-powered Terraform security scanning and remediation",
    version="1.0.0"
)

MAX_UPLOAD_SIZE = 20 * 1024 * 1024
MAX_EXTRACTED_SIZE = 100 * 1024 * 1024
MAX_ARCHIVE_FILES = 500


@app.get("/")
def home():
    return {
        "message": "InfraGuard AI is running!",
        "status": "healthy"
    }


@app.get("/health")
def health():
    return {"status": "healthy"}


def process_scan(iac_path: Path):
    """Run Checkov and the complete AI pipeline."""

    result = run_checkov(str(iac_path))
    raw_findings = json.loads(result)

    findings = normalize_checkov_results(raw_findings)

    # Add fields expected by the AI agents.
    for finding in findings:
        finding["scanner"] = "Checkov"
        finding["rule_id"] = finding.get("check_id", "UNKNOWN")

    # Preserve existing frontend-compatible findings.
    analyzed_findings = analyze_findings(findings)

    # Run all four AI agents.
    multi_agent_result = run_multi_agent_pipeline_for_findings(
        analyzed_findings
    )

    return {
        "status": "success",
        "message": "Scan and multi-agent AI analysis completed successfully!",
        "total_findings": len(analyzed_findings),
        "findings": analyzed_findings,
        "multi_agent_reports": multi_agent_result["reports"]
    }


@app.get("/scan")
def scan_sample():
    """Scan the bundled sample Terraform project."""

    iac_path = (PROJECT_ROOT / "sample_iac").resolve()

    try:
        return process_scan(iac_path)

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=str(error)
        )


def extract_uploaded_project(
    uploads: list[UploadFile],
    destination: Path
):
    """Save Terraform files or safely extract a ZIP project."""

    if not uploads:
        raise HTTPException(
            status_code=400,
            detail="Please upload at least one Terraform file or ZIP."
        )

    total_upload_size = 0
    extracted_size = 0
    uploaded_tf_count = 0
    used_names = set()

    for upload in uploads:
        filename = Path(upload.filename or "").name

        if not filename:
            raise HTTPException(
                status_code=400,
                detail="An uploaded file has an invalid filename."
            )

        content = upload.file.read(MAX_UPLOAD_SIZE + 1)

        total_upload_size += len(content)

        if len(content) > MAX_UPLOAD_SIZE:
            raise HTTPException(
                status_code=413,
                detail=f"{filename} exceeds the 20 MB upload limit."
            )

        if total_upload_size > MAX_UPLOAD_SIZE:
            raise HTTPException(
                status_code=413,
                detail="Total upload size exceeds 20 MB."
            )

        if filename.lower().endswith(".zip"):
            import io

            try:
                archive = zipfile.ZipFile(io.BytesIO(content))
            except zipfile.BadZipFile:
                raise HTTPException(
                    status_code=400,
                    detail=f"{filename} is not a valid ZIP archive."
                )

            with archive:
                members = [
                    info for info in archive.infolist()
                    if not info.is_dir()
                ]

                if len(members) > MAX_ARCHIVE_FILES:
                    raise HTTPException(
                        status_code=413,
                        detail="ZIP contains too many files."
                    )

                for info in members:
                    member_path = PurePosixPath(info.filename)

                    if (
                        member_path.is_absolute()
                        or ".." in member_path.parts
                        or "\\" in info.filename
                    ):
                        raise HTTPException(
                            status_code=400,
                            detail="ZIP contains an unsafe file path."
                        )

                    # Reject symbolic links.
                    if (info.external_attr >> 16) & 0o170000 == 0o120000:
                        raise HTTPException(
                            status_code=400,
                            detail="ZIP symbolic links are not allowed."
                        )

                    if info.file_size > MAX_EXTRACTED_SIZE:
                        raise HTTPException(
                            status_code=413,
                            detail="A ZIP file member is too large."
                        )

                    extracted_size += info.file_size

                    if extracted_size > MAX_EXTRACTED_SIZE:
                        raise HTTPException(
                            status_code=413,
                            detail="Extracted project exceeds 100 MB."
                        )

                    if info.flag_bits & 0x1:
                        raise HTTPException(
                            status_code=400,
                            detail="Encrypted ZIP files are not supported."
                        )

                    target = (destination / Path(*member_path.parts)).resolve()

                    if not target.is_relative_to(destination.resolve()):
                        raise HTTPException(
                            status_code=400,
                            detail="ZIP contains an unsafe file path."
                        )

                    target.parent.mkdir(
                        parents=True,
                        exist_ok=True
                    )

                    with archive.open(info) as source:
                        with target.open("wb") as output:
                            import shutil
                            shutil.copyfileobj(source, output)

                    if target.name.lower().endswith(
                        (".tf", ".tf.json")
                    ):
                        uploaded_tf_count += 1

        elif filename.lower().endswith(".tf"):
            if filename in used_names:
                raise HTTPException(
                    status_code=400,
                    detail=f"Duplicate filename: {filename}"
                )

            used_names.add(filename)

            target = destination / filename
            target.write_bytes(content)
            uploaded_tf_count += 1

        else:
            raise HTTPException(
                status_code=400,
                detail="Only .tf files and .zip Terraform projects are supported."
            )

    if uploaded_tf_count == 0:
        raise HTTPException(
            status_code=400,
            detail="No Terraform files were found in the upload."
        )


@app.post("/scan")
async def scan_uploaded_project(
    file: UploadFile = File(...)
):
    """Scan Terraform files or a ZIP project uploaded by the frontend."""

    try:
        with tempfile.TemporaryDirectory(
            prefix="infraguard_scan_"
        ) as temporary_directory:

            upload_directory = Path(temporary_directory)

            extract_uploaded_project(
                [file],
                upload_directory
            )

            return process_scan(upload_directory)

    except HTTPException:
        raise

    except Exception as error:
        print("\n========== FULL ERROR TRACEBACK ==========")
        traceback.print_exc()

        raise HTTPException(
            status_code=500,
            detail=f"Scan failed: {str(error)}"
        )

    finally:
        await file.close()

