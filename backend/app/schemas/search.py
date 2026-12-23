from datetime import date

from pydantic import BaseModel, Field


class SearchRequest(BaseModel):
    resume_text: str
    wishes: str | None = None
    selected_rerank_profile_id: str | None = None
    search_term: str | None = None
    location: str | None = None
    search_radius_km: int | None = Field(default=None, ge=0)
    results_wanted: int = 10
    hours_old: int | None = 72
    is_remote: bool = False
    site_name: list[str] | None = None
    linkedin_fetch_description: bool = False
    description_format: str = "markdown"
    model: str | None = None
    translation_model: str | None = None
    lm_timeout: float | None = None
    enable_rerank: bool = True
    rerank_top_n: int | None = None
    precision_weight_embedding: float = 0.8
    precision_weight_keyword: float = 0.2


class QueryDebugRequest(BaseModel):
    resume_text: str
    wishes: str | None = None
    selected_rerank_profile_id: str | None = None
    model: str | None = None
    lm_timeout: float | None = None


class QueryDebugResponse(BaseModel):
    query_profile_id: str | None = None
    bm25_query: str | None = None
    bm25_language: str | None = None
    bm25_tokenizer: str | None = None
    bm25_query_terms: dict[str, int] = Field(default_factory=dict)


class ScoreJobsRequest(BaseModel):
    jobs: list[dict]
    resume_text: str
    wishes: str | None = None
    selected_rerank_profile_id: str | None = None
    bm25_query: str | None = None
    bm25_language: str | None = None
    bm25_tokenizer: str | None = None
    bm25_query_terms: dict[str, int] | None = None
    model: str | None = None
    lm_timeout: float | None = None
    precision_weight_embedding: float = 0.8
    precision_weight_keyword: float = 0.2


class RerankJobsRequest(ScoreJobsRequest):
    rerank_top_n: int | None = None


class SearchJob(BaseModel):
    title: str | None = None
    company: str | None = None
    company_name: str | None = None
    location: str | None = None
    site: str | None = None
    job_url: str | None = None
    description: str | None = None
    job_description: str | None = None
    snippet: str | None = None
    date_posted: date | str | None = None
    match_score: int | None = None
    match_reasons: list[str] | None = None
    keyword_score: int | None = None
    embedding_score: int | None = None
    rerank_score: int | None = None

    class Config:
        extra = "allow"


class SearchResponse(BaseModel):
    message: str
    resume_length: int
    has_wishes: bool
    jobs: list[SearchJob]
    query_profile_id: str | None = None
    bm25_query: str | None = None
    bm25_language: str | None = None
    bm25_tokenizer: str | None = None
    rerank_requested: bool | None = None
    rerank_applied: bool | None = None
    rerank_top_n: int | None = None
    rerank_skip_reason: str | None = None


class LinkedInEnrichJob(BaseModel):
    job_url: str


class LinkedInEnrichRequest(BaseModel):
    jobs: list[LinkedInEnrichJob]
    timeout_seconds: float | None = Field(default=8.0, gt=0, le=30)


class LinkedInEnrichItem(BaseModel):
    job_url: str
    job_id: str | None = None
    description: str | None = None
    description_html: str | None = None
    status: str
    error: str | None = None


class LinkedInEnrichResponse(BaseModel):
    items: list[LinkedInEnrichItem]


class ModelsResponse(BaseModel):
    models: list[str]
    default_model: str


class CoverLetterRequest(BaseModel):
    resume_text: str
    job_title: str
    company: str | None = None
    job_description: str
    job_url: str | None = None
    model: str | None = None
    lm_timeout: float | None = None
    output_language: str | None = None


class CoverLetterResponse(BaseModel):
    cover_letter: str


class CoverLetterContext(BaseModel):
    profile_id: str = Field(pattern=r"\S")
    job_title: str = ""
    company: str = ""
    job_url: str = ""
    job_description: str = Field(pattern=r"\S")


class CoverLetterDraft(CoverLetterContext):
    cover_letter: str = Field(pattern=r"\S")


class CvRequest(BaseModel):
    resume_text: str
    job_title: str
    company: str | None = None
    job_description: str
    job_url: str | None = None
    model: str | None = None
    template_id: str = "awesomecv"
    doc_type: str = "resume"
    lm_timeout: float | None = None
    output_language: str | None = None


class CvCanonicalBullet(BaseModel):
    id: str
    text: str | None = None
    source_id: str | None = None


class CvCanonicalExperience(BaseModel):
    id: str
    title: str | None = None
    organization: str | None = None
    location: str | None = None
    period: str | None = None
    bullets: list[CvCanonicalBullet] = Field(default_factory=list)


class CvCanonicalEducation(BaseModel):
    id: str
    degree: str | None = None
    institution: str | None = None
    location: str | None = None
    period: str | None = None
    bullets: list[CvCanonicalBullet] = Field(default_factory=list)


class CvCanonicalSkillGroup(BaseModel):
    id: str
    category: str | None = None
    items: list[str] = Field(default_factory=list)


class CvCanonicalProject(BaseModel):
    id: str
    name: str | None = None
    role: str | None = None
    period: str | None = None
    description: str | None = None
    bullets: list[CvCanonicalBullet] = Field(default_factory=list)


class CvCanonicalVolunteer(BaseModel):
    id: str
    role: str | None = None
    organization: str | None = None
    location: str | None = None
    period: str | None = None
    bullets: list[CvCanonicalBullet] = Field(default_factory=list)


class CvCanonicalCertificate(BaseModel):
    id: str
    title: str | None = None
    issuer: str | None = None
    year: str | None = None
    location: str | None = None


class CvCanonicalPublication(BaseModel):
    id: str
    title: str | None = None
    venue: str | None = None
    year: str | None = None
    notes: str | None = None
    role: str | None = None


class CvCanonicalLanguage(BaseModel):
    id: str
    name: str | None = None
    level: str | None = None


class CvCanonicalInterest(BaseModel):
    id: str
    name: str | None = None


class CvCanonicalStrength(BaseModel):
    id: str
    name: str | None = None


class CvCanonicalHobby(BaseModel):
    id: str
    name: str | None = None
    icon: str | None = None
    icon_candidates: list[str] = Field(default_factory=list)


class CvCanonicalAward(BaseModel):
    id: str
    title: str | None = None
    issuer: str | None = None
    year: str | None = None
    location: str | None = None


class CvCanonicalData(BaseModel):
    first_name: str | None = None
    last_name: str | None = None
    headline: str | None = None
    summary: str | None = None
    profile_image: str | None = None
    email: str | None = None
    phone: str | None = None
    location: str | None = None
    links: list[str] = Field(default_factory=list)
    experience: list[CvCanonicalExperience] = Field(default_factory=list)
    education: list[CvCanonicalEducation] = Field(default_factory=list)
    skills: list[CvCanonicalSkillGroup] = Field(default_factory=list)
    projects: list[CvCanonicalProject] = Field(default_factory=list)
    volunteer: list[CvCanonicalVolunteer] = Field(default_factory=list)
    certificates: list[CvCanonicalCertificate] = Field(default_factory=list)
    publications: list[CvCanonicalPublication] = Field(default_factory=list)
    languages: list[CvCanonicalLanguage] = Field(default_factory=list)
    interests: list[CvCanonicalInterest] = Field(default_factory=list)
    strengths: list[CvCanonicalStrength] = Field(default_factory=list)
    hobbies: list[CvCanonicalHobby] = Field(default_factory=list)
    awards: list[CvCanonicalAward] = Field(default_factory=list)


class CvAuditTrail(BaseModel):
    raw_resume_text: str | None = None
    parsed_canonical: CvCanonicalData | None = None
    edited_canonical: CvCanonicalData | None = None
    final_template_payload: dict | None = None


class CvCanonicalProfile(BaseModel):
    schema_version: str
    profile_id: str
    revision: int
    created_at: str | None = None
    updated_at: str | None = None
    template_id: str = "awesomecv"
    data: CvCanonicalData
    company: str | None = None
    application_status: str | None = None
    application_date: str | None = None
    job_title: str | None = None
    job_description: str | None = None
    job_url: str | None = None
    theme_color: str | None = None
    show_profile_image: bool | None = None
    header_text_align: str | None = None
    header_title_size: str | None = None
    header_subtitle_size: str | None = None
    parent_profile_id: str | None = None
    lineage_root_profile_id: str | None = None
    lineage_depth: int | None = None
    branch_reason: str | None = None
    section_order: list[str] | None = None
    sidebar_section_order: list[str] | None = None
    main_section_order: list[str] | None = None
    section_labels: dict[str, str] | None = None
    audit: CvAuditTrail | None = None


class CvParseRequest(BaseModel):
    resume_text: str
    model: str | None = None
    lm_timeout: float | None = None
    output_language: str | None = None
    job_title: str | None = None
    company: str | None = None
    job_description: str | None = None
    job_url: str | None = None


class CvParseResponse(BaseModel):
    schema_version: str
    data: CvCanonicalData


class CvValidateRequest(BaseModel):
    schema_version: str
    data: CvCanonicalData


class CvRenderRequest(BaseModel):
    data: CvCanonicalData
    job_title: str
    company: str | None = None
    job_description: str
    job_url: str | None = None
    model: str | None = None
    template_id: str = "awesomecv"
    doc_type: str = "resume"
    lm_timeout: float | None = None
    output_language: str | None = None
    section_order: list[str] | None = None
    section_labels: dict[str, str] | None = None
    sidebar_section_order: list[str] | None = None
    main_section_order: list[str] | None = None
    mapping_mode: str | None = None


class CvRenderTemplateRequest(BaseModel):
    payload: dict
    template_id: str = "awesomecv"
    doc_type: str = "resume"


class CvPreviewRequest(BaseModel):
    data: CvCanonicalData
    job_title: str
    company: str | None = None
    job_description: str
    job_url: str | None = None
    model: str | None = None
    template_id: str = "awesomecv"
    doc_type: str = "resume"
    lm_timeout: float | None = None
    output_language: str | None = None
    section_order: list[str] | None = None
    section_labels: dict[str, str] | None = None
    sidebar_section_order: list[str] | None = None
    main_section_order: list[str] | None = None
    mapping_mode: str | None = None


class CvPreviewResponse(BaseModel):
    payload: dict


class CvRewriteRequest(BaseModel):
    data: CvCanonicalData
    prompt: str
    job_title: str | None = None
    company: str | None = None
    job_description: str | None = None
    job_url: str | None = None
    model: str | None = None
    lm_timeout: float | None = None
    output_language: str | None = None


class CvRewriteResponse(BaseModel):
    schema_version: str
    data: CvCanonicalData


class CvProfileListResponse(BaseModel):
    profiles: list[CvCanonicalProfile]
