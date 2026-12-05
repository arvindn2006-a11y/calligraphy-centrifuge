import React from 'react';
import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import { audioManager } from '../utils/audio';

interface CreditsModalProps {
  onClose: () => void;
}

export const CreditsModal: React.FC<CreditsModalProps> = ({ onClose }) => {
  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="parchment-panel rounded-sm max-w-md w-full p-6 sm:p-8 text-center"
      >
        <div className="flex items-center justify-between border-b border-[#c89b3c]/25 pb-4 mb-6">
          <h2 className="font-display text-2xl font-bold tracking-[0.18em] text-[#f4e8c1]">
            CREDITS
          </h2>
          <button
            onClick={() => {
              audioManager.playMenuClick();
              onClose();
            }}
            className="bronze-btn p-2 rounded-sm cursor-pointer"
          >
            <X className="w-4 h-4 text-[#f4e8c1]" />
          </button>
        </div>

        <p className="font-display text-xs tracking-[0.35em] text-[#c89b3c] uppercase">
          A ZERO MERCY CREATION
        </p>
        <h3 className="font-display text-2xl font-bold text-[#f4e8c1] mt-2">
          CALLIGRAPHY CENTRIFUGE
        </h3>
        <p className="mt-4 text-sm text-[#e6d2a2]/85 leading-relaxed">
          Crafted with HTML5 Canvas 2D Physics, React, TypeScript, Framer Motion, and Web Audio API.
        </p>
        <div className="mt-6 pt-4 border-t border-[#c89b3c]/20 text-xs font-mono-tech text-[#c9ae78]">
          ONE STUDIO. ONE BRAND. ONE CINEMATIC OPENING.
        </div>

        <div className="mt-6">
          <button
            onClick={() => {
              audioManager.playMenuClick();
              onClose();
            }}
            className="gold-btn px-6 py-2.5 rounded-sm font-display text-xs font-bold tracking-[0.2em] cursor-pointer"
          >
            CLOSE
          </button>
        </div>
      </motion.div>
    </div>
  );
};
