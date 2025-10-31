# LangChain RAG Application

A LangChain-based RAG (Retrieval-Augmented Generation) application using LlamaBarn for local LLM inference and ChromaDB for vector storage.

## Features

- Ingest text and PDF documents into vector collections
- Query documents using natural language
- Support for multiple collections to organize different document sets
- German language support by default

## Prerequisites

- Node.js and pnpm
- Docker (for ChromaDB)
- LlamaBarn running locally on port 2276 (https://github.com/ggml-org/LlamaBarn)
  - **IMPORTANT**: Start LlamaBarn with the `--embeddings` flag to enable embeddings support
  - Example: `llama-barn --embeddings --port 2276`
  - LlamaBarn provides an OpenAI-compatible API for chat completions and embeddings
  - Models are managed through the LlamaBarn interface
  - Ensure both embedding and chat models are loaded before running this application

## Setup

```bash
# Install dependencies
pnpm install

# Start ChromaDB
docker compose up -d
```

## Usage

### Ingesting Documents

**Ingest a single PDF:**

```bash
pnpm run ingest:pdf ./docs/document.pdf
```

**Ingest all PDFs from a directory:**

```bash
pnpm run ingest:pdf ./docs
```

**Ingest into a specific collection:**

```bash
pnpm run ingest:pdf ./docs/technical my-tech-docs
pnpm run ingest:pdf ./docs/legal legal-docs
```

**Important Notes:**

- The PDF ingestion process automatically skips invalid or corrupted PDF files and continues processing valid ones. You'll see warnings for any skipped files in the output.
- **Embeddings are written to ChromaDB immediately** after each PDF is processed, preventing data loss in case of timeouts or errors during large batch imports.
- Each PDF file's checksum (SHA-256) is stored as metadata. When re-ingesting:
  - Files with unchanged checksums are skipped automatically
  - Files with changed checksums have their old entries deleted and replaced with new ones
  - This allows you to update PDFs without creating duplicates in the vector database

### Querying Documents

**Ask a question (uses default collection):**

```bash
pnpm run ask "Was ist RAG?"
```

**Ask a question about a specific collection:**

```bash
pnpm run ask "Was ist RAG?" my-tech-docs
pnpm run ask "What are the legal requirements?" legal-docs
```

## Collections

Collections allow you to organize different sets of documents and query them separately:

- If no collection name is specified, the default collection `demo-pdf` is used
- Collection names should be alphanumeric with hyphens or underscores (e.g., `my-collection`, `tech_docs`)
- Each collection maintains its own set of document embeddings

### Managing Collections

**List all collections:**

```bash
pnpm run collections list
```

**Delete a collection:**

```bash
pnpm run collections delete my-collection
```

## Testing

The project includes unit tests for LlamaBarn integration:

```bash
# Run tests once
pnpm test

# Run tests in watch mode
pnpm test:watch

# Run tests with UI
pnpm test:ui

# Run tests with coverage report
pnpm test:coverage
```

**Note:** Integration tests require LlamaBarn to be running on port 2276 with both embedding and chat models loaded.

### Git Pre-commit Hook

A pre-commit hook is configured to automatically run tests before each commit. If tests fail, the commit will be blocked. This ensures code quality and prevents breaking changes from being committed.

The hook is managed by Husky and will be installed automatically when running `pnpm install`.

## Configuration

Edit `src/config.ts` to customize:

- ChromaDB connection settings
- LlamaBarn API base URL (default: http://127.0.0.1:2276/v1)
- Model names (default: "default" for both embedding and LLM models)
- Default collection name
- Number of sources to retrieve (default: 10)

## Troubleshooting

### "501 This server does not support embeddings"

**Problem**: You see this error when trying to ingest documents:
```
⚠️  Fehler beim Verarbeiten: document.pdf - 501 This server does not support embeddings. Start it with `--embeddings`
```

**Solution**: LlamaBarn must be started with the `--embeddings` flag to enable embeddings support:
```bash
llama-barn --embeddings --port 2276
```

Without this flag, LlamaBarn only provides chat completion endpoints, not embeddings.

## Migration from Ollama to LlamaBarn

This project was migrated from Ollama to LlamaBarn. Key changes:

### What Changed

- **API Endpoint**: Now uses LlamaBarn's OpenAI-compatible API at `http://localhost:2276/v1`
- **Embeddings**: Switched from `OllamaEmbeddings` to `OpenAIEmbeddings`
- **Chat/LLM**: Switched from `ChatOllama` to `ChatOpenAI`
- **Dependencies**: Replaced `@langchain/ollama` with `@langchain/openai`

### What Stayed the Same

- All application functionality (ingestion, querying, collections)
- Document processing and chunking logic
- ChromaDB vector storage
- German language support
- Collection management features

### Immediate Write Behavior

- PDF embeddings are now written to ChromaDB immediately after each document is processed
- This prevents data loss in case of timeouts during large batch imports
- Previously, all embeddings were batched and written at the end
