import { describe, it, expect } from 'vitest';
import {
  CHROMA_CLIENT_PARMS,
  LLAMABARN_URL,
  LLAMABARN_API_BASE,
  EMBEDDING_MODEL,
  LLM_MODEL,
  COLLECTION_NAME,
  SOURCES_COUNT,
} from '../config';

describe('Configuration', () => {
  describe('ChromaDB Configuration', () => {
    it('should have valid ChromaDB parameters', () => {
      expect(CHROMA_CLIENT_PARMS).toBeDefined();
      expect(CHROMA_CLIENT_PARMS.ssl).toBe(false);
      expect(CHROMA_CLIENT_PARMS.host).toBe('127.0.0.1');
      expect(CHROMA_CLIENT_PARMS.port).toBe(8000);
    });
  });

  describe('LlamaBarn Configuration', () => {
    it('should have valid LlamaBarn URL', () => {
      expect(LLAMABARN_URL).toBeDefined();
      expect(LLAMABARN_URL).toBe('http://127.0.0.1:2276');
    });

    it('should have valid LlamaBarn API base URL', () => {
      expect(LLAMABARN_API_BASE).toBeDefined();
      expect(LLAMABARN_API_BASE).toBe('http://127.0.0.1:2276/v1');
      expect(LLAMABARN_API_BASE).toContain('/v1');
    });

    it('should have embedding model configured', () => {
      expect(EMBEDDING_MODEL).toBeDefined();
      expect(typeof EMBEDDING_MODEL).toBe('string');
    });

    it('should have LLM model configured', () => {
      expect(LLM_MODEL).toBeDefined();
      expect(typeof LLM_MODEL).toBe('string');
    });
  });

  describe('Collection Configuration', () => {
    it('should have default collection name', () => {
      expect(COLLECTION_NAME).toBeDefined();
      expect(COLLECTION_NAME).toBe('demo-pdf');
    });

    it('should have valid sources count', () => {
      expect(SOURCES_COUNT).toBeDefined();
      expect(typeof SOURCES_COUNT).toBe('number');
      expect(SOURCES_COUNT).toBeGreaterThan(0);
      expect(SOURCES_COUNT).toBe(10);
    });
  });
});
