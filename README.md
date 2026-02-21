# Chatbot App

# Author notes

- As you can probably see I've used AI-assisted coding for this project.

# Author Assumptions

- Employee data is in-memory/hardcoded (real use case is a db but this is done for simplicity)
- Conversation history is stateless
- Knowledge base - a few hardcoded files as per your instructions

# Author design decisions

- LLM is used as intent router with a fallback strategy - for graceful degradation if LLM is not accessible
- Also made it easy for the maintainers to swap LLM services (Anthropic/OpenAI) which just need to adhere to the simple interface of ResilientChatService
- Frontend owns the history of the chat

# !IMPORTANT

# **API key:** The Anthropic API key will be sent separately via email. Note that the account has a limited token quota, so please avoid running large batches of requests.

# How to run the app

## Backend

```bash
cd backend
npm install
cp .env.example .env   # then paste the API key into ANTHROPIC_API_KEY
npm run dev
```

Runs on `http://localhost:3001`.

## Frontend

```bash
cd frontend
npm install
npm run dev
```

Runs on `http://localhost:3000`. Open that URL in your browser.

## Architecture notes

**Knowledge base** — Documents live in `backend/knowledge-base/` as `.pdf`, `.txt`, and `.md` files. On startup they are loaded, chunked, and indexed in memory using TF-IDF so only the most relevant excerpts are injected into each prompt.

**Single endpoint** — There is one controller (`POST /chatbot/message`). All the interesting logic sits behind it.

**`ResilientChatService`** — The core design decision. It was built explicitly so the underlying LLM provider can be swapped with a one-line change in the module (Anthropic today, OpenAI stub already in place). It also provides graceful degradation: if the LLM is unavailable for any reason, it falls back to `IntentFallbackService`, which handles the most common queries locally using regex + TF-IDF document retrieval — no LLM required.

**Separation of concerns** — The backend is organised into three distinct layers under `src/chatbot/`:

- `providers/` — LLM adapters (`AnthropicChatService`, `OpenAiChatService`) and the fallback handler (`IntentFallbackService`)
- `data-extraction/` — document loading/chunking/retrieval (`DocumentService`, `DocumentRetriever`) and the in-memory employee data store (`DynamicDataService`)
- `interfaces/` — shared contracts (`IChatAdapter`, `CHAT_ADAPTER_TOKEN`) that keep the layers decoupled
