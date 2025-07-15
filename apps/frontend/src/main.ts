import './style.css'
import { GrindTimer } from './timer'

// Initialize the timer application
document.querySelector<HTMLDivElement>('#app')!.innerHTML = `
  <div class="timer-container">
    <h1>BDO Grind Timer</h1>
    <div class="timer-display">
      <div class="time-section">
        <h2>Session Time</h2>
        <div id="sessionTime" class="time">00:00:00</div>
      </div>
      <div class="time-section">
        <h2>Next Break</h2>
        <div id="nextBreak" class="time">00:00:00</div>
      </div>
    </div>
    <div class="controls">
      <button id="startBtn" class="btn primary">Start Timer</button>
      <button id="pauseBtn" class="btn secondary" disabled>Pause</button>
      <button id="resetBtn" class="btn danger">Reset</button>
    </div>
    <div class="status">
      <div id="status" class="status-text">Ready to start</div>
      <div id="nextSound" class="next-sound">Next sound in: 10:00</div>
    </div>
    <div class="settings">
      <h3>Settings</h3>
      <div class="setting-group">
        <label for="volume">Volume:</label>
        <input type="range" id="volume" min="0" max="100" value="50">
        <span id="volumeDisplay">50%</span>
      </div>
    </div>
  </div>
`

// Initialize the timer
const timer = new GrindTimer()
timer.init()
