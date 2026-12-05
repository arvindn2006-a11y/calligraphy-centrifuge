import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { audioManager } from '../utils/audio';

interface UniversalOpeningSequenceProps {
  gameTitle: string;
  onDone: () => void;
}

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const UniversalOpeningSequence: React.FC<UniversalOpeningSequenceProps> = ({
  gameTitle,
  onDone,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [stage, setStage] = useState<number>(0);
  const [flicker, setFlicker] = useState<number>(1);
  const [exiting, setExiting] = useState<boolean>(false);
  const [magnetic, setMagnetic] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const doneCalledRef = useRef<boolean>(false);

  const finishIntro = () => {
    if (doneCalledRef.current) return;
    doneCalledRef.current = true;
    audioManager.init();
    audioManager.playMenuClick();
    audioManager.startMusic();
    setExiting(true);
    window.setTimeout(() => {
      onDone();
    }, 450);
  };

  useEffect(() => {
    if (prefersReducedMotion) {
      setStage(6);
      return;
    }

    const flickerId = window.setInterval(() => {
      setFlicker(0.9 + Math.random() * 0.1);
    }, 85);

    const timers = [
      window.setTimeout(() => setStage(1), 300),
      window.setTimeout(() => setStage(2), 1900),
      window.setTimeout(() => setStage(3), 2700),
      window.setTimeout(() => setStage(4), 3400),
      window.setTimeout(() => setStage(5), 4300),
      window.setTimeout(() => setStage(6), 5000),
    ];

    return () => {
      clearInterval(flickerId);
      timers.forEach((t) => clearTimeout(t));
    };
  }, [prefersReducedMotion]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter') {
        finishIntro();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!btnRef.current) return;
    const rect = btnRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    setMagnetic({ x: (e.clientX - cx) * 0.25, y: (e.clientY - cy) * 0.25 });
  };

  return (
    <motion.div
      initial={{ opacity: 1 }}
      animate={{ opacity: exiting ? 0 : flicker }}
      transition={{ duration: 0.45, ease: EASE }}
      className="fixed inset-0 z-50 bg-black overflow-hidden flex items-center justify-center select-none"
    >
      {/* Crimson radial lighting + dark radial vignette */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(165, 22, 32, 0.24) 0%, rgba(45, 8, 12, 0.55) 42%, rgba(0, 0, 0, 0.96) 80%)',
        }}
      />

      {/* Top and Bottom Letterbox Bars */}
      <motion.div
        initial={{ height: '50%' }}
        animate={{ height: stage >= 1 ? '10%' : '50%' }}
        transition={{ duration: 1.2, ease: EASE }}
        className="absolute top-0 left-0 right-0 bg-black z-20 border-b border-red-900/30"
      />
      <motion.div
        initial={{ height: '50%' }}
        animate={{ height: stage >= 1 ? '10%' : '50%' }}
        transition={{ duration: 1.2, ease: EASE }}
        className="absolute bottom-0 left-0 right-0 bg-black z-20 border-t border-red-900/30"
      />

      {/* SKIP INTRO */}
      <button
        onClick={finishIntro}
        className="absolute top-[13%] right-6 z-30 text-xs tracking-[0.25em] uppercase text-neutral-400 hover:text-red-400 transition-colors font-mono-tech cursor-pointer"
      >
        SKIP INTRO
      </button>

      {/* Center Stage */}
      <div className="relative z-10 flex flex-col items-center justify-center text-center px-6 max-w-4xl">
        <AnimatePresence mode="wait">
          {stage >= 1 && stage < 2 && (
            <motion.div
              key="branding"
              initial={{ opacity: 0, scale: 0.92, filter: 'blur(10px)' }}
              animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, scale: 1.05, filter: 'blur(8px)' }}
              transition={{ duration: 0.9, ease: EASE }}
              className="flex flex-col items-center"
            >
              <img
                src="/zero-mercy-logo.png"
                alt="Zero Mercy Creation"
                className="w-52 sm:w-64 h-auto mb-4 drop-shadow-[0_0_24px_rgba(220,38,38,0.45)]"
              />
              <p className="font-display text-xs sm:text-sm tracking-[0.45em] text-red-500 uppercase">
                A ZERO MERCY CREATION
              </p>
            </motion.div>
          )}

          {stage >= 2 && (
            <motion.div
              key="title-stage"
              initial={{ opacity: 0, scale: 0.9, filter: 'blur(14px)' }}
              animate={{
                opacity: 1,
                scale: 1,
                filter: 'blur(0px)',
                y: stage >= 4 ? -12 : 0,
              }}
              transition={{ duration: 1.0, ease: EASE }}
              className="flex flex-col items-center"
            >
              <p className="font-display text-[11px] sm:text-xs tracking-[0.42em] text-red-500/90 uppercase mb-3">
                A ZERO MERCY CREATION
              </p>

              <motion.h1
                initial={{ letterSpacing: '0.35em' }}
                animate={{ letterSpacing: stage >= 3 ? '0.14em' : '0.28em' }}
                transition={{ duration: 1.1, ease: EASE }}
                className="font-display text-3xl sm:text-5xl md:text-7xl font-black text-white drop-shadow-[0_0_28px_rgba(220,38,38,0.5)] uppercase"
              >
                {gameTitle}
              </motion.h1>

              {stage >= 5 && (
                <motion.p
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.7, ease: EASE }}
                  className="mt-4 text-sm sm:text-lg tracking-[0.22em] text-neutral-300 uppercase font-mono-tech"
                >
                  AN IMMERSIVE GAMING EXPERIENCE
                </motion.p>
              )}

              {stage >= 6 && (
                <motion.div
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, ease: EASE }}
                  className="mt-10"
                >
                  <button
                    ref={btnRef}
                    onMouseMove={handleMouseMove}
                    onMouseLeave={() => setMagnetic({ x: 0, y: 0 })}
                    onClick={finishIntro}
                    style={{
                      transform: `translate(${magnetic.x}px, ${magnetic.y}px)`,
                    }}
                    className="px-10 py-4 bg-gradient-to-r from-red-700 via-red-600 to-red-700 hover:from-red-600 hover:to-red-500 text-white font-display font-bold text-base sm:text-lg tracking-[0.3em] uppercase rounded-sm border border-red-400/60 shadow-[0_0_30px_rgba(220,38,38,0.45)] transition-shadow cursor-pointer"
                  >
                    PLAY
                  </button>
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
};
