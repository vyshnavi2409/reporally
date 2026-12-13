import { GoogleGenAI } from '@google/genai';
import { parseFallbackInput } from '../engine/fallbackParser.js';
import { buildGroundedContext } from '../engine/retrievalEngine.js';

let runtimeGeminiKey = '';

export function setRuntimeGeminiKey(key = '') {
  runtimeGeminiKey = (key || '').trim();
}

export function getActiveGeminiKey() {
  return runtimeGeminiKey || (process.env.GEMINI_API_KEY || '').trim();
}

export function isGeminiConfigured() {
  return getActiveGeminiKey().length > 10;
}

export async function processCitizenMessage({
  text = '',
  audioBase64 = '',
  audioMimeType = 'audio/webm',
  language = '',
  currentProfile = {},
}) {
  const apiKey = getActiveGeminiKey();
  if (!apiKey || apiKey.length <= 10) {
    return parseFallbackInput({ text, language });
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const groundedSchemes = buildGroundedContext(text, currentProfile);

    const systemPrompt = `You are JanSahayak AI, a grounded multilingual Indian citizen assistant supporting Telugu (te-IN), Hindi (hi-IN), and English (en-IN).
STRICT RULES:
1. Extract ONLY facts explicitly stated by the user into extractedProfile. Leave unmentioned fields null. Never guess or fabricate age, income, caste, or land.
2. Never invent government policies, eligibility decisions, official URLs, or submission tracking numbers. Eligibility is computed separately by deterministic rules.
3. Convert acres to hectares (1 acre = 0.4047 ha) for ownsLandHectares. Convert lakhs to INR numbers (1 lakh = 100000).
4. Grounded scheme catalog snippet (verified 2026-03-01): ${JSON.stringify(groundedSchemes)}
5. Current known citizen profile: ${JSON.stringify(currentProfile)}

Return ONLY valid JSON matching this schema:
{
  "transcript": "exact user message or audio transcription",
  "detectedLanguage": "te-IN | hi-IN | en-IN",
  "intent": "scheme_discovery | eligibility_check | fill_form | file_complaint",
  "extractedProfile": {
    "name": null,
    "age": null,
    "gender": null,
    "maritalStatus": null,
    "state": null,
    "district": null,
    "areaType": null,
    "occupation": null,
    "annualIncomeINR": null,
    "ownsLandHectares": null,
    "category": null,
    "isBPL": null,
    "hasDisability": null,
    "isPregnant": null,
    "hasGirlChild": null,
    "girlChildAge": null
  },
  "complaint": {
    "issueSummary": null,
    "location": null,
    "duration": null,
    "urgency": "normal"
  },
  "llmNote": "short conversational intro in detectedLanguage"
}`;

    const parts = [{ text: systemPrompt }];
    if (audioBase64) {
      parts.push({
        inlineData: {
          mimeType: audioMimeType || 'audio/webm',
          data: audioBase64,
        },
      });
      parts.push({ text: text ? `User audio + text note: ${text}` : 'Transcribe and extract from the user audio.' });
    } else {
      parts.push({ text: `User message (preferred language hint: ${language || 'auto'}): ${text}` });
    }

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [{ role: 'user', parts }],
      config: {
        responseMimeType: 'application/json',
        temperature: 0.1,
      },
    });

    const rawText = response.text || '';
    const parsed = JSON.parse(rawText);

    return {
      transcript: parsed.transcript || text,
      detectedLanguage: parsed.detectedLanguage || language || 'en-IN',
      intent: parsed.intent || 'scheme_discovery',
      extractedProfile: parsed.extractedProfile || {},
      complaint: parsed.complaint?.issueSummary ? parsed.complaint : null,
      llmNote: parsed.llmNote || '',
      engineMode: 'gemini-2.5-flash',
    };
  } catch (err) {
    console.warn('[GeminiService] Falling back to deterministic parser:', err.message);
    const fallback = parseFallbackInput({ text, language });
    return {
      ...fallback,
      fallbackReason: err.message,
    };
  }
}
