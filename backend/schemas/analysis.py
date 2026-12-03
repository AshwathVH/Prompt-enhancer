from pydantic import BaseModel, ConfigDict, Field, field_validator


class AnalysisRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    enhanced_prompt: str

    @field_validator("enhanced_prompt")
    @classmethod
    def enhanced_prompt_must_not_be_empty(cls, value):
        if not value.strip():
            raise ValueError("Enhanced prompt must not be empty.")
        return value


class Entity(BaseModel):
    text: str
    label: str
    normalized: str


class KeyValues(BaseModel):
    intent: str | None = None
    task: str | None = None
    domain: str | None = None
    goal: str | None = None
    target_audience: list[str] = Field(default_factory=list)
    technologies: list[str] = Field(default_factory=list)
    programming_languages: list[str] = Field(default_factory=list)
    frameworks: list[str] = Field(default_factory=list)
    databases: list[str] = Field(default_factory=list)
    features: list[str] = Field(default_factory=list)
    constraints: list[str] = Field(default_factory=list)
    output_requirements: list[str] = Field(default_factory=list)
    output_format: str | None = None
    platform: str | None = None
    location: list[str] = Field(default_factory=list)
    other_requirements: list[str] = Field(default_factory=list)
    image_subject: str | None = None
    image_style: str | None = None
    image_composition: str | None = None
    image_mood: str | None = None
    image_color_palette: str | None = None
    image_aspect_ratio: str | None = None
    research_topic: str | None = None
    research_scope: str | None = None
    research_questions: list[str] = Field(default_factory=list)
    research_sources: list[str] = Field(default_factory=list)
    research_time_period: str | None = None
    writing_tone: str | None = None
    writing_length: str | None = None
    writing_voice: str | None = None
    writing_call_to_action: str | None = None


class NLPAnalysis(BaseModel):
    entities: list[Entity] = Field(default_factory=list)
    key_values: KeyValues


class AnalysisResponse(BaseModel):
    enhanced_prompt: str
    nlp: NLPAnalysis