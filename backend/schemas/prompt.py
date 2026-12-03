from pydantic import BaseModel, field_validator


class PromptRequest(BaseModel):
    prompt: str

    @field_validator("prompt")
    @classmethod
    def prompt_must_not_be_empty(cls, value):
        if not value.strip():
            raise ValueError("Prompt must not be empty.")
        return value


class PromptResponse(BaseModel):
    original_prompt: str
    enhanced_prompt: str