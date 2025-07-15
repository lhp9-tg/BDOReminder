import { useGrindTimer } from './hooks/useGrindTimer'
import { LootTracker } from './components/LootTracker'
import './App.css'

function App() {
  const {
    isRunning,
    isBreakTime,
    timeRemaining,
    sessionCount,
    totalTime,
    currentHourCount,
    resetTrigger,
    startTimer,
    pauseTimer,
    resetTimer,
    skipBreak,
    formatTime,
    formatTotalTime
  } = useGrindTimer();

  return (
    <div className="app">
      <div className="app-container">
        <div className="timer-container">
          <h1>BDO Grind Timer</h1>

          <div className={`timer-display ${isBreakTime ? 'break-time' : ''}`}>
            <div className="current-timer">
              <h2>{isBreakTime ? 'Pause' : 'Session'}</h2>
              <div className="time">{formatTime(timeRemaining)}</div>
            </div>
          </div>

          <div className="controls">
            {!isRunning ? (
              <button className="start-btn" onClick={startTimer}>
                Démarrer
              </button>
            ) : (
              <button className="pause-btn" onClick={pauseTimer}>
                Pause
              </button>
            )}
            <button className="reset-btn" onClick={resetTimer}>
              Reset
            </button>
            {isBreakTime && (
              <button className="skip-btn" onClick={skipBreak}>
                Skip Break
              </button>
            )}
          </div>

          <div className="stats">
            <div className="stat">
              <span className="label">Sessions d'1h complétées:</span>
              <span className="value">{sessionCount}</span>
            </div>
            <div className="stat">
              <span className="label">Temps total:</span>
              <span className="value">{formatTotalTime(totalTime)}</span>
            </div>
            <div className="stat">
              <span className="label">Prochaine pause:</span>
              <span className="value">
                {currentHourCount === 0 ? '6 périodes' : `${6 - (currentHourCount % 6)} périodes`}
              </span>
            </div>
          </div>

          <div className="info">
            <h3>Comment ça marche ?</h3>
            <ul>
              <li>🔔 Son toutes les 10 minutes</li>
              <li>⏰ Pause de 5 minutes toutes les heures (6 sessions)</li>
              <li>🎵 Son différent pour les pauses</li>
            </ul>
          </div>
        </div>

        <div className="loot-container">
          <LootTracker sessionCount={sessionCount} isRunning={isRunning} resetTrigger={resetTrigger} />
        </div>
      </div>
    </div>
  )
}

export default App
