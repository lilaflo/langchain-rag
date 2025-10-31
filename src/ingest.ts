import { Chroma } from "@langchain/community/vectorstores/chroma";
import { OpenAIEmbeddings } from "@langchain/openai";
import {
  CHROMA_CLIENT_PARMS,
  COLLECTION_NAME,
  EMBEDDING_MODEL,
  LLAMABARN_API_BASE,
} from "./config";

// 1) Embeddings via LlamaBarn (OpenAI-compatible)
const embeddings = new OpenAIEmbeddings({
  configuration: {
    baseURL: LLAMABARN_API_BASE,
    apiKey: "not-needed",
  },
  model: EMBEDDING_MODEL,
});

// 2) Beispiel-Dokumente (minimal)
const texts = [
  "LangChain orchestriert LLM-Workflows: Prompts, Chains, Tools, Retriever und Memory.",
  "RAG kombiniert Vektor-Retrieval über eigene Daten mit generativer Antwort des LLM.",
  "ChromaDB ist eine einfache Vektor-Datenbank mit Collections und Similarity Search.",
  "LLM steht für Large Language Model.",
];

const metadatas = [
  { title: "LangChain Intro", topic: "langchain", lang: "de" },
  { title: "RAG Konzept", topic: "rag", lang: "de" },
  { title: "ChromaDB", topic: "chroma", lang: "de" },
  { title: "LLM", topic: "llm", lang: "de" },
];

// 3) In Chroma speichern (Collection „demo")
await Chroma.fromTexts(texts, metadatas, embeddings, {
  collectionName: COLLECTION_NAME,
  clientParams: CHROMA_CLIENT_PARMS,
});

console.log("Ingest fertig. Collection:", COLLECTION_NAME);
