
from typing import Literal

from pydantic import BaseModel, Field


class RiskAnalysis(BaseModel):
    risk_score: int = Field(
        ge=1,
        le=10,
        description="Risk score from 1 (lowest) to 10 (highest)"
    )

    risk_level: Literal[
        "LOW",
        "MEDIUM",
        "HIGH",
        "CRITICAL"
    ]

    likelihood: Literal[
        "LOW",
        "MEDIUM",
        "HIGH"
    ]

    impact: Literal[
        "LOW",
        "MEDIUM",
        "HIGH"
    ]

    priority: Literal[
        "P1",
        "P2",
        "P3",
        "P4"
    ]

    reasoning: str

    mitigation_urgency: str
