import React from 'react';
import { motion } from 'framer-motion';
import { X, Volume2, VolumeX, Music } from 'lucide-react';
import type { SaveData } from '../types/game';
import { audioManager } from '../utils/audio';

interface SettingsModalProps {
  saveData: SaveData;
  onUpdateAudio: (music: number, sfx: number, muted: boolean) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  saveData,
  onUpdateAudio,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="parchment-panel rounded-sm max-w-md w-full p-6 sm:p-8"
      >
        <div className="flex items-center justify-between border-b border-[#c89b3c]/25 pb-4 mb-6">
          <h2 className="font-display text-2xl font-bold tracking-[0.18em] text-[#f4e8c1]">
            AUDIO & SETTINGS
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

        <div className="space-y-6">
          {/* Mute Toggle */}
          <div className="flex items-center justify-between">
            <span className="font-display text-sm tracking-wider text-[#f4e8c1]">MASTER AUDIO</span>
            <button
              onClick={() => {
                audioManager.playMenuClick();
                onUpdateAudio(saveData.musicVolume, saveData.sfxVolume, !saveData.muted);
              }}
              className={`px-4 py-2 rounded-sm flex items-center gap-2 font-mono-tech text-xs cursor-pointer ${
                saveData.muted ? 'bronze-btn text-[#c9ae78]' : 'gold-btn'
              }`}
            >
              {saveData.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              {saveData.muted ? 'MUTED' : 'ACTIVE'}
            </button>
          </div>

          {/* Music Volume */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="font-display text-sm tracking-wider text-[#f4e8c1] flex items-center gap-2">
                <Music className="w-4 h-4 text-[#c89b3c]" />
                MUSIC VOLUME
              </label>
              <span className="font-mono-tech text-xs text-[#f0c75e]">
                {Math.round(saveData.musicVolume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={saveData.musicVolume}
              onChange={(e) =>
                onUpdateAudio(parseFloat(e.target.value), saveData.sfxVolume, saveData.muted)
              }
              className="w-full accent-[#c89b3c] cursor-pointer"
            />
          </div>

          {/* SFX Volume */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="font-display text-sm tracking-wider text-[#f4e8c1] flex items-center gap-2">
                <Volume2 className="w-4 h-4 text-[#c89b3c]" />
                SFX VOLUME
              </label>
              <span className="font-mono-tech text-xs text-[#f0c75e]">
                {Math.round(saveData.sfxVolume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={saveData.sfxVolume}
              onChange={(e) =>
                onUpdateAudio(saveData.musicVolume, parseFloat(e.target.value), saveData.muted)
              }
              className="w-full accent-[#c89b3c] cursor-pointer"
            />
          </div>
        </div>

        <div className="mt-8 flex justify-end">
          <button
            onClick={() => {
              audioManager.playMenuClick();
              onClose();
            }}
            className="gold-btn px-6 py-2.5 rounded-sm font-display text-xs font-bold tracking-[0.2em] cursor-pointer"
          >
            DONE
          </button>
        </div>
      </motion.div>
    </div>
  );
};
