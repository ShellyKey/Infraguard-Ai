import subprocess
import sys


def run_checkov(iac_path: str, frameworks: list[str] | None = None) -> str:
    """Run the installed Checkov module against a local IaC directory."""
    command = [
        sys.executable, "-X", "utf8", "-m", "checkov.main",
        "-d", iac_path, "--skip-download", "--output", "json",
    ]
    if frameworks:
        command.extend(["--framework", *frameworks])

    result = subprocess.run(
        command,
        capture_output=True,
        encoding="utf-8",
        timeout=300,
    )
    if result.returncode not in (0, 1):
        raise RuntimeError(f"Checkov failed:\n{result.stderr}")

    return result.stdout
