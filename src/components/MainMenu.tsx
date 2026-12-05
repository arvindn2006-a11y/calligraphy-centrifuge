import React, { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Play, Layers, BookOpen, Settings, Volume2, VolumeX, Star, Trophy, RotateCcw } from 'lucide-react';
import type { SaveData } from '../types/game';
import { getBestTotalScore, getTotalStars, hasProgress } from '../utils/storage';
import { audioManager } from '../utils/audio';

interface MainMenuProps {
  saveData: SaveData;
  onPlay: () => void;
  onContinue: () => void;
  onLevelSelect: () => void;
  onHowToPlay: () => void;
  onSettings: () => void;
  onCredits: () => void;
  onToggleMute: () => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  saveData,
  onPlay,
  onContinue,
  onLevelSelect,
  onHowToPlay,
  onSettings,
  onCredits,
  onToggleMute,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const totalStars = getTotalStars(saveData);
  const bestScore = getBestTotalScore(saveData);
  const canContinue = hasProgress(saveData);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let angle = 0;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const particles = Array.from({ length: 28 }, (_, i) => ({
      angle: (i / 28) * Math.PI * 2,
      radius: 90 + (i % 4) * 45,
      speed: 0.35 + (i % 3) * 0.22,
      size: 2.5 + (i % 3) * 1.5,
      color: i % 2 === 0 ? '#f0c75e' : '#c9ae78',
    }));

    const render = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Aged parchment radial background
      const bg = ctx.createRadialGradient(w * 0.5, h * 0.5, 40, w * 0.5, h * 0.5, Math.max(w, h) * 0.7);
      bg.addColorStop(0, '#2a1d14');
      bg.addColorStop(0.55, '#19120c');
      bg.addColorStop(1, '#0d0906');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      const cx = w * 0.5;
      const cy = h * 0.5;
      angle += 0.008;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);

      // Outer brass rings
      for (const r of [140, 210, 280]) {
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(200, 155, 60, 0.14)';
        ctx.lineWidth = r === 210 ? 2 : 1;
        ctx.setLineDash(r === 210 ? [12, 8] : []);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // Mechanical spokes
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 60, Math.sin(a) * 60);
        ctx.lineTo(Math.cos(a) * 280, Math.sin(a) * 280);
        ctx.strokeStyle = 'rgba(200, 155, 60, 0.08)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      ctx.restore();

      // Floating metallic ore particles
      for (const p of particles) {
        p.angle += p.speed * 0.012;
        const px = cx + Math.cos(p.angle) * p.radius;
        const py = cy + Math.sin(p.angle) * p.radius;
        ctx.beginPath();
        ctx.arc(px, py, p.size, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = 0.55;
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      animId = requestAnimationFrame(render);
    };

    render();
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  const clickWrap = (fn: () => void) => () => {
    audioManager.init();
    audioManager.playMenuClick();
    fn();
  };

  return (
    <div className="relative w-full h-full flex flex-col items-center justify-center overflow-hidden">
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />

      {/* Top-right Quick Sound Toggle */}
      <div className="absolute top-5 right-5 z-20 flex items-center gap-3">
        <button
          onClick={clickWrap(onToggleMute)}
          className="bronze-btn p-3 rounded-full cursor-pointer"
          title={saveData.muted ? 'Unmute Audio' : 'Mute Audio'}
        >
          {saveData.muted ? <VolumeX className="w-5 h-5 text-[#c9ae78]" /> : <Volume2 className="w-5 h-5 text-[#f0c75e]" />}
        </button>
      </div>

      {/* Main Content Card */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 flex flex-col items-center text-center px-6 max-w-xl w-full"
      >
        <p className="font-display text-xs tracking-[0.38em] text-[#c89b3c] uppercase mb-2">
          A ZERO MERCY CREATION
        </p>
        <h1 className="font-display text-4xl sm:text-6xl font-black tracking-[0.1em] text-transparent bg-clip-text bg-gradient-to-b from-[#f4e8c1] via-[#c89b3c] to-[#8c6239] drop-shadow-[0_4px_20px_rgba(0,0,0,0.8)]">
          CALLIGRAPHY
          <br />
          CENTRIFUGE
        </h1>
        <p className="mt-3 text-base sm:text-lg italic text-[#e6d2a2]/80">
          Ancient Parchment Mechanical Laboratory
        </p>

        {/* Stats Strip */}
        <div className="mt-6 flex items-center gap-6 px-6 py-2.5 rounded-full parchment-panel">
          <div className="flex items-center gap-2 text-sm font-mono-tech text-[#f4e8c1]">
            <Trophy className="w-4 h-4 text-[#f0c75e]" />
            <span>BEST: {bestScore.toLocaleString()}</span>
          </div>
          <div className="w-px h-4 bg-[#c89b3c]/30" />
          <div className="flex items-center gap-2 text-sm font-mono-tech text-[#f4e8c1]">
            <Star className="w-4 h-4 text-[#f0c75e] fill-[#f0c75e]" />
            <span>{totalStars} / 12 STARS</span>
          </div>
        </div>

        {/* Menu Buttons */}
        <div className="mt-8 flex flex-col gap-3 w-full max-w-xs">
          {canContinue && (
            <button
              onClick={clickWrap(onContinue)}
              className="gold-btn font-display font-bold tracking-[0.2em] py-3.5 px-6 rounded-sm flex items-center justify-center gap-3 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              CONTINUE
            </button>
          )}

          <button
            onClick={clickWrap(onPlay)}
            className={`${canContinue ? 'bronze-btn' : 'gold-btn'} font-display font-bold tracking-[0.2em] py-3.5 px-6 rounded-sm flex items-center justify-center gap-3 cursor-pointer`}
          >
            <Play className="w-4 h-4" />
            {canContinue ? 'NEW SESSION' : 'PLAY'}
          </button>

          <button
            onClick={clickWrap(onLevelSelect)}
            className="bronze-btn font-display font-semibold tracking-[0.18em] py-3 px-6 rounded-sm flex items-center justify-center gap-3 cursor-pointer"
          >
            <Layers className="w-4 h-4 text-[#c89b3c]" />
            LEVEL SELECT
          </button>

          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={clickWrap(onHowToPlay)}
              className="bronze-btn font-display text-xs sm:text-sm font-semibold tracking-[0.14em] py-3 px-4 rounded-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <BookOpen className="w-4 h-4 text-[#c89b3c]" />
              HOW TO PLAY
            </button>
            <button
              onClick={clickWrap(onSettings)}
              className="bronze-btn font-display text-xs sm:text-sm font-semibold tracking-[0.14em] py-3 px-4 rounded-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Settings className="w-4 h-4 text-[#c89b3c]" />
              SETTINGS
            </button>
          </div>

          <button
            onClick={clickWrap(onCredits)}
            className="bronze-btn font-display text-xs font-semibold tracking-[0.18em] py-2.5 px-4 rounded-sm cursor-pointer"
          >
            CREDITS
          </button>
        </div>
      </motion.div>
    </div>
  );
};
