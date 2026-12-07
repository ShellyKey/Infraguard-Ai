<<<<<<< HEAD
import io
import json
import logging
import os
import re
import shutil
import sys
import tempfile
import time
import zipfile
from pathlib import Path, PurePosixPath, PureWindowsPath

import yaml
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
=======

import json
import sys
import tempfile
import traceback
import zipfile
from pathlib import Path, PurePosixPath

from fastapi import FastAPI, File, HTTPException, UploadFile
>>>>>>> 31dc371 (Add Docker configuration for frontend and backend)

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
    description="Security scanning for Terraform, Kubernetes, and Dockerfiles",
    version="1.0.0",
)
logger = logging.getLogger(__name__)

frontend_origins = [
    origin.strip().rstrip("/")
    for origin in os.getenv("FRONTEND_URL", "http://localhost:5173").split(",")
    if origin.strip()
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=frontend_origins,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)

MAX_UPLOAD_SIZE = 20 * 1024 * 1024
MAX_EXTRACTED_SIZE = 100 * 1024 * 1024
MAX_ARCHIVE_FILES = 500
UPLOAD_FORMATS = "Terraform (.tf), Kubernetes (.yaml or .yml), Dockerfiles, and ZIP projects"
DOCKERFILE_NAME = re.compile(r"(?:.+\.)?[Dd]ockerfile(?:\..+)?(?<!\.[Dd]ockerignore)")
CHECKOV_CONFIG_NAMES = {".checkov.yaml", ".checkov.yml"}


@app.get("/")
def home():
    return {
        "message": "InfraGuard AI is running!",
        "status": "healthy",
    }


@app.get("/health")
def health():
    return {"status": "healthy"}


def process_scan(iac_path: Path, scan_files: dict[str, str], source: str):
    """Scan the selected frameworks and optionally analyze Terraform findings with AI."""
    frameworks = sorted(set(scan_files.values()))
    started_at = time.monotonic()
    raw_scan = json.loads(run_checkov(str(iac_path), frameworks))
    findings = normalize_checkov_results(raw_scan)

    for finding in findings:
        finding["scanner"] = "Checkov"
        finding["rule_id"] = finding["check_id"]

    analyzed_findings = analyze_findings(findings)
    duration_ms = round((time.monotonic() - started_at) * 1000)
    filenames = sorted(scan_files)
    run_ai = bool(
        analyzed_findings
        and frameworks == ["terraform"]
        and os.getenv("GROQ_API_KEY", "").strip()
    )
    reports = run_multi_agent_pipeline_for_findings(analyzed_findings)["reports"] if run_ai else []

    response = {
        "status": "success",
        "message": "Scan and AI analysis completed." if run_ai else "Checkov scan completed.",
        "total_findings": len(analyzed_findings),
        "findings": analyzed_findings,
        "multi_agent_reports": reports,
        "ai_status": "completed" if run_ai else "skipped",
        "files_scanned": filenames,
    }
    if not run_ai:
        response["pipeline"] = {
            "source": source,
            "files_scanned": filenames,
            "total_duration_ms": duration_ms,
            "stages": [{
                "id": "scanner",
                "duration_ms": duration_ms,
                "items_processed": len(filenames),
                "total_items": len(filenames),
                "load_pct": 100,
                "detail": f"Checkov returned {len(analyzed_findings)} finding(s).",
            }],
        }
    return response


@app.get("/scan")
def scan_sample():
    """Scan the bundled sample Terraform project."""
    iac_path = PROJECT_ROOT / "sample_iac"
    scan_files = {
        path.relative_to(iac_path).as_posix(): "terraform"
        for path in iac_path.rglob("*.tf")
        if path.is_file()
    }
    try:
        return process_scan(iac_path, scan_files, "sample-backend")
    except Exception as error:
        logger.exception("Sample scan failed")
        raise HTTPException(status_code=500, detail="Checkov could not complete the sample scan.") from error


def file_framework(name: str) -> str | None:
    if DOCKERFILE_NAME.fullmatch(name):
        return "dockerfile"
    if name.lower().endswith((".tf", ".tf.json")):
        return "terraform"
    if name.lower().endswith((".yaml", ".yml")) and name.lower() not in CHECKOV_CONFIG_NAMES:
        return "kubernetes"
    return None


def is_kubernetes_manifest(path: Path) -> bool:
    try:
        with path.open("rb") as stream:
            return any(
                isinstance(document, dict)
                and isinstance(document.get("apiVersion"), str)
                and isinstance(document.get("kind"), str)
                for document in yaml.safe_load_all(stream)
            )
    except (yaml.YAMLError, RecursionError):
        return False


def upload_path(destination: Path, member_path: PurePosixPath) -> Path:
    if member_path.is_absolute() or not member_path.parts or any(
        part == ".." or ":" in part or part.endswith((".", " ")) or PureWindowsPath(part).is_reserved()
        for part in member_path.parts
    ):
        raise HTTPException(status_code=400, detail="Upload contains an unsafe file path.")

    target = (destination / Path(*member_path.parts)).resolve()
    if not target.is_relative_to(destination):
        raise HTTPException(status_code=400, detail="Upload contains an unsafe file path.")
    if target.exists() or any(path.is_file() for path in target.parents if path.is_relative_to(destination)):
        raise HTTPException(status_code=400, detail=f"Duplicate or conflicting upload path: {member_path}")

    target.parent.mkdir(parents=True, exist_ok=True)
    return target


def extract_uploaded_project(uploads: list[UploadFile], destination: Path) -> dict[str, str]:
    """Save direct uploads or safely extract ZIP projects, recording supported files."""
    total_upload_size = 0
    extracted_size = 0
    archive_files = 0
    scan_files = {}
    destination = destination.resolve()

    for upload in uploads:
        filename = PurePosixPath((upload.filename or "").replace("\\", "/")).name
        if not filename:
            raise HTTPException(status_code=400, detail="An uploaded file has an invalid filename.")
        content = upload.file.read(MAX_UPLOAD_SIZE - total_upload_size + 1)
        total_upload_size += len(content)
        if total_upload_size > MAX_UPLOAD_SIZE:
            raise HTTPException(status_code=413, detail="Total upload size exceeds 20 MB.")

        if filename.lower().endswith(".zip"):
            try:
                with zipfile.ZipFile(io.BytesIO(content)) as archive:
                    members = [info for info in archive.infolist() if not info.is_dir()]
                    archive_files += len(members)
                    if archive_files > MAX_ARCHIVE_FILES:
                        raise HTTPException(status_code=413, detail="ZIP uploads contain too many files.")

                    for info in members:
                        member_path = PurePosixPath(info.filename)
                        if "\\" in info.filename:
                            raise HTTPException(status_code=400, detail="ZIP contains an unsafe file path.")
                        if (info.external_attr >> 16) & 0o170000 == 0o120000:
                            raise HTTPException(status_code=400, detail="ZIP symbolic links are not allowed.")
                        if info.flag_bits & 0x1:
                            raise HTTPException(status_code=400, detail="Encrypted ZIP files are not supported.")
                        extracted_size += info.file_size
                        if extracted_size > MAX_EXTRACTED_SIZE:
                            raise HTTPException(status_code=413, detail="Extracted projects exceed 100 MB.")

                        # Keep uploaded scanner configuration out of Checkov's config search path.
                        if member_path.name.lower() in CHECKOV_CONFIG_NAMES:
                            continue
                        target = upload_path(destination, member_path)
                        with archive.open(info) as source, target.open("xb") as output:
                            shutil.copyfileobj(source, output)

                        framework = file_framework(target.name)
                        if framework and (framework != "kubernetes" or is_kubernetes_manifest(target)):
                            scan_files[member_path.as_posix()] = framework
            except (zipfile.BadZipFile, NotImplementedError) as error:
                raise HTTPException(status_code=400, detail=f"{filename} is not a supported ZIP archive.") from error
            continue

        framework = file_framework(filename)
        if framework is None or filename.lower().endswith(".tf.json"):
            raise HTTPException(
                status_code=400,
                detail=f"Unsupported file {filename}. Accepted formats: {UPLOAD_FORMATS}.",
            )
        target = upload_path(destination, PurePosixPath(filename))
        with target.open("xb") as output:
            output.write(content)
        if framework == "kubernetes" and not is_kubernetes_manifest(target):
            raise HTTPException(status_code=400, detail=f"{filename} does not contain a valid Kubernetes manifest.")
        scan_files[filename] = framework

    if not scan_files:
        raise HTTPException(
            status_code=400,
            detail="No Terraform files, Kubernetes manifests, or Dockerfiles were found in the upload.",
        )
    return scan_files


@app.post("/scan")
def scan_uploaded_project(file: list[UploadFile] = File(...)):
    """Scan direct uploads or ZIP projects from repeated multipart file fields."""
    try:
        with tempfile.TemporaryDirectory(prefix="infraguard_scan_") as temporary_directory:
            upload_directory = Path(temporary_directory)
            scan_files = extract_uploaded_project(file, upload_directory)
            return process_scan(upload_directory, scan_files, "uploaded-files")
    except HTTPException:
        raise
    except Exception as error:
<<<<<<< HEAD
        logger.exception("Upload scan failed")
        raise HTTPException(status_code=500, detail="Checkov could not complete the upload scan.") from error
=======
        print("\n========== FULL ERROR TRACEBACK ==========")
        traceback.print_exc()

        raise HTTPException(
            status_code=500,
            detail=f"Scan failed: {error!s}"
        )

    finally:
        await file.close()

>>>>>>> 31dc371 (Add Docker configuration for frontend and backend)
