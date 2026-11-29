
import os
import json
import re
from tracemalloc import start
from unittest import result
import time
from groq import RateLimitError

from groq import Groq
from ai.models.remediation_schema import RemediationAnalysis


def generate_remediation(finding, security_analysis, risk_analysis):
    """Generate a Terraform remediation for a security finding."""

    api_key = os.getenv("GROQ_API_KEY")
    if not api_key:
        raise RuntimeError("GROQ_API_KEY environment variable is not set.")

    # Convert Pydantic models into dictionaries
    if hasattr(security_analysis, "model_dump"):
        security_analysis = security_analysis.model_dump()

    if hasattr(risk_analysis, "model_dump"):
        risk_analysis = risk_analysis.model_dump()

    client = Groq(api_key=api_key)

    prompt = f"""
You are a Cloud Infrastructure Remediation Agent.

Generate a safe, practical Terraform remediation using the evidence below.

SECURITY FINDING:
{json.dumps(finding, indent=2)}

SECURITY ANALYSIS:
{json.dumps(security_analysis, indent=2)}

RISK ASSESSMENT:
{json.dumps(risk_analysis, indent=2)}

Rules:
1. Address the exact Checkov finding.
2. Do not invent resource names, IDs, variables, or infrastructure details.
3. Use the supplied Terraform context when available.
4. If context is insufficient, provide a clearly labelled minimal snippet
   and state what must be adapted.
5. Do not claim the fix has been applied.
6. Preserve existing infrastructure wherever possible.
7. Mention any dependencies or operational risks.
8. Provide practical validation steps.

Return ONLY valid JSON:
{{
  "remediation_summary": "Short explanation of the fix",
  "terraform_code": "Terraform code or clearly labelled snippet",
  "implementation_steps": ["Step 1"],
  "validation_steps": ["Step 1"],
  "cautions": ["Any relevant caution"]
}}
"""

    messages = [
    {
        "role": "system",
        "content": "You are a careful Terraform security remediation specialist. Return valid JSON only."
    },
    {
        "role": "user",
        "content": prompt
    }
    ]

    response = None

    for attempt in range(4):
        try:
            response = client.chat.completions.create(
                model="openai/gpt-oss-120b",
                response_format={"type": "json_object"},
                messages=messages,
                temperature=0.2,
            )
            break

        except RateLimitError:
            if attempt == 3:
                raise

            wait_time = 5 * (2 ** attempt)
            print(
                f"[Remediation Agent] Rate limit reached. "
                f"Retrying in {wait_time}s ({attempt + 1}/4)..."
            )
            time.sleep(wait_time)
            
    content = response.choices[0].message.content.strip()

    try:
       
       result = json.loads(content)
    except json.JSONDecodeError as error:
        raise ValueError(
            f"Remediation Agent returned invalid JSON:\n{content}"
        ) from error

    return RemediationAnalysis(**result)
