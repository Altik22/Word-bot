import express from 'express';
import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
app.use(express.json({ limit: '100kb' }));

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
if (!GEMINI_API_KEY) {
  console.error('GEMINI_API_KEY is not set in environment variables');
  process.exit(1);
}

const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });

const MAX_TEXT_LENGTH = 50000;

function validateTextInput(text: unknown): string | null {
  if (typeof text !== 'string') return 'Text must be a string';
  if (text.trim().length === 0) return 'Text cannot be empty';
  if (text.length > MAX_TEXT_LENGTH) return `Text exceeds maximum length of ${MAX_TEXT_LENGTH} characters`;
  return null;
}

function sanitizeForPrompt(text: string): string {
  return text.replace(/"/g, '\\"').replace(/\\/g, '\\\\');
}

app.post('/api/analyze', async (req, res) => {
  const { text } = req.body;
  const error = validateTextInput(text);
  if (error) {
    res.status(400).json({ error });
    return;
  }

  try {
    const sanitized = sanitizeForPrompt(text);
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `You are a professional linguistic analyst. 
    Analyze the following text for orthography, grammar, punctuation, and stylistic errors. 
    The text can be in any language (Russian, Kazakh, English, etc).
    
    1. Identify all types of errors.
    2. Provide a JSON object with:
       - errors: A list of objects {type, original, suggested, explanation, startIndex, endIndex}.
       - summary: A professional summary of the text quality in the language of the source text.
    
    Text: "${sanitized}"`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            errors: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  type: { type: Type.STRING, enum: ['orthography', 'grammar', 'punctuation', 'style'] },
                  original: { type: Type.STRING },
                  suggested: { type: Type.STRING },
                  explanation: { type: Type.STRING },
                  startIndex: { type: Type.NUMBER },
                  endIndex: { type: Type.NUMBER },
                },
                required: ['type', 'original', 'suggested', 'explanation', 'startIndex', 'endIndex'],
              },
            },
            summary: { type: Type.STRING },
          },
          required: ['errors', 'summary'],
        },
      },
    });

    const textOutput = response.text || '{}';
    res.json(JSON.parse(textOutput));
  } catch (err) {
    console.error('Analyze error:', (err as Error).message);
    res.status(500).json({ error: 'Analysis failed' });
  }
});

app.post('/api/fix', async (req, res) => {
  const { text, errors } = req.body;
  const validationError = validateTextInput(text);
  if (validationError) {
    res.status(400).json({ error: validationError });
    return;
  }

  if (!Array.isArray(errors)) {
    res.status(400).json({ error: 'Errors must be an array' });
    return;
  }

  try {
    const sanitized = sanitizeForPrompt(text);
    const prompt = `You are a world-class editor. 
  REWRITE the provided text perfectly.
  1. FIX errors: ${JSON.stringify(errors)}
  2. Maintain original structure, meaning, and tone.
  3. Return ONLY the final corrected text.
  
  Text: "${sanitized}"`;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });

    res.json({ text: response.text || text });
  } catch (err) {
    console.error('Fix error:', (err as Error).message);
    res.status(500).json({ error: 'Fix failed' });
  }
});

app.post('/api/plagiarism', async (req, res) => {
  const { text } = req.body;
  const error = validateTextInput(text);
  if (error) {
    res.status(400).json({ error });
    return;
  }

  try {
    const sanitized = sanitizeForPrompt(text);
    const prompt = `Analyze the following text for originality and plagiarism across global sources.
  Estimate score (0-100) and provide details in the user's language (prefer Russian if context is Russian).
  
  Text: "${sanitized}"`;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            score: { type: Type.NUMBER },
            details: { type: Type.STRING },
            sources: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ['score', 'details'],
        },
      },
    });

    res.json(JSON.parse(response.text || '{}'));
  } catch (err) {
    console.error('Plagiarism error:', (err as Error).message);
    res.status(500).json({ error: 'Plagiarism check failed' });
  }
});

app.post('/api/copyright', async (req, res) => {
  const { text } = req.body;
  const error = validateTextInput(text);
  if (error) {
    res.status(400).json({ error });
    return;
  }

  try {
    const sanitized = sanitizeForPrompt(text);
    const prompt = `Suggest copyright protection strategies and 3-5 unique style modifications for this text.
  IMPORTANT: Provide all suggestions and modifications in RUSSIAN (на русском языке).
  
  Text: "${sanitized}"`;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            suggestion: { type: Type.STRING },
            creativeModifications: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ['suggestion', 'creativeModifications'],
        },
      },
    });

    res.json(JSON.parse(response.text || '{}'));
  } catch (err) {
    console.error('Copyright error:', (err as Error).message);
    res.status(500).json({ error: 'Copyright check failed' });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`API server running on port ${PORT}`);
});
