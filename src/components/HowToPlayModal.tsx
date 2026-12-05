import React from 'react';
import { motion } from 'framer-motion';
import { X, Zap, Gauge, Droplets, Sparkles } from 'lucide-react';
import { audioManager } from '../utils/audio';

interface HowToPlayModalProps {
  onClose: () => void;
}

export const HowToPlayModal: React.FC<HowToPlayModalProps> = ({ onClose }) => {
  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="parchment-panel rounded-sm max-w-2xl w-full p-6 sm:p-8 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between border-b border-[#c89b3c]/25 pb-4 mb-5">
          <h2 className="font-display text-2xl font-bold tracking-[0.18em] text-[#f4e8c1]">
            LABORATORY MANUAL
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

        <div className="space-y-5 text-[#e6d2a2] text-sm sm:text-base">
          <div className="flex gap-3.5">
            <Gauge className="w-5 h-5 text-[#f0c75e] shrink-0 mt-1" />
            <div>
              <h3 className="font-display font-bold text-[#f4e8c1] tracking-wider">
                DENSITY SEPARATION
              </h3>
              <p className="text-[#c9ae78] mt-1">
                Spin the central centrifuge drum to fling mixed ores outward. Light Quicksilver
                accelerates quickly at lower speeds, while Heavy Iron Pyrite requires stronger
                centrifugal force. Guide each ore into its matching outer collector ring.
              </p>
            </div>
          </div>

          <div className="flex gap-3.5">
            <Zap className="w-5 h-5 text-[#f0c75e] shrink-0 mt-1" />
            <div>
              <h3 className="font-display font-bold text-[#f4e8c1] tracking-wider">
                DUAL-BATTERY GAUGE
              </h3>
              <p className="text-[#c9ae78] mt-1">
                Balance your <strong>Rotation Battery</strong> (drains with drum speed, regenerates
                when idle) and <strong>Dash Battery</strong> (powers high-speed bursts). Overusing
                Dash raises machine instability—watch the overload gauge!
              </p>
            </div>
          </div>

          <div className="flex gap-3.5">
            <Droplets className="w-5 h-5 text-[#f0c75e] shrink-0 mt-1" />
            <div>
              <h3 className="font-display font-bold text-[#f4e8c1] tracking-wider">
                BLOTTING INK SPILLS
              </h3>
              <p className="text-[#c9ae78] mt-1">
                Cycling ink spills expand across the parchment and contaminate ores. Use your limited{' '}
                <strong>Ink Cleanup (E)</strong> charges to clear hazardous spills before they block
                your collector routes.
              </p>
            </div>
          </div>

          <div className="flex gap-3.5">
            <Sparkles className="w-5 h-5 text-[#f0c75e] shrink-0 mt-1" />
            <div>
              <h3 className="font-display font-bold text-[#f4e8c1] tracking-wider">
                CONTROLS
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2 font-mono-tech text-xs text-[#f4e8c1]">
                <div className="bg-black/40 px-3 py-2 rounded border border-[#c89b3c]/20">
                  <span className="text-[#f0c75e]">LEFT / RIGHT</span> — Adjust Speed
                </div>
                <div className="bg-black/40 px-3 py-2 rounded border border-[#c89b3c]/20">
                  <span className="text-[#f0c75e]">A / D</span> — Reverse Direction
                </div>
                <div className="bg-black/40 px-3 py-2 rounded border border-[#c89b3c]/20">
                  <span className="text-[#f0c75e]">SPACE</span> — High-Speed Dash
                </div>
                <div className="bg-black/40 px-3 py-2 rounded border border-[#c89b3c]/20">
                  <span className="text-[#f0c75e]">SHIFT</span> — Precision Mode
                </div>
                <div className="bg-black/40 px-3 py-2 rounded border border-[#c89b3c]/20">
                  <span className="text-[#f0c75e]">E</span> — Ink Cleanup
                </div>
                <div className="bg-black/40 px-3 py-2 rounded border border-[#c89b3c]/20">
                  <span className="text-[#f0c75e]">R / ESC</span> — Restart / Pause
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            onClick={() => {
              audioManager.playMenuClick();
              onClose();
            }}
            className="gold-btn px-6 py-2.5 rounded-sm font-display text-xs font-bold tracking-[0.2em] cursor-pointer"
          >
            UNDERSTOOD
          </button>
        </div>
      </motion.div>
    </div>
  );
};
