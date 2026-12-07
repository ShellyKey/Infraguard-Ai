
from pydantic import BaseModel


class SecurityFinding(BaseModel):
    scanner: str
    rule_id: str
    severity: str
    title: str
    file: str | None = None
    line: int | None = None


class AIAnalysis(BaseModel):
    explanation: str
    risk: str
    impact: str
    recommendation: str