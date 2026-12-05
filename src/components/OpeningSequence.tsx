import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { audioManager } from '../utils/audio';

interface OpeningSequenceProps {
  onComplete: () => void;
}

export const OpeningSequence: React.FC<OpeningSequenceProps> = ({ onComplete }) => {
  const [phase, setPhase] = useState<'studio' | 'title' | 'ready'>('studio');
  const [flicker, setFlicker] = useState(1);
  const [magneticPos, setMagneticPos] = useState({ x: 0, y: 0 });
  const btnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const flickerInterval = window.setInterval(() => {
      setFlicker(0.92 + Math.random() * 0.08);
    }, 90);

    const t1 = window.setTimeout(() => setPhase('title'), 1800);
    const t2 = window.setTimeout(() => setPhase('ready'), 3800);

    return () => {
      clearInterval(flickerInterval);
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!btnRef.current) return;
    const rect = btnRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = (e.clientX - cx) * 0.25;
    const dy = (e.clientY - cy) * 0.25;
    setMagneticPos({ x: dx, y: dy });
  };

  const handleMouseLeave = () => {
    setMagneticPos({ x: 0, y: 0 });
  };

  const handleEnter = () => {
    audioManager.init();
    audioManager.playMenuClick();
    audioManager.startMusic();
    onComplete();
  };

  return (
    <div
      className="relative w-full h-full bg-[#090705] overflow-hidden flex items-center justify-center"
      style={{ opacity: flicker }}
    >
      {/* Subtle film grain & vignette */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at center, rgba(200,155,60,0.08) 0%, rgba(10,7,4,0.92) 70%, #050403 100%)',
        }}
      />

      {/* Cinematic Letterbox Bars */}
      <motion.div
        initial={{ height: '50%' }}
        animate={{ height: '10%' }}
        transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
        className="absolute top-0 left-0 right-0 bg-black z-20 border-b border-[#c89b3c]/20"
      />
      <motion.div
        initial={{ height: '50%' }}
        animate={{ height: '10%' }}
        transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
        className="absolute bottom-0 left-0 right-0 bg-black z-20 border-t border-[#c89b3c]/20"
      />

      {/* Skip Intro Button */}
      <button
        onClick={handleEnter}
        className="absolute top-[13%] right-6 z-30 text-xs tracking-[0.25em] uppercase text-[#c9ae78]/70 hover:text-[#f0c75e] transition-colors font-mono-tech cursor-pointer"
      >
        SKIP INTRO
      </button>

      {/* Center Stage */}
      <div className="relative z-10 flex flex-col items-center justify-center text-center px-6 max-w-3xl">
        <AnimatePresence mode="wait">
          {phase === 'studio' && (
            <motion.div
              key="studio"
              initial={{ opacity: 0, scale: 0.92, filter: 'blur(10px)' }}
              animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, scale: 1.06, filter: 'blur(8px)' }}
              transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col items-center"
            >
              <div className="w-16 h-16 mb-5 rounded-full border border-[#c89b3c]/50 flex items-center justify-center shadow-[0_0_30px_rgba(200,155,60,0.25)]">
                <div className="w-8 h-8 border-2 border-[#f0c75e] rotate-45" />
              </div>
              <p className="font-display text-sm sm:text-base tracking-[0.45em] text-[#c89b3c] uppercase">
                A ZERO MERCY CREATION
              </p>
            </motion.div>
          )}

          {(phase === 'title' || phase === 'ready') && (
            <motion.div
              key="title"
              initial={{ opacity: 0, scale: 0.88, filter: 'blur(14px)' }}
              animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
              transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col items-center"
            >
              <p className="font-display text-xs sm:text-sm tracking-[0.4em] text-[#c9ae78]/80 uppercase mb-4">
                A ZERO MERCY CREATION
              </p>
              <h1 className="font-display text-4xl sm:text-6xl md:text-7xl font-black tracking-[0.12em] text-transparent bg-clip-text bg-gradient-to-b from-[#f4e8c1] via-[#c89b3c] to-[#8c6239] drop-shadow-[0_4px_24px_rgba(200,155,60,0.35)]">
                CALLIGRAPHY
                <br />
                CENTRIFUGE
              </h1>
              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5, duration: 0.8 }}
                className="mt-5 text-base sm:text-xl italic text-[#e6d2a2]/85 tracking-wide"
              >
                Spin the density drums. Separate the ores. Master the ink.
              </motion.p>

              {phase === 'ready' && (
                <motion.div
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                  className="mt-10"
                >
                  <button
                    ref={btnRef}
                    onMouseMove={handleMouseMove}
                    onMouseLeave={handleMouseLeave}
                    onClick={handleEnter}
                    style={{
                      transform: `translate(${magneticPos.x}px, ${magneticPos.y}px)`,
                    }}
                    className="gold-btn font-display font-bold text-base sm:text-lg tracking-[0.3em] px-10 py-4 rounded-sm uppercase cursor-pointer"
                  >
                    PLAY
                  </button>
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
