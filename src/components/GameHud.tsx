import React from 'react';
import {
  Pause,
  RotateCcw,
  Zap,
  Droplets,
  RotateCw,
  Minus,
  Plus,
  AlertTriangle,
  Crosshair,
} from 'lucide-react';
import type { HudSnapshot } from '../types/game';
import { audioManager } from '../utils/audio';

interface GameHudProps {
  hud: HudSnapshot;
  onPause: () => void;
  onRestart: () => void;
  onAdjustSpeed: (delta: number) => void;
  onSetDirection: (dir: 1 | -1) => void;
  onDash: () => void;
  onCleanup: () => void;
  onTogglePrecision: (active: boolean) => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  onPause,
  onRestart,
  onAdjustSpeed,
  onSetDirection,
  onDash,
  onCleanup,
  onTogglePrecision,
}) => {
  const rotPct = Math.round((hud.rotationBattery / hud.rotationBatteryMax) * 100);
  const dashPct = Math.round((hud.dashBattery / hud.dashBatteryMax) * 100);

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-5">
      {/* Top Bar */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        {/* Left: Level & Progress */}
        <div className="pointer-events-auto parchment-panel px-4 py-2.5 rounded-sm flex items-center gap-4">
          <div>
            <div className="font-display text-sm sm:text-base font-bold text-[#f4e8c1] tracking-wider">
              {hud.levelName}
            </div>
            <div className="font-mono-tech text-xs text-[#c9ae78] flex items-center gap-3 mt-0.5">
              <span>
                ORES: <strong className="text-[#f0c75e]">{hud.collectedTotal}/{hud.targetTotal}</strong>
              </span>
              {hud.timeRemaining > 0 ? (
                <span className={hud.timeRemaining <= 20 ? 'text-rose-400 font-bold' : ''}>
                  TIME: {hud.timeRemaining}s
                </span>
              ) : (
                <span>TIME: {hud.timeElapsed}s</span>
              )}
            </div>
          </div>
        </div>

        {/* Center: Dual Battery & Stability */}
        <div className="pointer-events-auto parchment-panel px-4 py-2.5 rounded-sm flex items-center gap-4 sm:gap-6">
          {/* Rotation Battery */}
          <div className="w-24 sm:w-32">
            <div className="flex justify-between font-mono-tech text-[10px] text-[#e6d2a2] mb-1">
              <span>ROTATION</span>
              <span className={rotPct < 25 ? 'text-rose-400' : 'text-[#f0c75e]'}>{rotPct}%</span>
            </div>
            <div className="h-2 bg-black/60 rounded-full overflow-hidden border border-[#c89b3c]/30">
              <div
                className={`h-full transition-all duration-150 ${
                  rotPct < 25 ? 'bg-rose-500' : 'bg-gradient-to-r from-[#8c6239] to-[#f0c75e]'
                }`}
                style={{ width: `${rotPct}%` }}
              />
            </div>
          </div>

          {/* Dash Battery */}
          <div className="w-24 sm:w-32">
            <div className="flex justify-between font-mono-tech text-[10px] text-[#e6d2a2] mb-1">
              <span>DASH</span>
              <span className="text-amber-300">{dashPct}%</span>
            </div>
            <div className="h-2 bg-black/60 rounded-full overflow-hidden border border-[#c89b3c]/30">
              <div
                className="h-full bg-gradient-to-r from-amber-700 to-amber-400 transition-all duration-150"
                style={{ width: `${dashPct}%` }}
              />
            </div>
          </div>

          {/* Stability */}
          <div className="hidden sm:block w-24">
            <div className="flex justify-between font-mono-tech text-[10px] text-[#e6d2a2] mb-1">
              <span>INSTABILITY</span>
              <span className={hud.instability > 70 ? 'text-rose-400 font-bold' : 'text-[#c9ae78]'}>
                {hud.instability}%
              </span>
            </div>
            <div className="h-2 bg-black/60 rounded-full overflow-hidden border border-[#c89b3c]/30">
              <div
                className={`h-full transition-all duration-150 ${
                  hud.instability > 70 ? 'bg-rose-500' : 'bg-emerald-500/80'
                }`}
                style={{ width: `${hud.instability}%` }}
              />
            </div>
          </div>
        </div>

        {/* Right: Score, Combo & Actions */}
        <div className="pointer-events-auto flex items-center gap-2">
          <div className="parchment-panel px-4 py-2 rounded-sm text-right">
            <div className="font-mono-tech text-sm sm:text-base font-bold text-[#f0c75e]">
              {hud.score.toLocaleString()}
            </div>
            <div className="font-mono-tech text-[10px] text-[#c9ae78]">
              {hud.combo > 1 ? (
                <span className="text-amber-300 font-bold">{hud.combo}x COMBO</span>
              ) : (
                <span>ACC {hud.accuracy}%</span>
              )}
            </div>
          </div>

          <button
            onClick={() => {
              audioManager.playMenuClick();
              onRestart();
            }}
            className="bronze-btn p-2.5 rounded-sm cursor-pointer"
            title="Restart (R)"
          >
            <RotateCcw className="w-4 h-4 text-[#f4e8c1]" />
          </button>

          <button
            onClick={() => {
              audioManager.playMenuClick();
              onPause();
            }}
            className="bronze-btn p-2.5 rounded-sm cursor-pointer"
            title="Pause (ESC)"
          >
            <Pause className="w-4 h-4 text-[#f4e8c1]" />
          </button>
        </div>
      </div>

      {/* Tutorial / Warning Banner (positioned near top, never blocking centrifuge) */}
      <div className="flex flex-col items-center gap-2 pointer-events-none mt-2 mb-auto">
        {hud.instability > 75 && (
          <div className="px-4 py-1.5 rounded-sm bg-rose-950/90 border border-rose-500/60 text-rose-200 font-mono-tech text-xs flex items-center gap-2 animate-pulse">
            <AlertTriangle className="w-4 h-4 text-rose-400" />
            OVERLOAD WARNING — REDUCE SPEED!
          </div>
        )}
        {hud.tutorialHint && (
          <div className="parchment-panel px-5 py-2 rounded-sm text-xs sm:text-sm text-[#f4e8c1] text-center max-w-lg">
            {hud.tutorialHint}
          </div>
        )}
      </div>

      {/* Bottom Interactive Control Bar (Mouse / Touch / Visual Guide) */}
      <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 sm:gap-3">
        <div className="parchment-panel px-3 py-2 rounded-sm flex items-center gap-2">
          <button
            onClick={() => onSetDirection(-1)}
            className={`px-2.5 py-1.5 rounded-sm font-mono-tech text-xs cursor-pointer ${
              hud.direction === -1 ? 'gold-btn font-bold' : 'bronze-btn'
            }`}
            title="Counter-Clockwise (A)"
          >
            <RotateCcw className="w-3.5 h-3.5 inline mr-1" />
            CCW
          </button>
          <button
            onClick={() => onSetDirection(1)}
            className={`px-2.5 py-1.5 rounded-sm font-mono-tech text-xs cursor-pointer ${
              hud.direction === 1 ? 'gold-btn font-bold' : 'bronze-btn'
            }`}
            title="Clockwise (D)"
          >
            CW
            <RotateCw className="w-3.5 h-3.5 inline ml-1" />
          </button>
        </div>

        <div className="parchment-panel px-3 py-2 rounded-sm flex items-center gap-2">
          <button
            onClick={() => onAdjustSpeed(-10)}
            className="bronze-btn p-1.5 rounded-sm cursor-pointer"
            title="Decrease Speed (Left Arrow)"
          >
            <Minus className="w-4 h-4" />
          </button>
          <div className="w-20 text-center font-mono-tech text-xs">
            <span className={hud.perfectRotation ? 'text-emerald-300 font-bold' : 'text-[#f0c75e]'}>
              {hud.speedPercent}% RPM
            </span>
          </div>
          <button
            onClick={() => onAdjustSpeed(10)}
            className="bronze-btn p-1.5 rounded-sm cursor-pointer"
            title="Increase Speed (Right Arrow)"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        <button
          onClick={onDash}
          disabled={hud.dashCooldown > 0 || dashPct < 22}
          className="gold-btn px-4 py-2 rounded-sm font-display text-xs font-bold tracking-wider flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
          title="High-Speed Dash (SPACE)"
        >
          <Zap className="w-3.5 h-3.5" />
          DASH
        </button>

        <button
          onClick={onCleanup}
          disabled={hud.cleanupCharges <= 0}
          className="bronze-btn px-3.5 py-2 rounded-sm font-display text-xs font-semibold tracking-wider flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
          title="Ink Cleanup (E)"
        >
          <Droplets className="w-3.5 h-3.5 text-[#f0c75e]" />
          CLEAN ({hud.cleanupCharges})
        </button>

        <button
          onMouseDown={() => onTogglePrecision(true)}
          onMouseUp={() => onTogglePrecision(false)}
          onMouseLeave={() => onTogglePrecision(false)}
          onTouchStart={() => onTogglePrecision(true)}
          onTouchEnd={() => onTogglePrecision(false)}
          className={`px-3 py-2 rounded-sm font-mono-tech text-xs flex items-center gap-1.5 cursor-pointer ${
            hud.precisionMode ? 'gold-btn font-bold' : 'bronze-btn'
          }`}
          title="Hold SHIFT for Precision Mode"
        >
          <Crosshair className="w-3.5 h-3.5" />
          PRECISION
        </button>
      </div>
    </div>
  );
};
