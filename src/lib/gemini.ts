import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

const MODEL = "gemini-3-flash-preview";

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

interface SchemaProperty {
  type: Type;
  enum?: string[];
  items?: SchemaProperty | { type: Type; properties?: Record<string, SchemaProperty>; required?: string[] };
}

interface ResponseSchema {
  type: Type;
  properties: Record<string, SchemaProperty>;
  required: string[];
}

async function generateStructuredJSON<T>(prompt: string, schema: ResponseSchema): Promise<T> {
  const response = await ai.models.generateContent({
    model: MODEL,
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: schema,
    },
  });
  return JSON.parse(response.text || "{}");
}

async function generatePlainText(prompt: string, fallback: string): Promise<string> {
  const response = await ai.models.generateContent({
    model: MODEL,
    contents: prompt,
  });
  return response.text || fallback;
}

const analysisSchema: ResponseSchema = {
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
          endIndex: { type: Type.NUMBER },
        },
        required: ["type", "original", "suggested", "explanation", "startIndex", "endIndex"],
      },
    },
    summary: { type: Type.STRING },
  },
  required: ["errors", "summary"],
};

const plagiarismSchema: ResponseSchema = {
  type: Type.OBJECT,
  properties: {
    score: { type: Type.NUMBER },
    details: { type: Type.STRING },
    sources: { type: Type.ARRAY, items: { type: Type.STRING } },
  },
  required: ["score", "details"],
};

const copyrightSchema: ResponseSchema = {
  type: Type.OBJECT,
  properties: {
    suggestion: { type: Type.STRING },
    creativeModifications: { type: Type.ARRAY, items: { type: Type.STRING } },
  },
  required: ["suggestion", "creativeModifications"],
};

export async function analyzeText(text: string): Promise<TextAnalysisResult> {
  return generateStructuredJSON<TextAnalysisResult>(
    `You are a professional linguistic analyst. 
    Analyze the following text for orthography, grammar, punctuation, and stylistic errors. 
    The text can be in any language (Russian, Kazakh, English, etc).
    
    1. Identify all types of errors.
    2. Provide a JSON object with:
       - errors: A list of objects {type, original, suggested, explanation, startIndex, endIndex}.
       - summary: A professional summary of the text quality in the language of the source text.
    
    Text: "${text}"`,
    analysisSchema,
  );
}

export async function fixText(text: string, errors: TextAnalysisResult['errors']): Promise<string> {
  return generatePlainText(
    `You are a world-class editor. 
  REWRITE the provided text perfectly.
  1. FIX errors: ${JSON.stringify(errors)}
  2. Maintain original structure, meaning, and tone.
  3. Return ONLY the final corrected text.
  
  Text: "${text}"`,
    text,
  );
}

export async function analyzePlagiarism(text: string): Promise<PlagiarismResult> {
  return generateStructuredJSON<PlagiarismResult>(
    `Analyze the following text for originality and plagiarism across global sources.
  Estimate score (0-100) and provide details in the user's language (prefer Russian if context is Russian).
  
  Text: "${text}"`,
    plagiarismSchema,
  );
}

export async function protectCopyright(text: string): Promise<CopyrightResult> {
  return generateStructuredJSON<CopyrightResult>(
    `Suggest copyright protection strategies and 3-5 unique style modifications for this text.
  IMPORTANT: Provide all suggestions and modifications in RUSSIAN (на русском языке).
  
  Text: "${text}"`,
    copyrightSchema,
  );
}
