
from http import client
import os
import json
import time
from groq import RateLimitError

from groq import Groq

from ai.models.risk_schema import RiskAnalysis


def assess_risk(finding, security_analysis):
    """
    Assess the risk of an infrastructure security finding
    using the Risk Assessment Agent.
    """

    api_key = os.getenv("GROQ_API_KEY")

    if not api_key:
        raise RuntimeError(
            "GROQ_API_KEY environment variable is not set."
        )

    # Convert Pydantic model into a JSON-serializable dictionary
    if hasattr(security_analysis, "model_dump"):
        security_analysis = security_analysis.model_dump()

    client = Groq(api_key=api_key)

    prompt = f"""
You are an independent Cloud Security Risk Assessment Agent
working within the InfraGuard AI multi-agent system.

Your responsibility is to assess the risk of an infrastructure
security finding. Do not simply repeat the Security Analyst.

Security Finding:
{json.dumps(finding, indent=2)}

Security Analyst Assessment:
{json.dumps(security_analysis, indent=2)}

Assess the finding using the available evidence.

IMPORTANT RULES:
1. Do not invent facts that are not provided.
2. Do not assume a resource is publicly exposed unless evidence supports it.
3. Consider both likelihood of exploitation and potential impact.
4. Be conservative and explain uncertainty.
5. Risk score must be an integer between 1 and 10.
6. Use the following risk levels:
   - LOW: 1-2
   - MEDIUM: 3-4
   - HIGH: 5-7
   - CRITICAL: 8-10
7. Priorities:
   - P1: Critical risk
   - P2: High risk
   - P3: Medium risk
   - P4: Low risk
8. Explain why you selected the score and priority.
9. Give practical mitigation urgency.

Return ONLY valid JSON using exactly this structure:

{{
    "risk_score": 1,
    "risk_level": "LOW",
    "likelihood": "LOW",
    "impact": "LOW",
    "priority": "P4",
    "reasoning": "Explain the risk assessment.",
    "mitigation_urgency": "Explain how urgently this should be addressed."
}}

Do not include markdown.
Do not include ```json.
"""

    messages = [
    {
        "role": "system",
        "content": (
            "You are an independent cloud security "
            "risk assessment specialist. Return valid JSON."
        )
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
                messages=messages,
                temperature=0.2,
                response_format={"type": "json_object"},
            )
            break

        except RateLimitError:
            if attempt == 3:
                raise

            wait_time = 5 * (2 ** attempt)
            print(
                f"[Risk Agent] Rate limit reached. "
                f"Retrying in {wait_time}s ({attempt + 1}/4)..."
            )
            time.sleep(wait_time)

    content = response.choices[0].message.content

    try:
        result = json.loads(content)
    except json.JSONDecodeError:
        raise ValueError(
            f"Risk Agent returned invalid JSON:\n{content}"
        )

    return RiskAnalysis(**result)
