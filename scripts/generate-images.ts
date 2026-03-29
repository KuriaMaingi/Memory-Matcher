import { GoogleGenAI } from "@google/genai";
import fs from "fs";
import path from "path";

// Ensure we have the API key
const apiKey = process.env.GEMINI_API_KEY || "MY_GEMINI_API_KEY";

const ai = new GoogleGenAI({ apiKey });

const DEFAULT_THEMES = {
  "Animals": ["Lion", "Elephant", "Monkey", "Giraffe", "Zebra", "Panda", "Tiger", "Bear", "Rabbit"],
  "Trees": ["Oak tree", "Pine tree", "Palm tree", "Apple tree", "Cherry blossom", "Baobab", "Maple tree", "Willow tree", "Birch tree"],
  "Planets": ["Earth", "Mars", "Saturn", "Jupiter", "Venus", "Neptune", "Uranus", "Mercury", "Pluto"],
  "Lamp Shades": ["Desk lamp", "Floor lamp", "Chandelier", "Lava lamp", "Paper lantern", "Bedside lamp", "Wall sconce", "Neon sign", "Fairy lights"],
  "Fruits": ["Apple", "Banana", "Orange", "Strawberry", "Grapes", "Watermelon", "Pineapple", "Mango", "Kiwi"],
  "Shoes": ["Sneaker", "Boot", "Sandal", "High heel", "Slipper", "Roller skate", "Ice skate", "Rain boot", "Flip flop"],
};

async function generate() {
  const tasks: (() => Promise<void>)[] = [];
  
  for (const [theme, items] of Object.entries(DEFAULT_THEMES)) {
    const dir = path.join(process.cwd(), "public", "themes", theme.toLowerCase().replace(/\s+/g, '-'));
    fs.mkdirSync(dir, { recursive: true });

    for (const item of items) {
      const filename = item.toLowerCase().replace(/\s+/g, '-') + '.png';
      const filepath = path.join(dir, filename);

      if (fs.existsSync(filepath)) {
        console.log(`Skipping ${filepath}`);
        continue;
      }

      tasks.push(async () => {
        console.log(`Generating ${theme} - ${item}...`);
        try {
          const response = await ai.models.generateContent({
            model: "gemini-2.5-flash-image",
            contents: {
              parts: [{ text: `A cute, simple, colorful cartoon illustration of a ${item} for a ${theme} memory game, suitable for a 3 year old child, white background, flat design, high contrast.` }]
            }
          });
          const base64 = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
          if (base64) {
            fs.writeFileSync(filepath, Buffer.from(base64, 'base64'));
            console.log(`Saved ${filepath}`);
          }
        } catch (e) {
          console.error(`Error generating ${item}:`, e);
        }
      });
    }
  }

  console.log(`Total images to generate: ${tasks.length}`);
  
  // Run in batches of 5 to avoid rate limits
  for (let i = 0; i < tasks.length; i += 5) {
    console.log(`Batch ${Math.floor(i/5) + 1}/${Math.ceil(tasks.length/5)}`);
    await Promise.all(tasks.slice(i, i + 5).map(t => t()));
    await new Promise(r => setTimeout(r, 1000));
  }
  console.log("Done!");
}

generate().catch(console.error);
