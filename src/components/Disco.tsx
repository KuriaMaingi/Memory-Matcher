import { motion } from "motion/react";

export function Disco() {
  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden flex justify-center">
      {/* Light Beams */}
      <motion.div 
        className="absolute -top-10 left-[20%] w-64 h-[150vh] origin-top blur-3xl opacity-60 mix-blend-screen"
        style={{ background: 'linear-gradient(180deg, #ff00ff 0%, transparent 100%)' }}
        animate={{ rotate: [-30, 30, -30] }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div 
        className="absolute -top-10 left-[50%] -translate-x-1/2 w-64 h-[150vh] origin-top blur-3xl opacity-60 mix-blend-screen"
        style={{ background: 'linear-gradient(180deg, #00ffff 0%, transparent 100%)' }}
        animate={{ rotate: [20, -20, 20] }}
        transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div 
        className="absolute -top-10 left-[80%] -translate-x-full w-64 h-[150vh] origin-top blur-3xl opacity-60 mix-blend-screen"
        style={{ background: 'linear-gradient(180deg, #ffff00 0%, transparent 100%)' }}
        animate={{ rotate: [-25, 25, -25] }}
        transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
      />
      
      {/* Disco Ball */}
      <div className="absolute top-[-40px] left-1/2 -translate-x-1/2 w-40 h-40 z-10">
        {/* String */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-1 h-10 bg-gray-500" />
        {/* Ball */}
        <motion.div 
          className="absolute top-10 w-full h-full rounded-full bg-slate-300 shadow-[0_0_60px_rgba(255,255,255,0.5)] border border-slate-400 overflow-hidden"
          animate={{ backgroundPosition: ['0px 0px', '40px 0px'] }}
          transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
          style={{ 
            backgroundImage: 'linear-gradient(45deg, #e2e8f0 25%, transparent 25%, transparent 75%, #e2e8f0 75%, #e2e8f0), linear-gradient(45deg, #e2e8f0 25%, transparent 25%, transparent 75%, #e2e8f0 75%, #e2e8f0)',
            backgroundSize: '20px 20px',
            backgroundPosition: '0 0, 10px 10px',
            backgroundColor: '#cbd5e1'
          }}
        >
          {/* Sparkles on the ball */}
          <motion.div 
            className="absolute inset-0 bg-gradient-to-tr from-transparent via-white to-transparent opacity-50"
            animate={{ opacity: [0.3, 0.8, 0.3] }}
            transition={{ duration: 1, repeat: Infinity }}
          />
        </motion.div>
      </div>
    </div>
  );
}
