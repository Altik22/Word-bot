import { describe, it, expect, vi, beforeEach } from 'vitest';
import { GoogleGenAI } from '@google/genai';

vi.mock('@google/genai', () => {
  const mockGenerateContent = vi.fn();
  class MockGoogleGenAI {
    models = {
      generateContent: mockGenerateContent,
    };
  }
  return {
    GoogleGenAI: MockGoogleGenAI,
    Type: {
      OBJECT: 'OBJECT',
      ARRAY: 'ARRAY',
      STRING: 'STRING',
      NUMBER: 'NUMBER',
    },
  };
});

import { analyzeText, fixText, analyzePlagiarism, protectCopyright } from '../lib/gemini';

function getMockGenerateContent() {
  const instance = new GoogleGenAI({ apiKey: '' });
  return (instance as any).models.generateContent as ReturnType<typeof vi.fn>;
}

describe('gemini module', () => {
  let mockGenerateContent: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    mockGenerateContent = getMockGenerateContent();
    mockGenerateContent.mockReset();
  });

  describe('analyzeText', () => {
    it('returns parsed analysis result', async () => {
      const mockResult = {
        errors: [
          {
            type: 'orthography',
            original: 'teh',
            suggested: 'the',
            explanation: 'Typo',
            startIndex: 0,
            endIndex: 3,
          },
        ],
        summary: 'One spelling error found.',
      };

      mockGenerateContent.mockResolvedValue({
        text: JSON.stringify(mockResult),
      });

      const result = await analyzeText('teh quick brown fox');
      expect(result).toEqual(mockResult);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0].type).toBe('orthography');
    });

    it('handles empty response gracefully', async () => {
      mockGenerateContent.mockResolvedValue({ text: '' });

      const result = await analyzeText('hello');
      expect(result).toEqual({});
    });

    it('passes the text in the prompt', async () => {
      mockGenerateContent.mockResolvedValue({
        text: JSON.stringify({ errors: [], summary: 'No errors.' }),
      });

      await analyzeText('test input text');
      expect(mockGenerateContent).toHaveBeenCalledTimes(1);
      const callArgs = mockGenerateContent.mock.calls[0][0];
      expect(callArgs.contents).toContain('test input text');
    });

    it('uses JSON response schema', async () => {
      mockGenerateContent.mockResolvedValue({
        text: JSON.stringify({ errors: [], summary: 'Clean.' }),
      });

      await analyzeText('some text');
      const callArgs = mockGenerateContent.mock.calls[0][0];
      expect(callArgs.config.responseMimeType).toBe('application/json');
    });
  });

  describe('fixText', () => {
    it('returns corrected text from API', async () => {
      mockGenerateContent.mockResolvedValue({
        text: 'The quick brown fox.',
      });

      const result = await fixText('Teh quick brown fox.', [
        { type: 'orthography', original: 'Teh', suggested: 'The' },
      ]);
      expect(result).toBe('The quick brown fox.');
    });

    it('returns original text when API returns empty', async () => {
      mockGenerateContent.mockResolvedValue({ text: '' });

      const result = await fixText('original text', []);
      expect(result).toBe('original text');
    });

    it('includes errors in the prompt', async () => {
      const errors = [{ type: 'grammar', original: 'is', suggested: 'are' }];
      mockGenerateContent.mockResolvedValue({ text: 'fixed' });

      await fixText('They is here', errors);
      const callArgs = mockGenerateContent.mock.calls[0][0];
      expect(callArgs.contents).toContain(JSON.stringify(errors));
    });
  });

  describe('analyzePlagiarism', () => {
    it('returns parsed plagiarism result', async () => {
      const mockResult = {
        score: 15,
        details: 'Low plagiarism detected.',
        sources: ['https://example.com'],
      };

      mockGenerateContent.mockResolvedValue({
        text: JSON.stringify(mockResult),
      });

      const result = await analyzePlagiarism('Some text to check');
      expect(result.score).toBe(15);
      expect(result.details).toBe('Low plagiarism detected.');
      expect(result.sources).toEqual(['https://example.com']);
    });

    it('handles missing sources field', async () => {
      mockGenerateContent.mockResolvedValue({
        text: JSON.stringify({ score: 5, details: 'Original content.' }),
      });

      const result = await analyzePlagiarism('Unique text');
      expect(result.score).toBe(5);
      expect(result.sources).toBeUndefined();
    });

    it('handles empty response', async () => {
      mockGenerateContent.mockResolvedValue({ text: '' });

      const result = await analyzePlagiarism('text');
      expect(result).toEqual({});
    });
  });

  describe('protectCopyright', () => {
    it('returns parsed copyright result', async () => {
      const mockResult = {
        suggestion: 'Add watermark and register copyright.',
        creativeModifications: [
          'Use unique metaphors',
          'Add personal anecdotes',
          'Vary sentence structure',
        ],
      };

      mockGenerateContent.mockResolvedValue({
        text: JSON.stringify(mockResult),
      });

      const result = await protectCopyright('My original text');
      expect(result.suggestion).toBe('Add watermark and register copyright.');
      expect(result.creativeModifications).toHaveLength(3);
    });

    it('handles empty response', async () => {
      mockGenerateContent.mockResolvedValue({ text: '' });

      const result = await protectCopyright('text');
      expect(result).toEqual({});
    });

    it('uses JSON schema in config', async () => {
      mockGenerateContent.mockResolvedValue({
        text: JSON.stringify({ suggestion: 'x', creativeModifications: [] }),
      });

      await protectCopyright('text');
      const callArgs = mockGenerateContent.mock.calls[0][0];
      expect(callArgs.config.responseMimeType).toBe('application/json');
      expect(callArgs.config.responseSchema).toBeDefined();
    });
  });
});
