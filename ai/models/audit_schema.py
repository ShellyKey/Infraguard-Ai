from typing import Literal

from pydantic import BaseModel, Field


class AuditAnalysis(BaseModel):

    audit_status: Literal[
        "PASS",
        "NEEDS_REVIEW",
        "FAIL"
    ]

    compliance_status: Literal[
        "COMPLIANT",
        "PARTIALLY_COMPLIANT",
        "NON_COMPLIANT"
    ]

    issues_found: list[str] = Field(default_factory=list)

    verified_recommendations: list[str] = Field(default_factory=list)

    unsupported_claims: list[str] = Field(default_factory=list)

    audit_summary: str

    requires_human_review: bool