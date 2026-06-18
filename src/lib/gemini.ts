export interface TextAnalysisResult {
  errors: {
    type: "orthography" | "grammar" | "punctuation" | "style";
    original: string;
    suggested: string;
    explanation: string;
    startIndex: number;
    endIndex: number;
  }[];
  summary: string;
}

export interface PlagiarismResult {
  score: number;
  details: string;
  sources?: string[];
}

export interface CopyrightResult {
  suggestion: string;
  creativeModifications: string[];
}

const MAX_TEXT_LENGTH = 50000;

function validateText(text: string): void {
  if (!text || text.trim().length === 0) {
    throw new Error('Text cannot be empty');
  }
  if (text.length > MAX_TEXT_LENGTH) {
    throw new Error(`Text exceeds maximum length of ${MAX_TEXT_LENGTH} characters`);
  }
}

async function apiRequest<T>(endpoint: string, body: Record<string, unknown>): Promise<T> {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || `Request failed with status ${response.status}`);
  }

  return response.json();
}

export async function analyzeText(text: string): Promise<TextAnalysisResult> {
  validateText(text);
  return apiRequest<TextAnalysisResult>('/api/analyze', { text });
}

export async function fixText(text: string, errors: TextAnalysisResult['errors']): Promise<string> {
  validateText(text);
  const result = await apiRequest<{ text: string }>('/api/fix', { text, errors });
  return result.text;
}

export async function analyzePlagiarism(text: string): Promise<PlagiarismResult> {
  validateText(text);
  return apiRequest<PlagiarismResult>('/api/plagiarism', { text });
}

export async function protectCopyright(text: string): Promise<CopyrightResult> {
  validateText(text);
  return apiRequest<CopyrightResult>('/api/copyright', { text });
}
