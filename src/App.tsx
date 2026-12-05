import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameState, HudSnapshot, LevelResult, SaveData } from './types/game';
import { LEVELS } from './data/levels';
import { getHighestUnlockedLevel, loadSaveData, saveGameData } from './utils/storage';
import { audioManager } from './utils/audio';
import { UniversalOpeningSequence } from './components/UniversalOpeningSequence';
import { MainMenu } from './components/MainMenu';
import { LevelSelect } from './components/LevelSelect';
import { HowToPlayModal } from './components/HowToPlayModal';
import { SettingsModal } from './components/SettingsModal';
import { CreditsModal } from './components/CreditsModal';
import { GameCanvas } from './components/GameCanvas';
import { GameHud } from './components/GameHud';
import { PauseOverlay, ResultOverlay } from './components/GameOverlays';

export function App() {
  const [gameState, setGameState] = useState<GameState>('INTRO');
  const [saveData, setSaveData] = useState<SaveData>(() => loadSaveData());
  const [currentLevelId, setCurrentLevelId] = useState<number>(1);
  const [runKey, setRunKey] = useState<number>(0);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [lastResult, setLastResult] = useState<LevelResult | null>(null);

  const controlActionsRef = useRef<{
    adjustSpeed: (delta: number) => void;
    setDirection: (dir: 1 | -1) => void;
    triggerDash: () => void;
    triggerCleanup: () => void;
    togglePrecision: (active: boolean) => void;
  } | null>(null);

  useEffect(() => {
    audioManager.setVolumes(saveData.musicVolume, saveData.sfxVolume, saveData.muted);
  }, [saveData.musicVolume, saveData.sfxVolume, saveData.muted]);

  const updateAudio = useCallback((music: number, sfx: number, muted: boolean) => {
    setSaveData((prev) => {
      const next = { ...prev, musicVolume: music, sfxVolume: sfx, muted };
      saveGameData(next);
      return next;
    });
  }, []);

  const startLevel = useCallback((levelId: number) => {
    audioManager.init();
    audioManager.startMusic();
    setCurrentLevelId(levelId);
    setRunKey((k) => k + 1);
    setLastResult(null);
    setHud(null);
    setGameState('PLAYING');
  }, []);

  const handleLevelEnd = useCallback((result: LevelResult) => {
    setSaveData((prev) => {
      const prevLevel = prev.levels[result.levelId] ?? {
        unlocked: true,
        completed: false,
        bestScore: 0,
        stars: 0,
      };
      const isNewBest = result.won && result.score > prevLevel.bestScore;
      result.isNewBest = isNewBest;

      const nextLevels = { ...prev.levels };
      if (result.won) {
        nextLevels[result.levelId] = {
          unlocked: true,
          completed: true,
          bestScore: Math.max(prevLevel.bestScore, result.score),
          stars: Math.max(prevLevel.stars, result.stars),
        };
        if (result.levelId < LEVELS.length) {
          const nextId = result.levelId + 1;
          nextLevels[nextId] = {
            ...(nextLevels[nextId] ?? { completed: false, bestScore: 0, stars: 0 }),
            unlocked: true,
          };
        }
      }
      const next = { ...prev, levels: nextLevels };
      saveGameData(next);
      return next;
    });

    setLastResult(result);
    setGameState(result.won ? 'LEVEL_COMPLETE' : 'GAME_OVER');
  }, []);

  const currentLevel = LEVELS.find((l) => l.id === currentLevelId) ?? LEVELS[0];

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#120d08]">
      {gameState === 'INTRO' && (
        <UniversalOpeningSequence
          gameTitle="CALLIGRAPHY CENTRIFUGE"
          onDone={() => setGameState('MENU')}
        />
      )}

      {(gameState === 'MENU' || gameState === 'HOW_TO_PLAY' || gameState === 'SETTINGS' || gameState === 'CREDITS') && (
        <MainMenu
          saveData={saveData}
          onPlay={() => startLevel(1)}
          onContinue={() => startLevel(getHighestUnlockedLevel(saveData))}
          onLevelSelect={() => setGameState('LEVEL_SELECT')}
          onHowToPlay={() => setGameState('HOW_TO_PLAY')}
          onSettings={() => setGameState('SETTINGS')}
          onCredits={() => setGameState('CREDITS')}
          onToggleMute={() => updateAudio(saveData.musicVolume, saveData.sfxVolume, !saveData.muted)}
        />
      )}

      {gameState === 'HOW_TO_PLAY' && <HowToPlayModal onClose={() => setGameState('MENU')} />}

      {gameState === 'SETTINGS' && (
        <SettingsModal
          saveData={saveData}
          onUpdateAudio={updateAudio}
          onClose={() => setGameState('MENU')}
        />
      )}

      {gameState === 'CREDITS' && <CreditsModal onClose={() => setGameState('MENU')} />}

      {gameState === 'LEVEL_SELECT' && (
        <LevelSelect
          saveData={saveData}
          onSelectLevel={startLevel}
          onBack={() => setGameState('MENU')}
        />
      )}

      {(gameState === 'PLAYING' ||
        gameState === 'PAUSED' ||
        gameState === 'LEVEL_COMPLETE' ||
        gameState === 'GAME_OVER') && (
        <>
          <GameCanvas
            key={`${currentLevel.id}-${runKey}`}
            level={currentLevel}
            paused={gameState !== 'PLAYING'}
            onHudUpdate={setHud}
            onLevelEnd={handleLevelEnd}
            onPauseRequest={() =>
              setGameState((s) => (s === 'PLAYING' ? 'PAUSED' : s === 'PAUSED' ? 'PLAYING' : s))
            }
            onRestartRequest={() => startLevel(currentLevel.id)}
            controlActionsRef={controlActionsRef}
          />

          {hud && (
            <GameHud
              hud={hud}
              onPause={() => setGameState('PAUSED')}
              onRestart={() => startLevel(currentLevel.id)}
              onAdjustSpeed={(d) => controlActionsRef.current?.adjustSpeed(d)}
              onSetDirection={(dir) => controlActionsRef.current?.setDirection(dir)}
              onDash={() => controlActionsRef.current?.triggerDash()}
              onCleanup={() => controlActionsRef.current?.triggerCleanup()}
              onTogglePrecision={(active) => controlActionsRef.current?.togglePrecision(active)}
            />
          )}

          {gameState === 'PAUSED' && (
            <PauseOverlay
              levelName={currentLevel.name}
              onResume={() => setGameState('PLAYING')}
              onRestart={() => startLevel(currentLevel.id)}
              onLevelSelect={() => setGameState('LEVEL_SELECT')}
              onMainMenu={() => setGameState('MENU')}
            />
          )}

          {(gameState === 'LEVEL_COMPLETE' || gameState === 'GAME_OVER') && lastResult && (
            <ResultOverlay
              result={lastResult}
              hasNextLevel={currentLevel.id < LEVELS.length}
              onNextLevel={() => startLevel(currentLevel.id + 1)}
              onReplay={() => startLevel(currentLevel.id)}
              onMainMenu={() => setGameState('MENU')}
            />
          )}
        </>
      )}
    </div>
  );
}

export default App;
