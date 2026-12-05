import React from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Lock, Play, Star, Trophy } from 'lucide-react';
import { LEVELS } from '../data/levels';
import type { SaveData } from '../types/game';
import { audioManager } from '../utils/audio';

interface LevelSelectProps {
  saveData: SaveData;
  onSelectLevel: (levelId: number) => void;
  onBack: () => void;
}

export const LevelSelect: React.FC<LevelSelectProps> = ({ saveData, onSelectLevel, onBack }) => {
  return (
    <div className="relative w-full h-full bg-[#120d08] flex flex-col items-center justify-center p-4 sm:p-8 overflow-y-auto">
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: 'radial-gradient(circle at 50% 25%, rgba(200,155,60,0.1) 0%, rgba(12,8,5,0.96) 75%)',
        }}
      />

      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative z-10 w-full max-w-5xl flex flex-col"
      >
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={() => {
              audioManager.playMenuClick();
              onBack();
            }}
            className="bronze-btn px-4 py-2.5 rounded-sm flex items-center gap-2 font-display text-xs tracking-[0.2em] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-[#c89b3c]" />
            BACK
          </button>

          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[0.18em] text-[#f4e8c1]">
            SELECT STUDIO
          </h2>

          <div className="w-24 hidden sm:block" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          {LEVELS.map((level, idx) => {
            const prog = saveData.levels[level.id];
            const unlocked = prog?.unlocked ?? level.id === 1;
            const stars = prog?.stars ?? 0;
            const bestScore = prog?.bestScore ?? 0;

            return (
              <motion.div
                key={level.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.08 }}
                className={`parchment-panel rounded-sm p-5 sm:p-6 flex flex-col justify-between transition-all ${
                  unlocked ? 'hover:border-[#f0c75e]/70' : 'opacity-60 grayscale-[40%]'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="font-mono-tech text-[11px] uppercase tracking-[0.25em] text-[#c89b3c]">
                        {level.subtitle}
                      </span>
                      <h3 className="font-display text-xl sm:text-2xl font-bold text-[#f4e8c1] mt-1">
                        {level.name}
                      </h3>
                    </div>
                    <span
                      className={`px-2.5 py-1 text-[11px] font-mono-tech uppercase tracking-wider rounded-sm border ${
                        level.difficulty === 'Easy'
                          ? 'border-emerald-500/40 text-emerald-300 bg-emerald-950/40'
                          : level.difficulty === 'Medium'
                          ? 'border-amber-500/40 text-amber-300 bg-amber-950/40'
                          : level.difficulty === 'Medium-Hard'
                          ? 'border-orange-500/40 text-orange-300 bg-orange-950/40'
                          : 'border-rose-500/40 text-rose-300 bg-rose-950/40'
                      }`}
                    >
                      {level.difficulty}
                    </span>
                  </div>

                  <p className="mt-3 text-sm sm:text-base text-[#e6d2a2]/80 leading-relaxed">
                    {level.description}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-[#c89b3c]/20 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-1">
                      {[1, 2, 3].map((s) => (
                        <Star
                          key={s}
                          className={`w-4 h-4 ${
                            s <= stars ? 'text-[#f0c75e] fill-[#f0c75e]' : 'text-[#c9ae78]/25'
                          }`}
                        />
                      ))}
                    </div>
                    {bestScore > 0 && (
                      <div className="flex items-center gap-1.5 text-xs font-mono-tech text-[#c9ae78]">
                        <Trophy className="w-3.5 h-3.5 text-[#c89b3c]" />
                        <span>{bestScore.toLocaleString()}</span>
                      </div>
                    )}
                  </div>

                  {unlocked ? (
                    <button
                      onClick={() => {
                        audioManager.playMenuClick();
                        onSelectLevel(level.id);
                      }}
                      className="gold-btn px-5 py-2 rounded-sm font-display text-xs font-bold tracking-[0.2em] flex items-center gap-2 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" />
                      {prog?.completed ? 'REPLAY' : 'START'}
                    </button>
                  ) : (
                    <div className="flex items-center gap-1.5 text-xs font-mono-tech text-[#c9ae78]/60 uppercase tracking-wider">
                      <Lock className="w-3.5 h-3.5" />
                      LOCKED
                    </div>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
};
