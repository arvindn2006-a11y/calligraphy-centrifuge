class AudioManager {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicVolume = 0.45;
  private sfxVolume = 0.7;
  private muted = false;
  private musicPlaying = false;
  private musicInterval: number | null = null;
  private humOsc: OscillatorNode | null = null;
  private humGain: GainNode | null = null;

  public init(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.musicGain = this.ctx.createGain();
    this.sfxGain = this.ctx.createGain();
    this.musicGain.connect(this.ctx.destination);
    this.sfxGain.connect(this.ctx.destination);
    this.applyVolumes();
  }

  public setVolumes(music: number, sfx: number, muted: boolean): void {
    this.musicVolume = music;
    this.sfxVolume = sfx;
    this.muted = muted;
    this.applyVolumes();
  }

  private applyVolumes(): void {
    if (!this.ctx || !this.musicGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.musicGain.gain.setTargetAtTime(this.muted ? 0 : this.musicVolume * 0.28, now, 0.05);
    this.sfxGain.gain.setTargetAtTime(this.muted ? 0 : this.sfxVolume * 0.45, now, 0.05);
  }

  public startMusic(): void {
    this.init();
    if (!this.ctx || !this.musicGain || this.musicPlaying) return;
    this.musicPlaying = true;

    // Ancient mechanical laboratory ambient motif (Dorian / Phrygian plucked & drone notes)
    const notes = [146.83, 174.61, 220.0, 261.63, 220.0, 196.0, 174.61, 164.81];
    let step = 0;

    const playStep = () => {
      if (!this.ctx || !this.musicGain || !this.musicPlaying) return;
      if (this.ctx.state === 'suspended') return;
      const now = this.ctx.currentTime;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(notes[step % notes.length], now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.16, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.4);

      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 1.45);

      // Subtle mechanical tick every 2 steps
      if (step % 2 === 0) {
        const tick = this.ctx.createOscillator();
        const tickGain = this.ctx.createGain();
        tick.type = 'sine';
        tick.frequency.setValueAtTime(880, now);
        tick.frequency.exponentialRampToValueAtTime(220, now + 0.03);
        tickGain.gain.setValueAtTime(0.05, now);
        tickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
        tick.connect(tickGain);
        tickGain.connect(this.musicGain);
        tick.start(now);
        tick.stop(now + 0.05);
      }

      step++;
    };

    playStep();
    this.musicInterval = window.setInterval(playStep, 1200);
  }

  public stopMusic(): void {
    this.musicPlaying = false;
    if (this.musicInterval !== null) {
      clearInterval(this.musicInterval);
      this.musicInterval = null;
    }
  }

  public updateCentrifugeHum(speedPercent: number, active: boolean): void {
    if (!this.ctx || !this.sfxGain) return;
    if (!active || speedPercent <= 2) {
      if (this.humGain) {
        this.humGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.08);
      }
      return;
    }

    if (!this.humOsc || !this.humGain) {
      this.humOsc = this.ctx.createOscillator();
      this.humGain = this.ctx.createGain();
      this.humOsc.type = 'sawtooth';
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 240;
      this.humOsc.connect(filter);
      filter.connect(this.humGain);
      this.humGain.connect(this.sfxGain);
      this.humGain.gain.value = 0.0001;
      this.humOsc.start();
    }

    const now = this.ctx.currentTime;
    const freq = 55 + (speedPercent / 100) * 95;
    this.humOsc.frequency.setTargetAtTime(freq, now, 0.08);
    this.humGain.gain.setTargetAtTime(0.04 + (speedPercent / 100) * 0.06, now, 0.08);
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.3
  ): void {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playMenuClick(): void {
    this.playTone(520, 680, 0.06, 'triangle', 0.22);
  }

  public playCentrifugeStart(): void {
    this.playTone(110, 220, 0.25, 'triangle', 0.28);
  }

  public playDash(): void {
    this.playTone(220, 660, 0.22, 'sawtooth', 0.25);
  }

  public playOreCollision(): void {
    this.playTone(340, 180, 0.05, 'sine', 0.12);
  }

  public playCollectorSuccess(combo: number): void {
    const base = 440 + Math.min(combo, 10) * 45;
    this.playTone(base, base * 1.25, 0.18, 'triangle', 0.32);
  }

  public playCollectorWrong(): void {
    this.playTone(190, 110, 0.25, 'sawtooth', 0.26);
  }

  public playBatteryWarning(): void {
    this.playTone(620, 480, 0.12, 'square', 0.14);
  }

  public playInkSpill(): void {
    this.playTone(150, 75, 0.2, 'sine', 0.2);
  }

  public playInkCleanup(): void {
    this.playTone(320, 780, 0.22, 'sine', 0.28);
  }

  public playLevelComplete(): void {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const chord = [440, 554.37, 659.25, 880];
    chord.forEach((freq, idx) => {
      setTimeout(() => this.playTone(freq, freq, 0.35, 'triangle', 0.28), idx * 90);
    });
  }

  public playGameOver(): void {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const chord = [293.66, 261.63, 220.0, 174.61];
    chord.forEach((freq, idx) => {
      setTimeout(() => this.playTone(freq, freq * 0.92, 0.35, 'sawtooth', 0.22), idx * 110);
    });
  }
}

export const audioManager = new AudioManager();
