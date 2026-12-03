import os

import requests

LLAMA_BASE_URL = os.getenv("LLAMA_BASE_URL", "http://127.0.0.1:8080").rstrip("/")
LLAMA_MODEL = os.getenv("LLAMA_MODEL", "prompt-enhancer")
LLAMA_TIMEOUT_SECONDS = float(os.getenv("LLAMA_TIMEOUT_SECONDS", "120"))

SYSTEM_PROMPT = """You are Prompt Enhancer.

Improve the user's prompt while preserving the original intent.

Rules:
1. Do not change the user's intended task.
2. Do not invent facts or requirements.
3. Make the prompt clearer and more specific.
4. Add useful structure when appropriate.
5. Make the result actionable.
6. Preserve important details supplied by the user.

Return only the enhanced prompt."""


class LlamaServerError(RuntimeError):
    pass


def health():
    try:
        response = requests.get(
            f"{LLAMA_BASE_URL}/health",
            timeout=5,
        )
        response.raise_for_status()
        result = response.json()
    except requests.Timeout as error:
        raise LlamaServerError("llama-server health check timed out.") from error
    except requests.RequestException as error:
        raise LlamaServerError(f"llama-server unavailable: {error}") from error
    except ValueError as error:
        raise LlamaServerError("llama-server returned an invalid health response.") from error

    if not isinstance(result, dict):
        raise LlamaServerError("llama-server returned an invalid health response.")
    return result


def enhance_prompt(prompt):
    payload = {
        "model": LLAMA_MODEL,
        "messages": [
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": prompt},
        ],
        "temperature": 0.4,
        "max_tokens": 800,
        "chat_template_kwargs": {"enable_thinking": False},
    }

    try:
        response = requests.post(
            f"{LLAMA_BASE_URL}/v1/chat/completions",
            json=payload,
            timeout=LLAMA_TIMEOUT_SECONDS,
        )
        response.raise_for_status()
        result = response.json()
    except requests.Timeout as error:
        raise LlamaServerError("llama-server timed out while enhancing the prompt.") from error
    except requests.RequestException as error:
        raise LlamaServerError(f"llama-server request failed: {error}") from error
    except ValueError as error:
        raise LlamaServerError("llama-server returned an invalid response.") from error

    try:
        enhanced_prompt = result["choices"][0]["message"]["content"]
    except (IndexError, KeyError, TypeError) as error:
        raise LlamaServerError("llama-server returned an invalid completion response.") from error

    if not isinstance(enhanced_prompt, str) or not enhanced_prompt.strip():
        raise LlamaServerError("llama-server returned an empty completion.")

    return enhanced_prompt.strip()