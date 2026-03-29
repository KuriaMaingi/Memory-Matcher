import { GoogleGenAI, Type } from "@google/genai";
import { get, set } from "idb-keyval";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function generateThemeItems(theme: string): Promise<string[]> {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `List 9 distinct, simple items that belong to the theme "${theme}". These should be easily recognizable by a 3-year-old child. Return ONLY a JSON array of strings.`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.STRING,
        },
      },
    },
  });
  
  try {
    const items = JSON.parse(response.text || "[]");
    return items.slice(0, 9);
  } catch (e) {
    console.error("Failed to parse theme items", e);
    return [];
  }
}

export async function generateImage(theme: string, item: string, force: boolean = false): Promise<string> {
  const themeSlug = theme.toLowerCase().replace(/\s+/g, '-');
  const itemSlug = item.toLowerCase().replace(/\s+/g, '-');
  const staticPath = `/themes/${themeSlug}/${itemSlug}.png`;

  const cacheKey = `img_${theme}_${item}`;

  if (!force) {
    // 1. Check if it's already in IndexedDB cache (for custom themes)
    const cached = await get(cacheKey);
    if (cached) return cached;

    // 2. Check if the static asset exists on the server
    try {
      const checkResponse = await fetch(staticPath, { method: 'HEAD' });
      if (checkResponse.ok) {
        return staticPath;
      }
    } catch (e) {
      // Ignore fetch errors and proceed to generation
    }
  }

  // 3. Generate using Gemini (Frontend only)
  console.log(`Generating image for ${theme} - ${item}...`);
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-image",
    contents: {
      parts: [
        {
          text: `A cute, simple, colorful cartoon illustration of a ${item} for a ${theme} memory game, suitable for a 3 year old child, white background, flat design, high contrast.`,
        },
      ],
    },
  });

  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      const base64 = part.inlineData.data;
      const mimeType = part.inlineData.mimeType;
      const dataUrl = `data:${mimeType};base64,${base64}`;

      // Save to IndexedDB for immediate client-side persistence
      await set(cacheKey, dataUrl);

      // 4. "Upload" to server to persist as a static asset for everyone
      try {
        await fetch('/api/save-image', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ theme, item, base64, force }),
        });
      } catch (e) {
        console.warn("Failed to save image to server, but it's cached locally", e);
      }

      return dataUrl;
    }
  }
  
  throw new Error("No image generated");
}

export const DEFAULT_THEMES: Record<string, string[]> = {
  "Animals": ["Lion", "Elephant", "Monkey", "Giraffe", "Zebra", "Panda", "Tiger", "Bear", "Rabbit"],
  "Trees": ["Oak tree", "Pine tree", "Palm tree", "Apple tree", "Cherry blossom", "Baobab", "Maple tree", "Willow tree", "Birch tree"],
  "Planets": ["Earth", "Mars", "Saturn", "Jupiter", "Venus", "Neptune", "Uranus", "Mercury", "Pluto"],
  "Lamp Shades": ["Desk lamp", "Floor lamp", "Chandelier", "Lava lamp", "Paper lantern", "Bedside lamp", "Wall sconce", "Neon sign", "Fairy lights"],
  "Fruits": ["Apple", "Banana", "Orange", "Strawberry", "Grapes", "Watermelon", "Pineapple", "Mango", "Kiwi"],
  "Shoes": ["Sneaker", "Boot", "Sandal", "High heel", "Slipper", "Roller skate", "Ice skate", "Rain boot", "Flip flop"],
};

export async function getCustomThemes(): Promise<Record<string, string[]>> {
  const themes = await get("custom_themes");
  return themes || {};
}

export async function saveCustomTheme(theme: string, items: string[]): Promise<void> {
  const themes = await getCustomThemes();
  themes[theme] = items;
  await set("custom_themes", themes);
}
