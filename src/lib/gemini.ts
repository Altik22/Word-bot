import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

export class GeminiError extends Error {
  constructor(message: string, public readonly cause?: unknown) {
    super(message);
    this.name = 'GeminiError';
  }
}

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

export async function analyzeText(text: string): Promise<TextAnalysisResult> {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `You are a professional linguistic analyst. 
      Analyze the following text for orthography, grammar, punctuation, and stylistic errors. 
      The text can be in any language (Russian, Kazakh, English, etc).
      
      1. Identify all types of errors.
      2. Provide a JSON object with:
         - errors: A list of objects {type, original, suggested, explanation, startIndex, endIndex}.
         - summary: A professional summary of the text quality in the language of the source text.
      
      Text: "${text}"`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            errors: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  type: { type: Type.STRING, enum: ["orthography", "grammar", "punctuation", "style"] },
                  original: { type: Type.STRING },
                  suggested: { type: Type.STRING },
                  explanation: { type: Type.STRING },
                  startIndex: { type: Type.NUMBER },
                  endIndex: { type: Type.NUMBER }
                },
                required: ["type", "original", "suggested", "explanation", "startIndex", "endIndex"]
              }
            },
            summary: { type: Type.STRING }
          },
          required: ["errors", "summary"]
        }
      }
    });

    const textOutput = response.text;
    if (!textOutput) {
      throw new GeminiError('Empty response received from text analysis');
    }

    const parsed = JSON.parse(textOutput);
    if (!parsed.errors || !parsed.summary) {
      throw new GeminiError('Invalid response structure: missing errors or summary');
    }
    return parsed as TextAnalysisResult;
  } catch (error) {
    if (error instanceof GeminiError) throw error;
    throw new GeminiError(
      'Failed to analyze text. Please check your API key and try again.',
      error
    );
  }
}

export async function fixText(text: string, errors: any[]): Promise<string> {
  try {
    const prompt = `You are a world-class editor. 
    REWRITE the provided text perfectly.
    1. FIX errors: ${JSON.stringify(errors)}
    2. Maintain original structure, meaning, and tone.
    3. Return ONLY the final corrected text.
    
    Text: "${text}"`;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt
    });

    if (!response.text) {
      throw new GeminiError('Empty response received from text correction');
    }
    return response.text;
  } catch (error) {
    if (error instanceof GeminiError) throw error;
    throw new GeminiError(
      'Failed to fix text. Please check your API key and try again.',
      error
    );
  }
}

export async function analyzePlagiarism(text: string): Promise<PlagiarismResult> {
  try {
    const prompt = `Analyze the following text for originality and plagiarism across global sources.
    Estimate score (0-100) and provide details in the user's language (prefer Russian if context is Russian).
    
    Text: "${text}"`;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            score: { type: Type.NUMBER },
            details: { type: Type.STRING },
            sources: { type: Type.ARRAY, items: { type: Type.STRING } }
          },
          required: ["score", "details"]
        }
      }
    });

    const textOutput = response.text;
    if (!textOutput) {
      throw new GeminiError('Empty response received from plagiarism analysis');
    }

    const parsed = JSON.parse(textOutput);
    if (typeof parsed.score !== 'number' || !parsed.details) {
      throw new GeminiError('Invalid response structure: missing score or details');
    }
    return parsed as PlagiarismResult;
  } catch (error) {
    if (error instanceof GeminiError) throw error;
    throw new GeminiError(
      'Failed to analyze plagiarism. Please check your API key and try again.',
      error
    );
  }
}

export async function protectCopyright(text: string): Promise<CopyrightResult> {
  try {
    const prompt = `Suggest copyright protection strategies and 3-5 unique style modifications for this text.
    IMPORTANT: Provide all suggestions and modifications in RUSSIAN (на русском языке).
    
    Text: "${text}"`;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            suggestion: { type: Type.STRING },
            creativeModifications: { type: Type.ARRAY, items: { type: Type.STRING } }
          },
          required: ["suggestion", "creativeModifications"]
        }
      }
    });

    const textOutput = response.text;
    if (!textOutput) {
      throw new GeminiError('Empty response received from copyright analysis');
    }

    const parsed = JSON.parse(textOutput);
    if (!parsed.suggestion || !parsed.creativeModifications) {
      throw new GeminiError('Invalid response structure: missing suggestion or creativeModifications');
    }
    return parsed as CopyrightResult;
  } catch (error) {
    if (error instanceof GeminiError) throw error;
    throw new GeminiError(
      'Failed to analyze copyright. Please check your API key and try again.',
      error
    );
  }
}
