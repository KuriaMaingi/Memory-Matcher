class SoundManager {
  private ctx: AudioContext | null = null;
  private bgmInterval: number | null = null;
  public isMuted = true; // Start muted to comply with browser autoplay policies

  private init() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  playMatch() {
    if (this.isMuted) return;
    this.init();
    const now = this.ctx!.currentTime;
    
    [523.25, 659.25, 783.99, 1046.50].forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.connect(gain);
      gain.connect(this.ctx!.destination);
      
      osc.type = 'sine';
      osc.frequency.value = freq;
      
      gain.gain.setValueAtTime(0, now + i * 0.1);
      gain.gain.linearRampToValueAtTime(0.1, now + i * 0.1 + 0.02);
      gain.gain.linearRampToValueAtTime(0, now + i * 0.1 + 0.1);
      
      osc.start(now + i * 0.1);
      osc.stop(now + i * 0.1 + 0.1);
    });
  }

  playMismatch() {
    if (this.isMuted) return;
    this.init();
    const now = this.ctx!.currentTime;
    
    const osc = this.ctx!.createOscillator();
    const gain = this.ctx!.createGain();
    osc.connect(gain);
    gain.connect(this.ctx!.destination);
    
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(200, now);
    osc.frequency.exponentialRampToValueAtTime(100, now + 0.2);
    
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.1, now + 0.02);
    gain.gain.linearRampToValueAtTime(0, now + 0.2);
    
    osc.start(now);
    osc.stop(now + 0.2);
  }

  playWin() {
    if (this.isMuted) return;
    this.init();
    const now = this.ctx!.currentTime;
    
    const notes = [
      { f: 523.25, t: 0, d: 0.1 },
      { f: 659.25, t: 0.1, d: 0.1 },
      { f: 783.99, t: 0.2, d: 0.1 },
      { f: 1046.50, t: 0.3, d: 0.4 },
    ];
    
    notes.forEach(({ f, t, d }) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.connect(gain);
      gain.connect(this.ctx!.destination);
      
      osc.type = 'square';
      osc.frequency.value = f;
      
      gain.gain.setValueAtTime(0, now + t);
      gain.gain.linearRampToValueAtTime(0.1, now + t + 0.02);
      gain.gain.linearRampToValueAtTime(0, now + t + d);
      
      osc.start(now + t);
      osc.stop(now + t + d);
    });
  }

  private isDisco = false;

  setDiscoMode(isDisco: boolean) {
    this.isDisco = isDisco;
    if (!this.isMuted) {
      // Restart BGM to apply the new track
      this.toggleBGM(false);
      this.toggleBGM(true);
    }
  }

  toggleBGM(play: boolean) {
    if (this.isMuted) play = false;
    
    if (play) {
      this.init();
      if (this.bgmInterval) return;
      
      const standardNotes = [261.63, 329.63, 392.00, 523.25, 392.00, 329.63];
      const discoNotes = [
        261.63, 261.63, 311.13, 349.23, // C4, C4, Eb4, F4
        261.63, 261.63, 349.23, 392.00  // C4, C4, F4, G4
      ];
      
      let step = 0;
      
      const intervalTime = this.isDisco ? 250 : 400; // Faster for disco
      
      this.bgmInterval = window.setInterval(() => {
        if (this.isMuted) return;
        const now = this.ctx!.currentTime;
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        
        osc.connect(gain);
        gain.connect(this.ctx!.destination);
        
        const notes = this.isDisco ? discoNotes : standardNotes;
        
        osc.type = this.isDisco ? 'square' : 'sine'; // More synth-like for disco
        osc.frequency.value = notes[step % notes.length];
        
        gain.gain.setValueAtTime(0, now);
        
        if (this.isDisco) {
          // Punchy disco bass/synth envelope
          gain.gain.linearRampToValueAtTime(0.05, now + 0.05);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
          osc.start(now);
          osc.stop(now + 0.2);
        } else {
          gain.gain.linearRampToValueAtTime(0.03, now + 0.1);
          gain.gain.linearRampToValueAtTime(0, now + 0.4);
          osc.start(now);
          osc.stop(now + 0.4);
        }
        
        step++;
      }, intervalTime);
    } else {
      if (this.bgmInterval) {
        clearInterval(this.bgmInterval);
        this.bgmInterval = null;
      }
    }
  }

  setMuted(muted: boolean) {
    this.isMuted = muted;
    if (muted) {
      this.toggleBGM(false);
    } else {
      this.toggleBGM(true);
    }
  }
}

export const sounds = new SoundManager();
