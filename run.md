# Run Prompt Enhancer

## Run the project

Run each section in its own terminal, starting from the project root.

### Terminal 1: llama.cpp model server

```bash
~/.lmstudio/extensions/backends/llama.cpp-linux-x86_64-avx2-2.49.0/llama-server \
  --model "$HOME/AI/models/prompt-enhancer/Qwen3-1.7B-Q4_K_M.gguf" \
  --alias prompt-enhancer \
  --host 127.0.0.1 \
  --port 8080
```

### Terminal 2: FastAPI backend

```bash
cd backend
source .venv/bin/activate
export LLAMA_BASE_URL=http://127.0.0.1:8080
export LLAMA_MODEL=prompt-enhancer
export FRONTEND_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

### Terminal 3: React frontend

```bash
npm run dev
```

Open the Local URL on the computer, or the Network URL printed by Vite on a device connected to the same network. The frontend uses that hostname to reach FastAPI on port 8000. Keep all three terminals running while using the app.