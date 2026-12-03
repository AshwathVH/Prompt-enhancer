import os

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from llm import client as llama_client
from nlp.pipeline import NLPConfigurationError, analyze_prompt
from schemas.analysis import AnalysisRequest, AnalysisResponse
from schemas.prompt import PromptRequest, PromptResponse

app = FastAPI(title="Prompt Enhancer")

frontend_origins = [
    origin.strip()
    for origin in os.getenv(
        "FRONTEND_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173",
    ).split(",")
    if origin.strip()
]
frontend_origin_regex = (
    r"http://(localhost|127(?:\.\d{1,3}){3}|10(?:\.\d{1,3}){3}|"
    r"192\.168(?:\.\d{1,3}){2}|172\.(1[6-9]|2[0-9]|3[01])"
    r"(?:\.\d{1,3}){2}):\d+"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=frontend_origins,
    allow_origin_regex=frontend_origin_regex,
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


@app.get("/")
def root():
    return {"status": "running", "service": "Prompt Enhancer"}


@app.get("/health")
def health():
    try:
        return {"backend": "ok", "llama": llama_client.health()}
    except llama_client.LlamaServerError as error:
        raise HTTPException(status_code=503, detail=str(error)) from error


@app.post("/enhance", response_model=PromptResponse)
def enhance_prompt(request: PromptRequest):
    try:
        enhanced_prompt = llama_client.enhance_prompt(request.prompt)
    except llama_client.LlamaServerError as error:
        raise HTTPException(status_code=503, detail=str(error)) from error

    return PromptResponse(
        original_prompt=request.prompt,
        enhanced_prompt=enhanced_prompt,
    )


@app.post("/analyze", response_model=AnalysisResponse)
def analyze_enhanced_prompt(request: AnalysisRequest):
    try:
        nlp_result = analyze_prompt(request.enhanced_prompt)
    except NLPConfigurationError as error:
        raise HTTPException(status_code=503, detail=str(error)) from error

    return AnalysisResponse(
        enhanced_prompt=request.enhanced_prompt,
        nlp=nlp_result,
    )
