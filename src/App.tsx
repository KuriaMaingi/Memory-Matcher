import { useEffect, useState, useCallback } from "react";
import confetti from "canvas-confetti";
import { Loader2, RefreshCw, Shuffle, Trophy, Volume2, VolumeX, Moon, Sun, Sparkles } from "lucide-react";
import { motion } from "motion/react";
import { Card } from "./components/Card";
import { ThemeCreator } from "./components/ThemeCreator";
import { Disco } from "./components/Disco";
import { DEFAULT_THEMES, generateImage, getCustomThemes } from "./lib/ai";
import { sounds } from "./lib/sounds";

interface GameCard {
  id: string;
  item: string;
  image: string;
  isFlipped: boolean;
  isMatched: boolean;
}

type Difficulty = 'easy' | 'medium' | 'hard';

export default function App() {
  const [themes, setThemes] = useState<Record<string, string[]>>(DEFAULT_THEMES);
  const [selectedTheme, setSelectedTheme] = useState<string>("Animals");
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [isMuted, setIsMuted] = useState(true);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isDiscoMode, setIsDiscoMode] = useState(false);
  
  const [cards, setCards] = useState<GameCard[]>([]);
  const [flippedIndices, setFlippedIndices] = useState<number[]>([]);
  const [isLocked, setIsLocked] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isGeneratingAll, setIsGeneratingAll] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [hasWon, setHasWon] = useState(false);

  // Load custom themes on mount
  useEffect(() => {
    getCustomThemes().then((custom) => {
      if (Object.keys(custom).length > 0) {
        setThemes((prev) => ({ ...prev, ...custom }));
      }
    });
  }, []);

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
      setIsDiscoMode(false);
    }
  }, [isDarkMode]);

  useEffect(() => {
    sounds.setDiscoMode(isDiscoMode);
  }, [isDiscoMode]);

  const toggleMute = () => {
    const newMuted = !isMuted;
    setIsMuted(newMuted);
    sounds.setMuted(newMuted);
  };

  const generateAllImages = async (forceRegenerate: boolean = false) => {
    setIsLoading(true);
    setIsGeneratingAll(true);
    setLoadingProgress(0);
    
    try {
      const allItems: {theme: string, item: string}[] = [];
      for (const [theme, items] of Object.entries(DEFAULT_THEMES)) {
        for (const item of items) {
          allItems.push({ theme, item });
        }
      }

      let loadedCount = 0;
      for (const { theme, item } of allItems) {
        try {
          if (!forceRegenerate) {
            const themeSlug = theme.toLowerCase().replace(/\s+/g, '-');
            const itemSlug = item.toLowerCase().replace(/\s+/g, '-');
            const staticPath = `/themes/${themeSlug}/${itemSlug}.png`;
            try {
              const checkResponse = await fetch(staticPath, { method: 'HEAD' });
              if (checkResponse.ok) {
                loadedCount++;
                setLoadingProgress(Math.round((loadedCount / allItems.length) * 100));
                continue; // Skip generation, already exists on server
              }
            } catch (e) {
              // Ignore fetch errors and proceed to generation
            }
          }

          await generateImage(theme, item, true); 
          // Small delay to avoid rate limits
          await new Promise(resolve => setTimeout(resolve, 1500));
        } catch (e) {
          console.error(`Failed to generate ${item} for ${theme}`, e);
        }
        loadedCount++;
        setLoadingProgress(Math.round((loadedCount / allItems.length) * 100));
      }
      
      // Restart game to show new images
      startGame(selectedTheme, difficulty);
    } catch (e) {
      console.error("Failed to generate all", e);
      setIsLoading(false);
    } finally {
      setIsGeneratingAll(false);
    }
  };

  const startGame = useCallback(async (themeName: string, diff: Difficulty) => {
    setIsLoading(true);
    setLoadingProgress(0);
    setHasWon(false);
    setFlippedIndices([]);
    setCards([]);

    const items = themes[themeName];
    const pairsCount = diff === 'easy' ? 3 : diff === 'medium' ? 6 : 9;
    
    if (!items || items.length < pairsCount) {
      setIsLoading(false);
      return;
    }

    try {
      // Generate/Load images in parallel but track progress
      const loadedImages: Record<string, string> = {};
      let loadedCount = 0;
      const selectedItems = items.slice(0, pairsCount);

      await Promise.all(
        selectedItems.map(async (item) => {
          try {
            const img = await generateImage(themeName, item);
            loadedImages[item] = img;
          } catch (e) {
            console.error(`Failed to load image for ${item}`, e);
            loadedImages[item] = ""; // Fallback empty
          } finally {
            loadedCount++;
            setLoadingProgress(Math.round((loadedCount / pairsCount) * 100));
          }
        })
      );

      // Create pairs and shuffle
      const gameItems = [...selectedItems, ...selectedItems];
      // Fisher-Yates shuffle
      for (let i = gameItems.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [gameItems[i], gameItems[j]] = [gameItems[j], gameItems[i]];
      }

      const newCards: GameCard[] = gameItems.map((item) => ({
        id: Math.random().toString(36).substring(2, 9),
        item,
        image: loadedImages[item],
        isFlipped: false,
        isMatched: false,
      }));

      setCards(newCards);
    } catch (e) {
      console.error("Failed to start game", e);
    } finally {
      setIsLoading(false);
    }
  }, [themes]);

  // Start initial game
  useEffect(() => {
    startGame(selectedTheme, difficulty);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedTheme, difficulty]);

  const handleCardClick = (index: number) => {
    if (isLocked || cards[index].isFlipped || cards[index].isMatched) return;

    const newCards = cards.map((c, i) => 
      i === index ? { ...c, isFlipped: true } : c
    );
    setCards(newCards);

    const newFlippedIndices = [...flippedIndices, index];
    setFlippedIndices(newFlippedIndices);

    if (newFlippedIndices.length === 2) {
      setIsLocked(true);
      const [firstIndex, secondIndex] = newFlippedIndices;

      if (newCards[firstIndex].item === newCards[secondIndex].item) {
        // Match!
        sounds.playMatch();
        setTimeout(() => {
          setCards(prev => prev.map((c, i) => 
            i === firstIndex || i === secondIndex ? { ...c, isMatched: true } : c
          ));
          setFlippedIndices([]);
          setIsLocked(false);

          // Check win condition
          setCards(currentCards => {
            const matchedCards = currentCards.map((c, i) => 
              i === firstIndex || i === secondIndex ? { ...c, isMatched: true } : c
            );
            if (matchedCards.every((c) => c.isMatched)) {
              setHasWon(true);
              sounds.playWin();
              
              // Continuous confetti
              const duration = 3000;
              const end = Date.now() + duration;

              const frame = () => {
                confetti({
                  particleCount: 5,
                  angle: 60,
                  spread: 55,
                  origin: { x: 0 },
                  colors: ['#FFC107', '#FF4081', '#00BCD4', '#4CAF50']
                });
                confetti({
                  particleCount: 5,
                  angle: 120,
                  spread: 55,
                  origin: { x: 1 },
                  colors: ['#FFC107', '#FF4081', '#00BCD4', '#4CAF50']
                });

                if (Date.now() < end) {
                  requestAnimationFrame(frame);
                }
              };
              frame();
            }
            return matchedCards;
          });
        }, 500);
      } else {
        // No match
        sounds.playMismatch();
        setTimeout(() => {
          setCards(prev => prev.map((c, i) => 
            i === firstIndex || i === secondIndex ? { ...c, isFlipped: false } : c
          ));
          setFlippedIndices([]);
          setIsLocked(false);
        }, 1000);
      }
    }
  };

  const handleRandomTheme = () => {
    const themeNames = Object.keys(themes);
    const randomTheme = themeNames[Math.floor(Math.random() * themeNames.length)];
    setSelectedTheme(randomTheme);
  };

  const handleThemeCreated = (newTheme: string) => {
    getCustomThemes().then((custom) => {
      setThemes((prev) => ({ ...prev, ...custom }));
      setSelectedTheme(newTheme);
    });
  };

  const gridColsClass = 
    difficulty === 'easy' ? 'grid-cols-3 md:grid-cols-3' :
    difficulty === 'medium' ? 'grid-cols-3 md:grid-cols-4' :
    'grid-cols-4 md:grid-cols-6';

  return (
    <div className="min-h-screen bg-sky-100 dark:bg-slate-900 font-sans text-gray-800 dark:text-gray-100 pb-12 transition-colors duration-500">
      {isDiscoMode && <Disco />}
      
      {/* Header */}
      <header className="bg-white dark:bg-slate-800 shadow-sm py-4 px-6 mb-8 rounded-b-3xl transition-colors duration-500 relative z-20">
        <div className="max-w-4xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <h1 className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-purple-500 to-pink-500 dark:from-purple-400 dark:to-pink-400">
            Memory Match!
          </h1>
          
          <div className="flex flex-wrap items-center justify-center gap-3 w-full md:w-auto">
            <select
              value={selectedTheme}
              onChange={(e) => setSelectedTheme(e.target.value)}
              className="flex-1 md:w-40 px-4 py-2 rounded-full border-2 border-sky-300 dark:border-sky-600 bg-white dark:bg-slate-700 font-bold text-sky-700 dark:text-sky-300 focus:outline-none focus:border-sky-500 dark:focus:border-sky-400 cursor-pointer transition-colors"
              disabled={isLoading}
            >
              {Object.keys(themes).map((theme) => (
                <option key={theme} value={theme}>
                  {theme}
                </option>
              ))}
            </select>

            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as Difficulty)}
              className="flex-1 md:w-32 px-4 py-2 rounded-full border-2 border-purple-300 dark:border-purple-600 bg-white dark:bg-slate-700 font-bold text-purple-700 dark:text-purple-300 focus:outline-none focus:border-purple-500 dark:focus:border-purple-400 cursor-pointer transition-colors"
              disabled={isLoading}
            >
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
            
            <button
              onClick={handleRandomTheme}
              disabled={isLoading}
              className="p-2 rounded-full bg-sky-200 dark:bg-sky-900/50 text-sky-700 dark:text-sky-300 hover:bg-sky-300 dark:hover:bg-sky-800 transition-colors disabled:opacity-50"
              title="Random Theme"
            >
              <Shuffle className="w-6 h-6" />
            </button>
            
            <button
              onClick={() => startGame(selectedTheme, difficulty)}
              disabled={isLoading}
              className="p-2 rounded-full bg-green-200 dark:bg-green-900/50 text-green-700 dark:text-green-300 hover:bg-green-300 dark:hover:bg-green-800 transition-colors disabled:opacity-50"
              title="Restart Game"
            >
              <RefreshCw className="w-6 h-6" />
            </button>

            <button
              onClick={toggleMute}
              className="p-2 rounded-full bg-pink-200 dark:bg-pink-900/50 text-pink-700 dark:text-pink-300 hover:bg-pink-300 dark:hover:bg-pink-800 transition-colors"
              title={isMuted ? "Unmute Sound" : "Mute Sound"}
            >
              {isMuted ? <VolumeX className="w-6 h-6" /> : <Volume2 className="w-6 h-6" />}
            </button>

            <div className="w-px h-8 bg-gray-300 dark:bg-slate-600 mx-1 hidden md:block"></div>

            <button
              onClick={() => setIsDarkMode(!isDarkMode)}
              className="p-2 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors"
              title={isDarkMode ? "Light Mode" : "Night Mode"}
            >
              {isDarkMode ? <Sun className="w-6 h-6" /> : <Moon className="w-6 h-6" />}
            </button>

            {isDarkMode && (
              <button
                onClick={() => setIsDiscoMode(!isDiscoMode)}
                className={`p-2 rounded-full transition-colors ${isDiscoMode ? 'bg-yellow-400 text-yellow-900 hover:bg-yellow-500' : 'bg-slate-700 text-yellow-400 hover:bg-slate-600'}`}
                title="Disco Mode"
              >
                <Sparkles className="w-6 h-6" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 relative z-10">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <Loader2 className="w-16 h-16 text-purple-500 dark:text-purple-400 animate-spin mb-4" />
            <h2 className="text-2xl font-bold text-purple-700 dark:text-purple-300 mb-2">
              {isGeneratingAll ? "Generating all images..." : "Drawing your cards..."}
            </h2>
            <div className="w-64 h-4 bg-purple-200 dark:bg-purple-900/50 rounded-full overflow-hidden">
              <div 
                className="h-full bg-purple-500 dark:bg-purple-400 transition-all duration-300 ease-out"
                style={{ width: `${loadingProgress}%` }}
              />
            </div>
          </div>
        ) : (
          <>
            {hasWon && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
                <motion.div 
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="bg-white dark:bg-slate-800 p-8 rounded-3xl shadow-2xl text-center max-w-sm mx-4 border-4 border-yellow-400 dark:border-yellow-500"
                >
                  <Trophy className="w-24 h-24 text-yellow-500 mx-auto mb-4 animate-bounce" />
                  <h2 className="text-4xl font-extrabold text-purple-600 dark:text-purple-400 mb-4">You Won!</h2>
                  <p className="text-lg text-gray-600 dark:text-gray-300 mb-8 font-medium">Great job matching all the cards!</p>
                  <button 
                    onClick={() => startGame(selectedTheme, difficulty)}
                    className="bg-green-500 hover:bg-green-600 text-white px-8 py-3 rounded-full font-bold text-xl w-full transition-transform hover:scale-105 shadow-lg"
                  >
                    Play Again
                  </button>
                </motion.div>
              </div>
            )}

            <div className={`grid ${gridColsClass} gap-3 md:gap-6`}>
              {cards.map((card, index) => (
                <Card
                  key={card.id}
                  id={index}
                  image={card.image}
                  isFlipped={card.isFlipped}
                  isMatched={card.isMatched}
                  onClick={() => handleCardClick(index)}
                />
              ))}
            </div>

            <div className="mt-16 pt-8 border-t-2 border-sky-200 dark:border-slate-700 flex flex-col gap-8">
              <ThemeCreator onThemeCreated={handleThemeCreated} />
              
              <div className="bg-white dark:bg-slate-800 p-6 rounded-3xl shadow-sm border-2 border-sky-100 dark:border-slate-700 text-center">
                <h3 className="text-xl font-bold text-sky-800 dark:text-sky-200 mb-2">Admin Tools</h3>
                <p className="text-gray-600 dark:text-gray-400 mb-4 text-sm">
                  Generate default theme images and save them to the server. This may take a few minutes.
                </p>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                  <button
                    onClick={() => generateAllImages(false)}
                    disabled={isLoading}
                    className="px-6 py-2 bg-sky-500 hover:bg-sky-600 text-white font-bold rounded-full transition-colors disabled:opacity-50"
                  >
                    Smart Generate (Missing Only)
                  </button>
                  <button
                    onClick={() => generateAllImages(true)}
                    disabled={isLoading}
                    className="px-6 py-2 bg-red-500 hover:bg-red-600 text-white font-bold rounded-full transition-colors disabled:opacity-50"
                  >
                    Force Regenerate All
                  </button>
                </div>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
