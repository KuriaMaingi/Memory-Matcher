import { useState } from "react";
import { Loader2, Wand2 } from "lucide-react";
import { generateThemeItems, saveCustomTheme } from "../lib/ai";

interface ThemeCreatorProps {
  onThemeCreated: (theme: string) => void;
}

export function ThemeCreator({ onThemeCreated }: ThemeCreatorProps) {
  const [themeName, setThemeName] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState("");

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!themeName.trim()) return;

    setIsGenerating(true);
    setError("");

    try {
      const items = await generateThemeItems(themeName);
      if (items.length < 9) {
        throw new Error("Could not generate enough items for this theme.");
      }
      await saveCustomTheme(themeName, items);
      onThemeCreated(themeName);
      setThemeName("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create theme");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <form onSubmit={handleCreate} className="flex flex-col gap-2 w-full max-w-sm mx-auto mt-8">
      <h3 className="text-lg font-bold text-gray-800 text-center">Create a New Theme!</h3>
      <div className="flex gap-2">
        <input
          type="text"
          value={themeName}
          onChange={(e) => setThemeName(e.target.value)}
          placeholder="e.g. Dinosaurs, Cars..."
          className="flex-1 px-4 py-2 rounded-full border-2 border-purple-300 focus:outline-none focus:border-purple-500 text-gray-800"
          disabled={isGenerating}
        />
        <button
          type="submit"
          disabled={isGenerating || !themeName.trim()}
          className="bg-purple-500 hover:bg-purple-600 text-white px-4 py-2 rounded-full font-bold flex items-center gap-2 disabled:opacity-50 transition-colors"
        >
          {isGenerating ? <Loader2 className="w-5 h-5 animate-spin" /> : <Wand2 className="w-5 h-5" />}
          <span>Make It!</span>
        </button>
      </div>
      {error && <p className="text-red-500 text-sm text-center">{error}</p>}
    </form>
  );
}
