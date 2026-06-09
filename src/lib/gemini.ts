import { GoogleGenAI, Type } from "@google/genai";
import { WardrobeItem } from "../types";

const apiKey = process.env.GEMINI_API_KEY;
const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 3): Promise<T> {
  let lastError: any;
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error: any) {
      lastError = error;
      const isRateLimit = error?.message?.includes('429') || 
                          error?.status === 429 || 
                          JSON.stringify(error).includes('429') ||
                          error?.message?.includes('RESOURCE_EXHAUSTED');
      
      if (isRateLimit && i < maxRetries - 1) {
        const delay = Math.pow(2, i) * 1000 + Math.random() * 1000;
        console.warn(`Gemini rate limit hit. Retrying in ${Math.round(delay)}ms... (Attempt ${i + 1}/${maxRetries})`);
        await new Promise(resolve => setTimeout(resolve, delay));
        continue;
      }
      throw error;
    }
  }
  throw lastError;
}

export async function generateOutfitSuggestions(
  wardrobe: WardrobeItem[],
  prompt: string
) {
  if (!ai) {
    throw new Error("GEMINI_API_KEY is not configured. If you are running locally (e.g. from a ZIP export), please create a '.env' file in the project root with 'GEMINI_API_KEY=your_actual_key_here' and restart the server.");
  }
  const lang = 'en';
  const model = "gemini-3.5-flash";
  
  const wardrobeInfo = wardrobe.map(item => ({
    id: item.id,
    name: item.name,
    category: item.category,
    color: item.color,
    style: item.style,
    description: item.description
  }));

  const systemInstruction = `
    You are a professional fashion stylist. 
    Analyze the user's wardrobe and their request to create a perfect outfit.
    Return the IDs of the items from the wardrobe that should be included in the outfit.
    CRITICAL: You MUST ensure that the item IDs you return EXACTLY correspond to the items you describe in the styling tip. Do not pick random IDs.
    The response must be in JSON format.
    Provide a title for the outfit (outfitTitle) and a brief styling tip (stylingTip).
    Additionally, suggest 3 real-world perfumes (top3Perfumes) that would compliment this look.
    If the user has perfumes in their "Wardrobe Items" (category: "perfume"), you MUST select the most suitable one and return its ID as "wardrobePerfumeId" and explain why in "wardrobePerfumeReason" (in English).
    Also provide a specific "Internet Perfume Recommendation" (internetPerfumeSuggestion) as a secondary inspiration.
    
    CRITICAL: You MUST provide the outfitTitle, stylingTip, wardrobePerfumeReason and reason in English language.
  `;

  try {
    const response = await withRetry(() => ai.models.generateContent({
      model,
      contents: `
        User Request: "${prompt}"
        Wardrobe Items: ${JSON.stringify(wardrobeInfo, null, 2)}
      `,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        tools: [{ googleSearch: {} }],
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            outfitTitle: { type: Type.STRING },
            stylingTip: { type: Type.STRING },
            itemIds: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            top3Perfumes: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            wardrobePerfumeId: { type: Type.STRING, description: "ID of the selected perfume from the user wardrobe" },
            wardrobePerfumeReason: { type: Type.STRING, description: "Why this wardrobe perfume fits the outfit" },
            internetPerfumeSuggestion: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                reason: { type: Type.STRING },
                image: { type: Type.STRING }
              },
              required: ["name", "reason", "image"]
            }
          },
          required: ["outfitTitle", "stylingTip", "itemIds", "top3Perfumes", "internetPerfumeSuggestion"]
        }
      }
    }));

    const result = JSON.parse(response.text);
    return result;
  } catch (error: any) {
    console.error("Gemini Outfit Generation Error:", error);
    if (error?.message?.includes('429') || error?.message?.includes('RESOURCE_EXHAUSTED')) {
      throw new Error("API rate limit reached. Please wait a few seconds and try again.");
    }
    throw error;
  }
}

export async function analyzeWardrobeItem(imageData: string) {
  if (!ai) {
    throw new Error("GEMINI_API_KEY is not configured. If you are running locally (e.g. from a ZIP export), please create a '.env' file in the project root with 'GEMINI_API_KEY=your_actual_key_here' and restart the server.");
  }
  const model = "gemini-3.5-flash";

  const systemInstruction = `
    You are a high-end fashion archivist and aesthetic consultant. Analyze the provided image of a wardrobe item with surgical precision.
    Identify the following details using professional fashion terminology and rich, descriptive language:
    - name: A sophisticated, high-fashion name in English (e.g., "Avant-garde deconstructed blazer").
    - category: The classification ("clothing", "accessory", "perfume", or "footwear"). Note: shoes MUST be "footwear".
    - color: A detailed description of the palette in English. If multi-colored, describe the interaction of shades (e.g., "Complex palette: deep indigo with ochre veins").
    - style: The overarching aesthetic "vibe" using precise terminology in English (e.g., "Scandinavian minimalism", "Techno-futurism").
    - description: A rich, technical annotation covering textile composition, silhouette, draping, or scent profile in English. Use professional vocabulary.
    
    Return the result as JSON.
  `;

  try {
    const response = await withRetry(() => ai.models.generateContent({
      model,
      contents: [
        {
          role: "user",
          parts: [
            { text: "Analyze this clothing item." },
            {
              inlineData: {
                data: imageData.split(",")[1],
                mimeType: "image/jpeg",
              },
            },
          ],
        },
      ],
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            category: { type: Type.STRING, enum: ["clothing", "accessory", "perfume", "footwear"] },
            color: { type: Type.STRING },
            style: { type: Type.STRING },
            description: { type: Type.STRING },
          },
          required: ["name", "category", "color", "style", "description"]
        }
      }
    }));

    return JSON.parse(response.text);
  } catch (error: any) {
    console.error("Gemini Analysis Error:", error);
    if (error?.message?.includes('429') || error?.message?.includes('RESOURCE_EXHAUSTED')) {
      throw new Error("API rate limit reached. Please wait a few seconds before uploading more items.");
    }
    throw error;
  }
}
