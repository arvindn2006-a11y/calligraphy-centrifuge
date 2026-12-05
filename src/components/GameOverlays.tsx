import React from 'react';
import { motion } from 'framer-motion';
import { Play, RotateCcw, Home, Layers, Star, ArrowRight, AlertOctagon } from 'lucide-react';
import type { LevelResult } from '../types/game';
import { ORE_SPECS } from '../data/levels';
import { audioManager } from '../utils/audio';

interface PauseOverlayProps {
  levelName: string;
  onResume: () => void;
  onRestart: () => void;
  onLevelSelect: () => void;
  onMainMenu: () => void;
}

export const PauseOverlay: React.FC<PauseOverlayProps> = ({
  levelName,
  onResume,
  onRestart,
  onLevelSelect,
  onMainMenu,
}) => {
  const wrap = (fn: () => void) => () => {
    audioManager.playMenuClick();
    fn();
  };

  return (
    <div className="fixed inset-0 z-40 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        className="parchment-panel rounded-sm max-w-sm w-full p-7 text-center"
      >
        <p className="font-mono-tech text-xs tracking-[0.25em] text-[#c89b3c] uppercase">PAUSED</p>
        <h2 className="font-display text-2xl font-bold text-[#f4e8c1] mt-1 mb-6">{levelName}</h2>

        <div className="flex flex-col gap-3">
          <button
            onClick={wrap(onResume)}
            className="gold-btn py-3 rounded-sm font-display font-bold tracking-[0.2em] text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <Play className="w-4 h-4" /> RESUME
          </button>
          <button
            onClick={wrap(onRestart)}
            className="bronze-btn py-3 rounded-sm font-display font-semibold tracking-[0.18em] text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 text-[#c89b3c]" /> RESTART
          </button>
          <button
            onClick={wrap(onLevelSelect)}
            className="bronze-btn py-3 rounded-sm font-display font-semibold tracking-[0.18em] text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <Layers className="w-4 h-4 text-[#c89b3c]" /> LEVEL SELECT
          </button>
          <button
            onClick={wrap(onMainMenu)}
            className="bronze-btn py-3 rounded-sm font-display font-semibold tracking-[0.18em] text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <Home className="w-4 h-4 text-[#c89b3c]" /> MAIN MENU
          </button>
        </div>
      </motion.div>
    </div>
  );
};

interface ResultOverlayProps {
  result: LevelResult;
  hasNextLevel: boolean;
  onNextLevel: () => void;
  onReplay: () => void;
  onMainMenu: () => void;
}

export const ResultOverlay: React.FC<ResultOverlayProps> = ({
  result,
  hasNextLevel,
  onNextLevel,
  onReplay,
  onMainMenu,
}) => {
  const wrap = (fn: () => void) => () => {
    audioManager.playMenuClick();
    fn();
  };

  return (
    <div className="fixed inset-0 z-40 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        className="parchment-panel rounded-sm max-w-md w-full p-6 sm:p-8 text-center"
      >
        {result.won ? (
          <>
            <p className="font-mono-tech text-xs tracking-[0.3em] text-[#f0c75e] uppercase">
              {result.levelId === 4 ? 'GRAND LABORATORY MASTERED' : 'LEVEL COMPLETED'}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#f4e8c1] mt-1">
              {result.levelName}
            </h2>

            {/* Stars */}
            <div className="flex items-center justify-center gap-3 my-5">
              {[1, 2, 3].map((s) => (
                <Star
                  key={s}
                  className={`w-8 h-8 ${
                    s <= result.stars ? 'text-[#f0c75e] fill-[#f0c75e] drop-shadow-[0_0_10px_rgba(240,199,94,0.6)]' : 'text-[#c9ae78]/25'
                  }`}
                />
              ))}
            </div>
          </>
        ) : (
          <>
            <AlertOctagon className="w-10 h-10 text-rose-400 mx-auto mb-2" />
            <p className="font-mono-tech text-xs tracking-[0.3em] text-rose-400 uppercase">
              MACHINE FAILURE
            </p>
            <h2 className="font-display text-2xl font-bold text-[#f4e8c1] mt-1">
              {result.levelName}
            </h2>
            <p className="mt-2 text-sm text-rose-200/90">{result.reason}</p>
          </>
        )}

        {/* Stats */}
        <div className="mt-5 bg-black/40 border border-[#c89b3c]/25 rounded-sm p-4 space-y-2 font-mono-tech text-xs">
          <div className="flex justify-between">
            <span className="text-[#c9ae78]">FINAL SCORE</span>
            <span className="text-[#f0c75e] font-bold">
              {result.score.toLocaleString()} {result.isNewBest && '(NEW BEST!)'}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#c9ae78]">ACCURACY</span>
            <span className="text-[#f4e8c1]">{result.accuracy}%</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#c9ae78]">BATTERY REMAINING</span>
            <span className="text-[#f4e8c1]">{result.batteryRemaining}%</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#c9ae78]">TIME TAKEN</span>
            <span className="text-[#f4e8c1]">{result.timeTaken}s</span>
          </div>
        </div>

        {/* Ore Summary */}
        {result.won && (
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {result.collectedSummary.map((item, idx) => (
              <div
                key={idx}
                className="px-2.5 py-1 rounded bg-black/40 border border-[#c89b3c]/20 font-mono-tech text-[11px] text-[#e6d2a2]"
              >
                {ORE_SPECS[item.type].label}: {item.collected}/{item.target}
              </div>
            ))}
          </div>
        )}

        {/* Buttons */}
        <div className="mt-6 flex flex-col gap-2.5">
          {result.won && hasNextLevel && (
            <button
              onClick={wrap(onNextLevel)}
              className="gold-btn py-3 rounded-sm font-display font-bold tracking-[0.2em] text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              NEXT LEVEL <ArrowRight className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={wrap(onReplay)}
            className={`${result.won && hasNextLevel ? 'bronze-btn' : 'gold-btn'} py-3 rounded-sm font-display font-bold tracking-[0.2em] text-sm flex items-center justify-center gap-2 cursor-pointer`}
          >
            <RotateCcw className="w-4 h-4" /> {result.won ? 'REPLAY' : 'RETRY'}
          </button>
          <button
            onClick={wrap(onMainMenu)}
            className="bronze-btn py-3 rounded-sm font-display font-semibold tracking-[0.18em] text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <Home className="w-4 h-4 text-[#c89b3c]" /> MAIN MENU
          </button>
        </div>
      </motion.div>
    </div>
  );
};
