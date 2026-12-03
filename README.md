# Prompt Enhancer

Prompt Enhancer sends prompts from the React/Vite interface to FastAPI, which calls a local llama.cpp server running the `prompt-enhancer` model alias. The browser never contacts llama.cpp directly.

## Configuration

Copy `.env.example` to `.env` in the project root if you need to override `VITE_API_BASE_URL`. By default, the frontend contacts FastAPI on port 8000 at the same hostname used to open the page, so LAN access works without changing the API URL. FastAPI allows localhost and private-network Vite origins by default; set `FRONTEND_ORIGINS` to a comma-separated list to add explicit origins.

The backend also accepts `LLAMA_BASE_URL`, `LLAMA_MODEL`, and `LLAMA_TIMEOUT_SECONDS`. These default to `http://127.0.0.1:8080`, `prompt-enhancer`, and 120 seconds.

The NLP pipeline uses spaCy and the `en_core_web_sm` model. Configure another installed model with `PROMPT_NLP_MODEL` if needed. If the model is not installed in the backend virtual environment, run `python -m spacy download en_core_web_sm` after installing the requirements.

## Run on Fedora

Run each service in its own terminal from the project root.

### Terminal 1: llama.cpp

```bash
llama-server \
  --model "$HOME/AI/models/prompt-enhancer/Qwen3-1.7B-Q4_K_M.gguf" \
  --alias prompt-enhancer \
  --host 127.0.0.1 \
  --port 8080
```

### Terminal 2: FastAPI

```bash
cd backend
source .venv/bin/activate
export LLAMA_BASE_URL=http://127.0.0.1:8080
export LLAMA_MODEL=prompt-enhancer
export FRONTEND_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

If the virtual environment has not been created yet, create it and install the listed requirements once:

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

### Terminal 3: frontend

```bash
cp .env.example .env
npm ci
npm run dev
```

Open the Local URL printed by Vite on the computer, or the Network URL on a device connected to the same network. Keep the backend and frontend terminals running.

## Verify the flow

Check that FastAPI can reach llama.cpp:

```bash
curl http://127.0.0.1:8000/health
```

Send a prompt through FastAPI:

```bash
curl -X POST http://127.0.0.1:8000/enhance \
  -H 'Content-Type: application/json' \
  -d '{"prompt":"create a website for farmers"}'
```

The response contains `original_prompt` and `enhanced_prompt`. An empty prompt returns HTTP 422; an unavailable llama-server returns HTTP 503. Stop either local service to check the corresponding offline/error state in the frontend. The API client also rejects malformed JSON and incomplete enhancement responses.

The frontend sends the returned `enhanced_prompt` to `POST /analyze`; raw prompt text is not included in that request. `/analyze` returns the enhanced text with detected entities and separate key-value information.

To check analysis directly, pass the enhancer output as `enhanced_prompt`:

```bash
curl -X POST http://127.0.0.1:8000/analyze \
  -H 'Content-Type: application/json' \
  -d '{"enhanced_prompt":"Write a report on renewable energy in India, including its current status."}'
```

Run the backend tests with:

```bash
cd backend
.venv/bin/python -m unittest discover -s tests -v
```