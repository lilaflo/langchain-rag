export const CHROMA_CLIENT_PARMS = {
  ssl: false,
  host: "127.0.0.1",
  port: 8000,
};

// llama-server configuration (OpenAI-compatible API)
// Start command: llama-server --embedding --port 2276 -m /path/to/model.gguf --pooling mean
// The --embedding flag is required for embeddings support
// The --pooling mean flag is required for OpenAI-compatible embeddings API
export const LLAMABARN_URL = "http://127.0.0.1:2276";
export const LLAMABARN_API_BASE = "http://127.0.0.1:2276/v1";
export const EMBEDDING_MODEL = "default";
export const LLM_MODEL = "default";
export const COLLECTION_NAME = "demo-pdf";
export const SOURCES_COUNT = 10;
