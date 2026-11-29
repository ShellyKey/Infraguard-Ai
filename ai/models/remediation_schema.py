from pydantic import BaseModel, Field


class RemediationAnalysis(BaseModel):
    remediation_summary: str
    terraform_code: str
    implementation_steps: list[str] = Field(min_length=1)
    validation_steps: list[str] = Field(min_length=1)
    cautions: list[str]