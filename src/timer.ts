export class GrindTimer {
  private worker: Worker | null = null;
  private isRunning = false;
  private isBreakTime = false;
  private currentSessionTime = 0;
  private totalSessionsCompleted = 0;
  
  // Audio elements
  private snapAudio: HTMLAudioElement;
  private endAudio: HTMLAudioElement;
  private startAudio: HTMLAudioElement;
  
  // DOM elements
  private sessionTimeEl!: HTMLElement;
  private nextBreakEl!: HTMLElement;
  private statusEl!: HTMLElement;
  private nextSoundEl!: HTMLElement;
  private startBtn!: HTMLButtonElement;
  private pauseBtn!: HTMLButtonElement;
  private resetBtn!: HTMLButtonElement;
  private volumeSlider!: HTMLInputElement;
  private volumeDisplay!: HTMLElement;

  constructor() {
    // Initialize audio
    this.snapAudio = new Audio('/audio/snap.mp3');
    this.endAudio = new Audio('/audio/end.mp3');
    this.startAudio = new Audio('/audio/start.mp3');
    
    // Preload audio
    this.snapAudio.preload = 'auto';
    this.endAudio.preload = 'auto';
    this.startAudio.preload = 'auto';
    
    // Set initial volume
    this.setVolume(0.5);
  }

  init() {
    // Get DOM elements
    this.sessionTimeEl = document.getElementById('sessionTime')!;
    this.nextBreakEl = document.getElementById('nextBreak')!;
    this.statusEl = document.getElementById('status')!;
    this.nextSoundEl = document.getElementById('nextSound')!;
    this.startBtn = document.getElementById('startBtn') as HTMLButtonElement;
    this.pauseBtn = document.getElementById('pauseBtn') as HTMLButtonElement;
    this.resetBtn = document.getElementById('resetBtn') as HTMLButtonElement;
    this.volumeSlider = document.getElementById('volume') as HTMLInputElement;
    this.volumeDisplay = document.getElementById('volumeDisplay')!;

    // Initialize Web Worker
    this.worker = new Worker('/timer-worker.js');
    this.worker.onmessage = this.handleWorkerMessage.bind(this);

    // Bind event listeners
    this.startBtn.addEventListener('click', () => this.start());
    this.pauseBtn.addEventListener('click', () => this.pause());
    this.resetBtn.addEventListener('click', () => this.reset());
    this.volumeSlider.addEventListener('input', (e) => {
      const volume = parseInt((e.target as HTMLInputElement).value) / 100;
      this.setVolume(volume);
      this.volumeDisplay.textContent = `${Math.round(volume * 100)}%`;
    });

    // Update display
    this.updateDisplay();
  }

  private handleWorkerMessage(e: MessageEvent) {
    const { type } = e.data;
    
    if (type === 'TICK') {
      this.handleTick();
    }
  }

  private handleTick() {
    if (!this.isRunning) return;

    this.currentSessionTime++;
    
    // Check for 10-minute intervals (600 seconds)
    if (this.currentSessionTime % 600 === 0) {
      this.totalSessionsCompleted++;
      this.playSnapSound();
      
      // Check if it's time for a break (every 6 sessions = 1 hour)
      if (this.totalSessionsCompleted % 6 === 0) {
        this.startBreak();
      }
    }
    
    // Check if break time is over (5 minutes = 300 seconds)
    if (this.isBreakTime && this.currentSessionTime >= 300) {
      this.endBreak();
    }

    this.updateDisplay();
  }

  private startBreak() {
    this.isBreakTime = true;
    this.currentSessionTime = 0;
    this.playEndSound();
    this.statusEl.textContent = 'Break Time! (5 minutes)';
  }

  private endBreak() {
    this.isBreakTime = false;
    this.currentSessionTime = 0;
    this.playStartSound();
    this.statusEl.textContent = 'Back to grinding!';
  }

  private playSnapSound() {
    this.snapAudio.currentTime = 0;
    this.snapAudio.play().catch(console.error);
  }

  private playEndSound() {
    this.endAudio.currentTime = 0;
    this.endAudio.play().catch(console.error);
  }

  private playStartSound() {
    this.startAudio.currentTime = 0;
    this.startAudio.play().catch(console.error);
  }

  private setVolume(volume: number) {
    this.snapAudio.volume = volume;
    this.endAudio.volume = volume;
    this.startAudio.volume = volume;
  }

  private updateDisplay() {
    // Update session time
    const sessionMins = Math.floor(this.currentSessionTime / 60);
    const sessionSecs = this.currentSessionTime % 60;
    this.sessionTimeEl.textContent = `${sessionMins.toString().padStart(2, '0')}:${sessionSecs.toString().padStart(2, '0')}`;

    // Calculate time until next break
    const sessionsUntilBreak = 6 - (this.totalSessionsCompleted % 6);
    const timeUntilBreak = this.isBreakTime 
      ? 300 - this.currentSessionTime // 5 minutes break remaining
      : (sessionsUntilBreak * 600) - this.currentSessionTime; // Time until next break
    
    const breakMins = Math.floor(timeUntilBreak / 60);
    const breakSecs = timeUntilBreak % 60;
    this.nextBreakEl.textContent = `${breakMins.toString().padStart(2, '0')}:${breakSecs.toString().padStart(2, '0')}`;

    // Update next sound time
    const timeUntilSound = this.isBreakTime 
      ? 300 - this.currentSessionTime // Time until break ends
      : 600 - (this.currentSessionTime % 600); // Time until next 10-minute mark
    
    const soundMins = Math.floor(timeUntilSound / 60);
    const soundSecs = timeUntilSound % 60;
    this.nextSoundEl.textContent = `Next sound in: ${soundMins.toString().padStart(2, '0')}:${soundSecs.toString().padStart(2, '0')}`;

    // Update status
    if (this.isRunning) {
      if (this.isBreakTime) {
        this.statusEl.textContent = `Break Time - ${Math.floor((300 - this.currentSessionTime) / 60)}:${String((300 - this.currentSessionTime) % 60).padStart(2, '0')} remaining`;
      } else {
        this.statusEl.textContent = `Session ${this.totalSessionsCompleted + 1} - Keep grinding!`;
      }
    }
  }

  start() {
    if (!this.isRunning) {
      this.isRunning = true;
      this.worker?.postMessage({ type: 'START' });
      
      this.startBtn.disabled = true;
      this.pauseBtn.disabled = false;
      this.statusEl.textContent = 'Timer started!';
    }
  }

  pause() {
    if (this.isRunning) {
      this.isRunning = false;
      this.worker?.postMessage({ type: 'PAUSE' });
      
      this.startBtn.disabled = false;
      this.pauseBtn.disabled = true;
      this.statusEl.textContent = 'Timer paused';
    }
  }

  reset() {
    this.isRunning = false;
    this.isBreakTime = false;
    this.currentSessionTime = 0;
    this.totalSessionsCompleted = 0;
    
    this.worker?.postMessage({ type: 'RESET' });
    
    this.startBtn.disabled = false;
    this.pauseBtn.disabled = true;
    this.statusEl.textContent = 'Ready to start';
    
    this.updateDisplay();
  }

  destroy() {
    this.worker?.terminate();
    this.worker = null;
  }
}
