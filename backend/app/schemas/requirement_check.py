from typing import Literal

from pydantic import BaseModel, Field


class RequirementCheckRequest(BaseModel):
    job_description: str
    cv_text: str
    model: str
    lm_timeout: float | None = Field(default=None, gt=0, le=1800)


class RequirementEvidence(BaseModel):
    requirement: str = Field(min_length=1)
    status: Literal["supported", "weak", "not_mentioned"]
    job_quote: str = Field(min_length=1)
    cv_quote: str | None
    job_start: int
    job_end: int
    cv_start: int | None
    cv_end: int | None


class RequirementCheckResponse(BaseModel):
    requirements: list[RequirementEvidence]
    complete: bool = True
    rejected_count: int = 0
    warning: str | None = None
