# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a LangChain-based RAG (Retrieval-Augmented Generation) application that uses llama-server (from llama.cpp) for local LLM inference and ChromaDB for vector storage. The application supports ingesting text/PDF documents and querying them using natural language.

## Architecture

### Core Components

- **Vector Database**: ChromaDB running in Docker (port 8000)
- **LLM & Embeddings**: Local llama-server instance (port 2276) providing OpenAI-compatible API:
  - **MUST be started with `--embedding` and `--pooling mean` flags**: `llama-server --embedding --port 2276 -m /path/to/model.gguf --pooling mean`
  - The `--pooling mean` flag is required for OpenAI-compatible embeddings API
  - API endpoint: `http://localhost:2276/v1`
  - Uses GGUF model files for both embeddings and chat
  - Single model serves both embedding and completion endpoints
- **Framework**: LangChain for orchestrating RAG workflows

### Application Flow

1. **Ingestion** (`src/ingest.ts` or `src/ingest-pdf.ts`):
   - Text/PDF documents are split into chunks (1000 chars, 100 overlap)
   - Chunks are embedded using llama-server's OpenAI-compatible embeddings API
   - **Embeddings are written to ChromaDB immediately** after each PDF is processed to prevent data loss on timeout
   - Embeddings stored in ChromaDB collection (`demo-pdf` by default)

2. **Querying** (`src/query.ts`):
   - User question is embedded using llama-server
   - Top 10 similar chunks retrieved from ChromaDB (configurable)
   - LLM (via llama-server) generates answer based on retrieved context
   - Sources displayed with answer

### Configuration

All environment-specific settings centralized in `src/config.ts`:
- ChromaDB connection parameters
- llama-server API base URL (default: `http://127.0.0.1:2276/v1`)
- Model names (default: "default")
- Collection name (default: "demo-pdf")
- Number of sources to retrieve (default: 10)

## Common Commands

### Setup & Infrastructure

```bash
# Install dependencies
pnpm install

# Start ChromaDB vector database
docker compose up -d

# Stop ChromaDB
docker compose down
```

### Ingestion

```bash
# Ingest sample text data
pnpm run ingest

# Ingest single PDF document
pnpm run ingest:pdf <path-to-pdf>
# Example: pnpm run ingest:pdf ./docs/document.pdf

# Ingest all PDFs from a directory
pnpm run ingest:pdf <path-to-directory>
# Example: pnpm run ingest:pdf ./docs
```

### Querying

```bash
# Ask a question (German responses by default)
pnpm run ask "Your question here"
# Example: pnpm run ask "Was ist RAG?"
```

## Language & Localization

- Application is configured for German language responses
- Sample data and prompts use German text
- LLM prompt template instructs German-speaking assistant behavior
