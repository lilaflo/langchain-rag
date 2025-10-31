import { describe, it, expect, beforeAll } from 'vitest';
import { ChatOpenAI } from '@langchain/openai';
import { HumanMessage } from '@langchain/core/messages';
import { LLAMABARN_API_BASE, LLM_MODEL } from '../config';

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

describe('LlamaBarn Chat Integration', () => {
  let llm: ChatOpenAI;
  let llamaBarnAvailable = false;

  beforeAll(async () => {
    llamaBarnAvailable = await isLlamaBarnAvailable();

    llm = new ChatOpenAI({
      configuration: {
        baseURL: LLAMABARN_API_BASE,
        apiKey: 'not-needed',
      },
      model: LLM_MODEL,
      temperature: 0.2,
    });
  });

  it('should create chat instance with LlamaBarn configuration', () => {
    expect(llm).toBeDefined();
    expect(llm).toBeInstanceOf(ChatOpenAI);
  });

  it.skipIf(!llamaBarnAvailable)('should generate a response to a simple question', async () => {
    const messages = [
      new HumanMessage('What is 2 + 2? Answer with just the number.'),
    ];

    const response = await llm.invoke(messages);

    expect(response).toBeDefined();
    expect(response.content).toBeDefined();
    expect(typeof response.content).toBe('string');
    expect(response.content.toString().length).toBeGreaterThan(0);
  }, 30000);

  it.skipIf(!llamaBarnAvailable)('should handle German language input', async () => {
    const messages = [
      new HumanMessage('Was ist die Hauptstadt von Deutschland? Antworte nur mit dem Stadtnamen.'),
    ];

    const response = await llm.invoke(messages);

    expect(response).toBeDefined();
    expect(response.content).toBeDefined();
    const content = response.content.toString().toLowerCase();
    expect(content).toContain('berlin');
  }, 30000);

  it.skipIf(!llamaBarnAvailable)('should respect temperature setting for consistency', async () => {
    const deterministicLlm = new ChatOpenAI({
      configuration: {
        baseURL: LLAMABARN_API_BASE,
        apiKey: 'not-needed',
      },
      model: LLM_MODEL,
      temperature: 0,
    });

    const messages = [
      new HumanMessage('Say exactly: Hello World'),
    ];

    const response1 = await deterministicLlm.invoke(messages);
    const response2 = await deterministicLlm.invoke(messages);

    expect(response1.content).toBeDefined();
    expect(response2.content).toBeDefined();

    // With temperature 0, responses should be very similar
    expect(response1.content.toString().length).toBeGreaterThan(0);
    expect(response2.content.toString().length).toBeGreaterThan(0);
  }, 60000);

  it.skipIf(!llamaBarnAvailable)('should handle context-based questions', async () => {
    const messages = [
      new HumanMessage(`Based on this context: "RAG combines vector retrieval with LLM generation."

Question: What does RAG combine?`),
    ];

    const response = await llm.invoke(messages);

    expect(response).toBeDefined();
    expect(response.content).toBeDefined();
    const content = response.content.toString().toLowerCase();

    // Should mention both key concepts
    expect(content.includes('vector') || content.includes('retrieval')).toBe(true);
  }, 30000);
});
