import { GoogleGenAI } from "@google/genai";
import { GEMINI_SYSTEM_PROMPT } from '../types';

const apiKey = process.env.API_KEY || ''; // Fallback to empty string if not set, handled by UI

// Initialize Gemini Client
// Note: In a real production app, you might want to proxy this through a backend
// to keep the key hidden, but for this client-side demo, we use the env var.
let ai: GoogleGenAI | null = null;

if (apiKey) {
  ai = new GoogleGenAI({ apiKey: apiKey });
}

export const getPigReaction = async (actionDescription: string): Promise<string> => {
  if (!ai) {
    console.warn("Gemini API Key is missing.");
    return "Oink? (No API Key)";
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `The user just performed this action: ${actionDescription}. React accordingly.`,
      config: {
        systemInstruction: GEMINI_SYSTEM_PROMPT,
        maxOutputTokens: 30, // Keep it very short
        temperature: 0.9, // High creativity
      },
    });

    return response.text || "Oink!";
  } catch (error) {
    console.error("Error getting Gemini reaction:", error);
    return "Oink... (Network Error)";
  }
};
