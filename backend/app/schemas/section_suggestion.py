from pydantic import BaseModel, ConfigDict, Field


class SectionSuggestionRequest(BaseModel):
    text: str = Field(max_length=20000)
    section: str = Field(max_length=200)
    model: str
    lm_timeout: float | None = Field(default=None, gt=0, le=1800)
    requirement: str = Field(default="", max_length=2000)
    job_quote: str = Field(default="", max_length=10000)
    experience: str = Field(default="", max_length=20000)
    output_language: str | None = None
    previous_suggestion: str = Field(default="", max_length=20000)


class SectionSuggestionResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    suggestion: str = Field(min_length=1, max_length=20000)
    reason: str = Field(min_length=1, max_length=2000)
