import { describe, it, expect, beforeAll } from 'vitest';
import { OpenAIEmbeddings } from '@langchain/openai';
import { LLAMABARN_API_BASE, EMBEDDING_MODEL } from '../config';

async function isLlamaBarnAvailable(): Promise<boolean> {
  try {
    const response = await fetch(`${LLAMABARN_API_BASE.replace('/v1', '')}/health`, {
      method: 'GET',
      signal: AbortSignal.timeout(2000),
    });
    return response.ok;
  } catch {
    return false;
  }
}

describe('LlamaBarn Embeddings Integration', () => {
  let embeddings: OpenAIEmbeddings;
  let llamaBarnAvailable = false;

  beforeAll(async () => {
    llamaBarnAvailable = await isLlamaBarnAvailable();

    embeddings = new OpenAIEmbeddings({
      configuration: {
        baseURL: LLAMABARN_API_BASE,
        apiKey: 'not-needed',
      },
      model: EMBEDDING_MODEL,
    });
  });

  it('should create embeddings instance with LlamaBarn configuration', () => {
    expect(embeddings).toBeDefined();
    expect(embeddings).toBeInstanceOf(OpenAIEmbeddings);
  });

  it.skipIf(!llamaBarnAvailable)('should embed a single document', async () => {
    const text = 'This is a test document for embedding';
    const result = await embeddings.embedQuery(text);

    expect(result).toBeDefined();
    expect(Array.isArray(result)).toBe(true);
    expect(result.length).toBeGreaterThan(0);
    expect(typeof result[0]).toBe('number');
  }, 30000);

  it.skipIf(!llamaBarnAvailable)('should embed multiple documents', async () => {
    const texts = [
      'First test document',
      'Second test document',
      'Third test document',
    ];
    const results = await embeddings.embedDocuments(texts);

    expect(results).toBeDefined();
    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBe(texts.length);

    results.forEach(result => {
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBeGreaterThan(0);
    });
  }, 30000);

  it.skipIf(!llamaBarnAvailable)('should produce consistent embeddings for identical text', async () => {
    const text = 'Consistent embedding test';
    const embedding1 = await embeddings.embedQuery(text);
    const embedding2 = await embeddings.embedQuery(text);

    expect(embedding1.length).toBe(embedding2.length);

    // Check that embeddings are very similar (allowing for minor floating-point differences)
    const similarity = cosineSimilarity(embedding1, embedding2);
    expect(similarity).toBeGreaterThan(0.99);
  }, 30000);

  it.skipIf(!llamaBarnAvailable)('should produce different embeddings for different text', async () => {
    const text1 = 'This is about cats';
    const text2 = 'This is about dogs';

    const embedding1 = await embeddings.embedQuery(text1);
    const embedding2 = await embeddings.embedQuery(text2);

    expect(embedding1.length).toBe(embedding2.length);

    // Embeddings should be different
    const areIdentical = embedding1.every((val, idx) => val === embedding2[idx]);
    expect(areIdentical).toBe(false);
  }, 30000);
});

// Helper function to calculate cosine similarity
function cosineSimilarity(a: number[], b: number[]): number {
  const dotProduct = a.reduce((sum, val, idx) => sum + val * b[idx], 0);
  const magnitudeA = Math.sqrt(a.reduce((sum, val) => sum + val * val, 0));
  const magnitudeB = Math.sqrt(b.reduce((sum, val) => sum + val * val, 0));
  return dotProduct / (magnitudeA * magnitudeB);
}
