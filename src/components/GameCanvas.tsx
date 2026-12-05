import React, { useEffect, useRef } from 'react';
import type {
  CentrifugeUnit,
  CollectorRing,
  FloatingText,
  HudSnapshot,
  InkSpill,
  LevelConfig,
  LevelResult,
  MechanicalBarrier,
  OreParticle,
  OreType,
  VisualSpark,
} from '../types/game';
import { ORE_SPECS } from '../data/levels';
import { audioManager } from '../utils/audio';

interface GameCanvasProps {
  level: LevelConfig;
  paused: boolean;
  onHudUpdate: (hud: HudSnapshot) => void;
  onLevelEnd: (result: LevelResult) => void;
  onPauseRequest: () => void;
  onRestartRequest: () => void;
  controlActionsRef: React.MutableRefObject<{
    adjustSpeed: (delta: number) => void;
    setDirection: (dir: 1 | -1) => void;
    triggerDash: () => void;
    triggerCleanup: () => void;
    togglePrecision: (active: boolean) => void;
  } | null>;
}

function normalizeAngle(a: number): number {
  let res = a % (Math.PI * 2);
  if (res < 0) res += Math.PI * 2;
  return res;
}

function angleInArc(angle: number, start: number, span: number): boolean {
  const a = normalizeAngle(angle);
  const s = normalizeAngle(start);
  const e = normalizeAngle(s + span);
  if (s <= e) {
    return a >= s && a <= e;
  }
  return a >= s || a <= e;
}

export const GameCanvas: React.FC<GameCanvasProps> = ({
  level,
  paused,
  onHudUpdate,
  onLevelEnd,
  onPauseRequest,
  onRestartRequest,
  controlActionsRef,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width;
      canvas.height = height;
    };
    resize();
    window.addEventListener('resize', resize);

    // Scale factor for smaller screens
    const getScale = () => Math.min(width / 1100, height / 720, 1.15);

    // Initialize centrifuges
    const centrifuges: CentrifugeUnit[] = level.centrifuges.map((c, idx) => ({
      index: idx,
      x: c.xRatio * width,
      y: c.yRatio * height,
      drumRadius: c.drumRadius,
      outerRadius: c.outerRadius,
      angle: 0,
      angularVelocity: 0,
      targetSpeed: 35,
      direction: 1,
      instability: 0,
      isDashing: false,
      dashTimer: 0,
      dashCooldown: 0,
    }));

    // Initialize collectors
    const collectors: CollectorRing[] = level.collectors.map((col, idx) => {
      const cent = centrifuges[col.centrifugeIndex];
      return {
        id: `col-${idx}`,
        centrifugeIndex: col.centrifugeIndex,
        acceptedType: col.acceptedType,
        startAngle: col.startAngle,
        arcSpan: col.arcSpan,
        angularSpeed: col.angularSpeed,
        innerRadius: cent.outerRadius - 14,
        outerRadius: cent.outerRadius + 16,
        pulse: 0,
        collectedCount: 0,
        targetCount: col.targetCount,
      };
    });

    // Initialize ink spills
    const inkSpills: InkSpill[] = level.inkSpills.map((sp, idx) => ({
      id: `ink-${idx}`,
      x: sp.xRatio * width,
      y: sp.yRatio * height,
      baseRadius: 6,
      currentRadius: 0,
      maxRadius: sp.maxRadius,
      phase: sp.initialPhase,
      cycleSpeed: sp.cycleSpeed,
      active: false,
      warning: false,
      cleanedUntil: sp.delaySeconds ?? 0,
      moveOrbit: sp.moveOrbit
        ? {
            cx: sp.xRatio * width,
            cy: sp.yRatio * height,
            rx: sp.moveOrbit.rxRatio * width,
            ry: sp.moveOrbit.ryRatio * height,
            speed: sp.moveOrbit.speed,
          }
        : undefined,
    }));

    // Initialize mechanical barriers
    const barriers: MechanicalBarrier[] = (level.barriers ?? []).map((b, idx) => ({
      id: `bar-${idx}`,
      centrifugeIndex: b.centrifugeIndex,
      angle: b.angle,
      angularSpeed: b.angularSpeed,
      innerRadius: b.innerRadius,
      outerRadius: b.outerRadius,
      thickness: 8,
    }));

    // Build ore spawn queue
    const spawnQueue: Array<{ type: OreType; centrifugeIndex: number }> = [];
    for (const item of level.orePool) {
      // Find which centrifuge accepts this ore type
      const matchingCol = collectors.find((c) => c.acceptedType === item.type);
      const centIdx = matchingCol ? matchingCol.centrifugeIndex : 0;
      for (let i = 0; i < item.count; i++) {
        spawnQueue.push({ type: item.type, centrifugeIndex: centIdx });
      }
    }
    // Shuffle spawn queue
    for (let i = spawnQueue.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [spawnQueue[i], spawnQueue[j]] = [spawnQueue[j], spawnQueue[i]];
    }

    const ores: OreParticle[] = [];
    const sparks: VisualSpark[] = [];
    const floatingTexts: FloatingText[] = [];
    const dustParticles = Array.from({ length: 35 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 12,
      vy: -5 - Math.random() * 10,
      size: 1 + Math.random() * 2,
      alpha: 0.15 + Math.random() * 0.25,
    }));

    let nextOreId = 1;
    let spawnTimer = 0.4;
    let timeElapsed = 0;
    let rotationBattery = level.rotationBatteryMax;
    let dashBattery = level.dashBatteryMax;
    let cleanupCharges = level.cleanupCharges;
    let score = 0;
    let combo = 0;
    let correctAttempts = 0;
    let totalAttempts = 0;
    let precisionMode = false;
    let screenShake = 0;
    let batteryWarnTimer = 0;
    let ended = false;

    const keysDown = new Set<string>();

    const spawnOre = (type: OreType, centIdx: number) => {
      const spec = ORE_SPECS[type];
      const cent = centrifuges[centIdx];
      const a = Math.random() * Math.PI * 2;
      const r = cent.drumRadius * 0.65 + Math.random() * (cent.drumRadius * 0.3);
      ores.push({
        id: nextOreId++,
        type,
        x: cent.x + Math.cos(a) * r,
        y: cent.y + Math.sin(a) * r,
        vx: (Math.random() - 0.5) * 18,
        vy: (Math.random() - 0.5) * 18,
        radius: spec.radius,
        mass: spec.mass,
        drag: spec.drag,
        centrifugeIndex: centIdx,
        trail: [],
        contaminated: false,
        collected: false,
        spawnTime: timeElapsed,
      });
    };

    const addSparks = (x: number, y: number, color: string, count = 10) => {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 40 + Math.random() * 120;
        sparks.push({
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          life: 0.45,
          maxLife: 0.45,
          color,
          size: 2 + Math.random() * 2.5,
        });
      }
    };

    const addFloatingText = (x: number, y: number, text: string, color: string) => {
      floatingTexts.push({ x, y, text, color, life: 1.0, maxLife: 1.0 });
    };

    const triggerDash = () => {
      if (ended || pausedRef.current) return;
      const c0 = centrifuges[0];
      if (c0.dashCooldown > 0 || dashBattery < 20) return;
      dashBattery = Math.max(0, dashBattery - 22);
      for (const c of centrifuges) {
        c.isDashing = true;
        c.dashTimer = 0.75;
        c.dashCooldown = 1.6;
        c.instability = Math.min(100, c.instability + 14);
      }
      // Give active ores a strong outward + tangential impulse so Dash visibly separates them
      for (const ore of ores) {
        if (ore.collected) continue;
        const cent = centrifuges[ore.centrifugeIndex];
        const dx = ore.x - cent.x;
        const dy = ore.y - cent.y;
        const dist = Math.hypot(dx, dy) || 1;
        const nx = dx / dist;
        const ny = dy / dist;
        const boost = 165 / ore.mass;
        ore.vx += nx * boost;
        ore.vy += ny * boost;
      }
      screenShake = 5;
      audioManager.playDash();
    };

    const triggerCleanup = () => {
      if (ended || pausedRef.current || cleanupCharges <= 0) return;
      cleanupCharges -= 1;
      audioManager.playInkCleanup();
      for (const sp of inkSpills) {
        sp.cleanedUntil = timeElapsed + 7.5;
        sp.active = false;
        sp.warning = false;
        sp.currentRadius = 0;
        addSparks(sp.x, sp.y, '#f0c75e', 14);
      }
      addFloatingText(centrifuges[0].x, centrifuges[0].y - 60, 'INK CLEANED!', '#e6d2a2');
    };

    const adjustSpeed = (delta: number) => {
      const mult = precisionMode ? 0.35 : 1;
      for (const c of centrifuges) {
        c.targetSpeed = Math.max(0, Math.min(100, c.targetSpeed + delta * mult));
      }
    };

    const setDirection = (dir: 1 | -1) => {
      for (const c of centrifuges) {
        if (c.direction !== dir) {
          c.direction = dir;
          audioManager.playCentrifugeStart();
        }
      }
    };

    controlActionsRef.current = {
      adjustSpeed,
      setDirection,
      triggerDash,
      triggerCleanup,
      togglePrecision: (active: boolean) => {
        precisionMode = active;
      },
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onPauseRequest();
        return;
      }
      if (e.key === 'r' || e.key === 'R') {
        onRestartRequest();
        return;
      }
      if (pausedRef.current || ended) return;

      if (e.key.startsWith('Arrow')) {
        e.preventDefault();
      }
      keysDown.add(e.key.toLowerCase());
      if (e.key === 'Shift') precisionMode = true;
      if (e.code === 'Space') {
        e.preventDefault();
        triggerDash();
      }
      if (e.key === 'e' || e.key === 'E') {
        triggerCleanup();
      }
      if (e.key === 'a' || e.key === 'A') {
        setDirection(-1);
      }
      if (e.key === 'd' || e.key === 'D') {
        setDirection(1);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysDown.delete(e.key.toLowerCase());
      if (e.key === 'Shift') precisionMode = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    let lastTime = performance.now();
    let animId = 0;
    let hudTimer = 0;

    const finishLevel = (won: boolean, reason?: string) => {
      if (ended) return;
      ended = true;
      audioManager.updateCentrifugeHum(0, false);
      if (won) {
        audioManager.playLevelComplete();
      } else {
        audioManager.playGameOver();
      }

      const accuracy = totalAttempts > 0 ? Math.round((correctAttempts / totalAttempts) * 100) : 100;
      const batteryPct = Math.round(
        ((rotationBattery / level.rotationBatteryMax + dashBattery / level.dashBatteryMax) / 2) * 100
      );
      let stars = 0;
      if (won) {
        stars = 1;
        if (accuracy >= 75 && batteryPct >= 25) stars = 2;
        if (accuracy >= 88 && batteryPct >= 45) stars = 3;
      }

      onLevelEnd({
        levelId: level.id,
        levelName: level.name,
        won,
        reason,
        score: Math.round(score),
        stars,
        accuracy,
        batteryRemaining: batteryPct,
        timeTaken: Math.round(timeElapsed),
        isNewBest: false,
        collectedSummary: collectors.map((c) => ({
          type: c.acceptedType,
          collected: c.collectedCount,
          target: c.targetCount,
        })),
      });
    };

    const loop = (now: number) => {
      const dt = Math.min(0.033, (now - lastTime) / 1000);
      lastTime = now;

      if (!pausedRef.current && !ended) {
        timeElapsed += dt;

        // Continuous key adjustments
        if (keysDown.has('arrowright') || keysDown.has('arrowup') || keysDown.has('w')) adjustSpeed(55 * dt);
        if (keysDown.has('arrowleft') || keysDown.has('arrowdown') || keysDown.has('s')) adjustSpeed(-55 * dt);

        // Update positions on resize
        const scale = getScale();
        centrifuges.forEach((c, idx) => {
          const cfg = level.centrifuges[idx];
          c.x = cfg.xRatio * width;
          c.y = cfg.yRatio * height;
          c.drumRadius = cfg.drumRadius * scale;
          c.outerRadius = cfg.outerRadius * scale;
        });

        // Spawn ores gradually
        spawnTimer -= dt;
        if (spawnTimer <= 0 && spawnQueue.length > 0 && ores.length < 14) {
          const next = spawnQueue.shift()!;
          spawnOre(next.type, next.centrifugeIndex);
          spawnTimer = 1.45;
        }

        // Update centrifuges & dual-battery
        const avgSpeed = centrifuges.reduce((s, c) => s + c.targetSpeed, 0) / centrifuges.length;
        const speedDrain = (avgSpeed / 100) * 6.5 * dt;
        if (avgSpeed > 15) {
          rotationBattery = Math.max(0, rotationBattery - speedDrain);
        } else {
          rotationBattery = Math.min(level.rotationBatteryMax, rotationBattery + level.rotationRegen * dt);
        }
        dashBattery = Math.min(level.dashBatteryMax, dashBattery + level.dashRegen * dt);

        if (rotationBattery <= 0) {
          finishLevel(false, 'Rotation Battery depleted completely.');
        }

        if (rotationBattery < level.rotationBatteryMax * 0.2) {
          batteryWarnTimer -= dt;
          if (batteryWarnTimer <= 0) {
            audioManager.playBatteryWarning();
            batteryWarnTimer = 2.5;
          }
        }

        for (let i = 0; i < centrifuges.length; i++) {
          const c = centrifuges[i];
          const maxOmega = level.centrifuges[i].maxRpmSpeed;
          if (c.dashCooldown > 0) c.dashCooldown = Math.max(0, c.dashCooldown - dt);
          if (c.dashTimer > 0) {
            c.dashTimer -= dt;
            if (c.dashTimer <= 0) c.isDashing = false;
          }

          const dashMult = c.isDashing ? 1.85 : 1.0;
          const desiredOmega = (c.targetSpeed / 100) * maxOmega * dashMult * c.direction;
          c.angularVelocity += (desiredOmega - c.angularVelocity) * Math.min(1, dt * 6);
          c.angle += c.angularVelocity * dt;

          // Instability / Overload
          if (c.targetSpeed > 82 || c.isDashing) {
            c.instability = Math.min(100, c.instability + (c.isDashing ? 22 : 12) * dt);
          } else {
            c.instability = Math.max(0, c.instability - 14 * dt);
          }

          if (c.instability >= 100) {
            finishLevel(false, 'Centrifuge Overheated! Excessive instability.');
          }
        }

        audioManager.updateCentrifugeHum(avgSpeed, !pausedRef.current && !ended);

        // Update collectors
        for (const col of collectors) {
          const cent = centrifuges[col.centrifugeIndex];
          col.innerRadius = cent.outerRadius - 14 * scale;
          col.outerRadius = cent.outerRadius + 16 * scale;
          col.startAngle += col.angularSpeed * dt;
          if (col.pulse > 0) col.pulse = Math.max(0, col.pulse - dt * 2.5);
        }

        // Update barriers
        for (const bar of barriers) {
          bar.angle += bar.angularSpeed * dt;
        }

        // Update ink spills
        for (let i = 0; i < inkSpills.length; i++) {
          const sp = inkSpills[i];
          const cfg = level.inkSpills[i];
          if (sp.moveOrbit) {
            sp.x = cfg.xRatio * width + Math.cos(timeElapsed * sp.moveOrbit.speed) * sp.moveOrbit.rx;
            sp.y = cfg.yRatio * height + Math.sin(timeElapsed * sp.moveOrbit.speed) * sp.moveOrbit.ry;
          } else {
            sp.x = cfg.xRatio * width;
            sp.y = cfg.yRatio * height;
          }

          if (timeElapsed < sp.cleanedUntil) {
            sp.active = false;
            sp.warning = false;
            sp.currentRadius = 0;
            continue;
          }

          sp.phase += sp.cycleSpeed * dt;
          const wave = Math.sin(sp.phase);
          sp.warning = wave > 0.15 && wave <= 0.45;
          sp.active = wave > 0.45;
          const targetR = sp.active ? sp.maxRadius * scale : sp.warning ? sp.maxRadius * 0.35 * scale : 0;
          sp.currentRadius += (targetR - sp.currentRadius) * Math.min(1, dt * 5);
        }

        // Update ores physics
        for (const ore of ores) {
          if (ore.collected) continue;
          const cent = centrifuges[ore.centrifugeIndex];
          const dx = ore.x - cent.x;
          const dy = ore.y - cent.y;
          const dist = Math.hypot(dx, dy) || 0.001;
          const nx = dx / dist;
          const ny = dy / dist;

          // Centrifugal force: F_c = omega^2 * r / mass
          const omega = cent.angularVelocity;
          const centrifugalAccel = (omega * omega * Math.max(dist, 24)) / ore.mass;
          // Tangential swirl from rotating fluid
          const tx = -ny;
          const ty = nx;
          const swirlAccel = omega * 42;

          ore.vx += (nx * centrifugalAccel * 1.15 + tx * swirlAccel) * dt;
          ore.vy += (ny * centrifugalAccel * 1.15 + ty * swirlAccel) * dt;

          // Drag
          ore.vx *= Math.pow(ore.drag, dt * 60);
          ore.vy *= Math.pow(ore.drag, dt * 60);

          ore.x += ore.vx * dt;
          ore.y += ore.vy * dt;

          // Trail
          ore.trail.push({ x: ore.x, y: ore.y });
          if (ore.trail.length > 10) ore.trail.shift();

          // Ink spill collision
          for (const sp of inkSpills) {
            if (!sp.active) continue;
            const dInk = Math.hypot(ore.x - sp.x, ore.y - sp.y);
            if (dInk < sp.currentRadius + ore.radius) {
              ore.vx *= 0.88;
              ore.vy *= 0.88;
              if (!ore.contaminated) {
                ore.contaminated = true;
                audioManager.playInkSpill();
                addFloatingText(ore.x, ore.y - 12, 'INKED!', '#a83232');
              }
            }
          }

          // Mechanical barrier collision
          for (const bar of barriers) {
            if (bar.centrifugeIndex !== ore.centrifugeIndex) continue;
            if (dist >= bar.innerRadius * scale && dist <= bar.outerRadius * scale) {
              const oreAngle = Math.atan2(dy, dx);
              const diff = Math.abs(Math.atan2(Math.sin(oreAngle - bar.angle), Math.cos(oreAngle - bar.angle)));
              if (diff < 0.14) {
                ore.vx *= -0.7;
                ore.vy *= -0.7;
                audioManager.playOreCollision();
                addSparks(ore.x, ore.y, '#c89b3c', 5);
              }
            }
          }

          // Outer collector ring detection
          if (dist >= cent.outerRadius - 12 * scale) {
            const oreAngle = Math.atan2(dy, dx);
            let hitCollector: CollectorRing | null = null;
            for (const col of collectors) {
              if (col.centrifugeIndex !== ore.centrifugeIndex) continue;
              if (angleInArc(oreAngle, col.startAngle, col.arcSpan)) {
                hitCollector = col;
                break;
              }
            }

            if (hitCollector) {
              totalAttempts++;
              if (hitCollector.acceptedType === ore.type) {
                ore.collected = true;
                correctAttempts++;
                combo++;
                hitCollector.collectedCount = Math.min(
                  hitCollector.targetCount,
                  hitCollector.collectedCount + 1
                );
                hitCollector.pulse = 1;
                const mult = 1 + Math.min(combo, 8) * 0.15;
                const pts = Math.round(ORE_SPECS[ore.type].points * mult * (ore.contaminated ? 0.6 : 1));
                score += pts;
                audioManager.playCollectorSuccess(combo);
                addSparks(ore.x, ore.y, ORE_SPECS[ore.type].color, 14);
                addFloatingText(
                  ore.x,
                  ore.y - 10,
                  combo > 1 ? `+${pts} (${combo}x)` : `+${pts}`,
                  '#f0c75e'
                );
              } else {
                // Wrong collector: bounce back into chamber
                totalAttempts++;
                combo = 0;
                ore.vx = -nx * 130;
                ore.vy = -ny * 130;
                ore.x = cent.x + nx * (cent.outerRadius - 22 * scale);
                ore.y = cent.y + ny * (cent.outerRadius - 22 * scale);
                audioManager.playCollectorWrong();
                addSparks(ore.x, ore.y, '#b83232', 8);
                addFloatingText(ore.x, ore.y - 10, 'WRONG RING', '#e05252');
              }
            } else {
              // Slide tangentially along outer rim toward collectors
              const tangentSpeed = Math.max(95, Math.hypot(ore.vx, ore.vy) * 0.9);
              ore.vx = tx * tangentSpeed * cent.direction - nx * 12;
              ore.vy = ty * tangentSpeed * cent.direction - ny * 12;
              ore.x = cent.x + nx * (cent.outerRadius - 14 * scale);
              ore.y = cent.y + ny * (cent.outerRadius - 14 * scale);
            }
          }
        }

        // Respawn any missing ores if a collector still needs them and queue is empty
        if (spawnQueue.length === 0 && ores.filter((o) => !o.collected).length < 3) {
          for (const col of collectors) {
            if (col.collectedCount < col.targetCount) {
              const activeOfType = ores.filter((o) => !o.collected && o.type === col.acceptedType).length;
              if (activeOfType < col.targetCount - col.collectedCount) {
                spawnQueue.push({ type: col.acceptedType, centrifugeIndex: col.centrifugeIndex });
              }
            }
          }
        }

        // Check win condition
        const allComplete = collectors.every((c) => c.collectedCount >= c.targetCount);
        if (allComplete) {
          finishLevel(true);
        }

        // Check time limit
        if (level.timeLimit > 0 && timeElapsed >= level.timeLimit) {
          finishLevel(false, 'Time limit expired before separation completed.');
        }

        // Update sparks & floating texts
        for (let i = sparks.length - 1; i >= 0; i--) {
          const s = sparks[i];
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          s.life -= dt;
          if (s.life <= 0) sparks.splice(i, 1);
        }
        for (let i = floatingTexts.length - 1; i >= 0; i--) {
          const ft = floatingTexts[i];
          ft.y -= 28 * dt;
          ft.life -= dt;
          if (ft.life <= 0) floatingTexts.splice(i, 1);
        }
        if (screenShake > 0) screenShake = Math.max(0, screenShake - 18 * dt);

        // Dust particles
        for (const d of dustParticles) {
          d.x += d.vx * dt;
          d.y += d.vy * dt;
          if (d.y < 0) d.y = height;
          if (d.x < 0) d.x = width;
          if (d.x > width) d.x = 0;
        }

        // Periodic HUD snapshot
        hudTimer += dt;
        if (hudTimer >= 0.08) {
          hudTimer = 0;
          const collectedTotal = collectors.reduce((s, c) => s + c.collectedCount, 0);
          const targetTotal = collectors.reduce((s, c) => s + c.targetCount, 0);
          const perfectRotation =
            avgSpeed >= level.idealSpeedRange[0] && avgSpeed <= level.idealSpeedRange[1];

          let tutorialHint: string | null = null;
          if (level.tutorialSteps && level.tutorialSteps.length > 0) {
            const stepIdx = Math.min(
              level.tutorialSteps.length - 1,
              Math.floor((collectedTotal / Math.max(1, targetTotal)) * level.tutorialSteps.length)
            );
            tutorialHint = level.tutorialSteps[stepIdx];
          }

          onHudUpdate({
            levelId: level.id,
            levelName: level.name,
            score: Math.round(score),
            combo,
            timeRemaining: level.timeLimit > 0 ? Math.max(0, Math.ceil(level.timeLimit - timeElapsed)) : 0,
            timeElapsed: Math.floor(timeElapsed),
            rotationBattery,
            rotationBatteryMax: level.rotationBatteryMax,
            dashBattery,
            dashBatteryMax: level.dashBatteryMax,
            speedPercent: Math.round(avgSpeed),
            direction: centrifuges[0].direction,
            instability: Math.round(centrifuges[0].instability),
            precisionMode,
            dashCooldown: centrifuges[0].dashCooldown,
            cleanupCharges,
            collectedTotal,
            targetTotal,
            accuracy: totalAttempts > 0 ? Math.round((correctAttempts / totalAttempts) * 100) : 100,
            tutorialHint,
            perfectRotation,
            collectorSummary: collectors.map((c) => ({
              type: c.acceptedType,
              collected: c.collectedCount,
              target: c.targetCount,
            })),
          });
        }
      }

      // ================= RENDER =================
      ctx.save();
      if (screenShake > 0) {
        ctx.translate((Math.random() - 0.5) * screenShake, (Math.random() - 0.5) * screenShake);
      }

      // Aged parchment studio background
      const bg = ctx.createRadialGradient(width * 0.5, height * 0.5, 50, width * 0.5, height * 0.5, Math.max(width, height) * 0.75);
      bg.addColorStop(0, '#2e2015');
      bg.addColorStop(0.6, '#1c130c');
      bg.addColorStop(1, '#0d0906');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // Subtle parchment dust
      for (const d of dustParticles) {
        ctx.fillStyle = `rgba(244, 232, 193, ${d.alpha})`;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
        ctx.fill();
      }

      const scale = getScale();

      // Draw Centrifuges
      for (const cent of centrifuges) {
        // Outer chamber shadow
        ctx.beginPath();
        ctx.arc(cent.x, cent.y, cent.outerRadius + 20 * scale, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
        ctx.fill();

        // Chamber glass base
        ctx.beginPath();
        ctx.arc(cent.x, cent.y, cent.outerRadius, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(20, 14, 10, 0.75)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(200, 155, 60, 0.35)';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Rotating spokes inside chamber
        ctx.save();
        ctx.translate(cent.x, cent.y);
        ctx.rotate(cent.angle);
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * cent.drumRadius, Math.sin(a) * cent.drumRadius);
          ctx.lineTo(Math.cos(a) * (cent.outerRadius - 14 * scale), Math.sin(a) * (cent.outerRadius - 14 * scale));
          ctx.strokeStyle = 'rgba(200, 155, 60, 0.14)';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }

        // Central brass drum
        ctx.beginPath();
        ctx.arc(0, 0, cent.drumRadius, 0, Math.PI * 2);
        const drumGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, cent.drumRadius);
        drumGrad.addColorStop(0, '#f0c75e');
        drumGrad.addColorStop(0.55, '#8c6239');
        drumGrad.addColorStop(1, '#3b2818');
        ctx.fillStyle = drumGrad;
        ctx.fill();
        ctx.strokeStyle = cent.instability > 75 ? '#e05252' : '#f0c75e';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Drum gear teeth
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(Math.cos(a) * (cent.drumRadius - 6 * scale), Math.sin(a) * (cent.drumRadius - 6 * scale), 3 * scale, 0, Math.PI * 2);
          ctx.fillStyle = '#14100c';
          ctx.fill();
        }
        ctx.restore();
      }

      // Draw Collectors
      for (const col of collectors) {
        const cent = centrifuges[col.centrifugeIndex];
        const spec = ORE_SPECS[col.acceptedType];
        const midR = (col.innerRadius + col.outerRadius) / 2;
        const thickness = col.outerRadius - col.innerRadius;

        ctx.beginPath();
        ctx.arc(cent.x, cent.y, midR, col.startAngle, col.startAngle + col.arcSpan);
        ctx.strokeStyle = spec.color;
        ctx.lineWidth = thickness + col.pulse * 8;
        ctx.globalAlpha = 0.25 + col.pulse * 0.45;
        ctx.stroke();
        ctx.globalAlpha = 1;

        // Filled progress arc
        const fillRatio = col.targetCount > 0 ? col.collectedCount / col.targetCount : 0;
        if (fillRatio > 0) {
          ctx.beginPath();
          ctx.arc(cent.x, cent.y, midR, col.startAngle, col.startAngle + col.arcSpan * fillRatio);
          ctx.strokeStyle = spec.color;
          ctx.lineWidth = thickness * 0.75;
          ctx.globalAlpha = 0.9;
          ctx.stroke();
          ctx.globalAlpha = 1;
        }

        // Label on collector
        const midAngle = col.startAngle + col.arcSpan / 2;
        const lx = cent.x + Math.cos(midAngle) * (col.outerRadius + 16 * scale);
        const ly = cent.y + Math.sin(midAngle) * (col.outerRadius + 16 * scale);
        ctx.fillStyle = spec.color;
        ctx.font = `600 ${Math.max(10, Math.round(11 * scale))}px "JetBrains Mono", monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${spec.label.toUpperCase()} ${col.collectedCount}/${col.targetCount}`, lx, ly);
      }

      // Draw Mechanical Barriers
      for (const bar of barriers) {
        const cent = centrifuges[bar.centrifugeIndex];
        ctx.beginPath();
        ctx.moveTo(
          cent.x + Math.cos(bar.angle) * bar.innerRadius * scale,
          cent.y + Math.sin(bar.angle) * bar.innerRadius * scale
        );
        ctx.lineTo(
          cent.x + Math.cos(bar.angle) * bar.outerRadius * scale,
          cent.y + Math.sin(bar.angle) * bar.outerRadius * scale
        );
        ctx.strokeStyle = '#c89b3c';
        ctx.lineWidth = 6 * scale;
        ctx.lineCap = 'round';
        ctx.stroke();
      }

      // Draw Ink Spills
      for (const sp of inkSpills) {
        if (sp.warning) {
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, sp.maxRadius * scale, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(224, 82, 82, 0.55)';
          ctx.setLineDash([6, 6]);
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.setLineDash([]);
        }
        if (sp.currentRadius > 2) {
          const inkGrad = ctx.createRadialGradient(sp.x, sp.y, 2, sp.x, sp.y, sp.currentRadius);
          inkGrad.addColorStop(0, 'rgba(10, 7, 5, 0.95)');
          inkGrad.addColorStop(0.7, 'rgba(35, 14, 18, 0.85)');
          inkGrad.addColorStop(1, 'rgba(107, 29, 36, 0)');
          ctx.fillStyle = inkGrad;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, sp.currentRadius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Draw Ores & Trails
      for (const ore of ores) {
        if (ore.collected) continue;
        const spec = ORE_SPECS[ore.type];

        // Trail
        if (ore.trail.length > 1) {
          ctx.beginPath();
          ctx.moveTo(ore.trail[0].x, ore.trail[0].y);
          for (let i = 1; i < ore.trail.length; i++) {
            ctx.lineTo(ore.trail[i].x, ore.trail[i].y);
          }
          ctx.strokeStyle = spec.glowColor;
          ctx.lineWidth = ore.radius * 0.6;
          ctx.globalAlpha = 0.35;
          ctx.stroke();
          ctx.globalAlpha = 1;
        }

        // Particle body
        ctx.beginPath();
        ctx.arc(ore.x, ore.y, ore.radius * scale, 0, Math.PI * 2);
        ctx.fillStyle = ore.contaminated ? '#592828' : spec.color;
        ctx.fill();
        ctx.strokeStyle = '#f4e8c1';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }

      // Draw Sparks
      for (const s of sparks) {
        ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Draw Floating Texts
      for (const ft of floatingTexts) {
        ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
        ctx.fillStyle = ft.color;
        ctx.font = 'bold 13px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(ft.text, ft.x, ft.y);
      }
      ctx.globalAlpha = 1;

      ctx.restore();
      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      audioManager.updateCentrifugeHum(0, false);
    };
  }, [level, onHudUpdate, onLevelEnd, onPauseRequest, onRestartRequest, controlActionsRef]);

  return <canvas ref={canvasRef} className="block w-full h-full touch-none" />;
};
