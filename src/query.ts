import { Chroma } from "@langchain/community/vectorstores/chroma";
import { OpenAIEmbeddings, ChatOpenAI } from "@langchain/openai";
import { createRetrievalChain } from "langchain/chains/retrieval";
import { createStuffDocumentsChain } from "langchain/chains/combine_documents";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import {
  CHROMA_CLIENT_PARMS,
  EMBEDDING_MODEL,
  LLM_MODEL,
  LLAMABARN_API_BASE,
  SOURCES_COUNT,
} from "./config";

// === Parse arguments for question and optional collection name ===
const args = process.argv.slice(2);
let question: string;
let collectionName = '';

if (args.length === 0) {
  console.error(
    'Bitte gib eine Frage ein, z. B.:\n   pnpm run ask "Was ist RAG?"\n   pnpm run ask "Was ist RAG?" my-collection'
  );
  process.exit(1);
}

// Check if last argument looks like a collection name (alphanumeric + hyphens/underscores)
const lastArg = args[args.length - 1];
const collectionNamePattern = /^[a-zA-Z0-9_-]+$/;

if (args.length > 1 && collectionNamePattern.test(lastArg)) {
  // Last argument is a collection name
  collectionName = lastArg;
  question = args.slice(0, -1).join(" ");
} else {
  // All arguments form the question
  question = args.join(" ");
}

console.debug(`🔍 Collection: ${collectionName}`);

// === 1) Embeddings + VectorStore verbinden ===
const embeddings = new OpenAIEmbeddings({
  configuration: {
    baseURL: LLAMABARN_API_BASE,
    apiKey: "not-needed",
  },
  model: EMBEDDING_MODEL,
});

// Bestehende Collection nutzen
const vectorStore = await Chroma.fromExistingCollection(embeddings, {
  collectionName: collectionName,
  clientParams: CHROMA_CLIENT_PARMS,
});

// === 2) Retriever + LLM ===
const retriever = vectorStore.asRetriever({ k: SOURCES_COUNT });

const llm = new ChatOpenAI({
  configuration: {
    baseURL: LLAMABARN_API_BASE,
    apiKey: "not-needed",
  },
  model: LLM_MODEL,
  temperature: 0.2,
});

// === 3) Chain aufbauen ===
const prompt =
  ChatPromptTemplate.fromTemplate(`You are a helpful German speaking assistant. Answer the question as you would explain it to a 15 year old, based only on the following context:
{context}

Question: {input}`);

const combineDocsChain = await createStuffDocumentsChain({
  llm,
  prompt,
});

const chain = await createRetrievalChain({
  retriever,
  combineDocsChain,
});

// === 4) Frage verarbeiten ===
const result = await chain.invoke({ input: question });

// === 5) Ausgabe ===
console.log("\n## 🧩 Antwort\n\n");
console.log(result.answer);

const uniqueTitles = [
  ...new Set(
    result.context?.map((doc) => doc.metadata?.title ?? "(unbekannt)")
  ),
];

if (uniqueTitles.length > 0) {
  const nl = "\n - ";
  console.log(`\n## 📚 Quellen\n\n${nl}${uniqueTitles.join(nl)}`);
}
