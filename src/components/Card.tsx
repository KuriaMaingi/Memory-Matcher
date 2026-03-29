import { motion } from "motion/react";
import { cn } from "../lib/utils";

interface CardProps {
  id: number;
  image: string;
  isFlipped: boolean;
  isMatched: boolean;
  onClick: () => void;
}

export function Card({ id, image, isFlipped, isMatched, onClick }: CardProps) {
  return (
    <div
      className={cn(
        "relative w-full aspect-square cursor-pointer [perspective:1000px]",
        isMatched && "opacity-80"
      )}
      onClick={() => !isFlipped && !isMatched && onClick()}
    >
      <motion.div
        className="w-full h-full relative [transform-style:preserve-3d]"
        initial={false}
        animate={{ rotateY: isFlipped || isMatched ? 180 : 0 }}
        transition={{ duration: 0.4, type: "spring", stiffness: 260, damping: 20 }}
      >
        {/* Front (Face Down) */}
        <div className="absolute inset-0 [backface-visibility:hidden] bg-gradient-to-br from-blue-400 to-purple-500 rounded-2xl shadow-lg border-4 border-white/20 flex items-center justify-center">
          <div className="w-12 h-12 rounded-full bg-white/20" />
        </div>

        {/* Back (Face Up) */}
        <div className="absolute inset-0 [backface-visibility:hidden] bg-white rounded-2xl shadow-xl border-4 border-blue-200 overflow-hidden flex items-center justify-center p-2 [transform:rotateY(180deg)]">
          {image ? (
            <img src={image} alt="Card" className="w-full h-full object-contain" referrerPolicy="no-referrer" />
          ) : (
            <div className="w-full h-full bg-gray-100 animate-pulse rounded-xl" />
          )}
        </div>
      </motion.div>
    </div>
  );
}
