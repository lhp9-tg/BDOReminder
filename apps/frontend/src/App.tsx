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
    currentSessionId,
    sessionError,
    sessionLoading,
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
          
          {/* Status de connexion */}
          <div className="connection-status">
            {sessionLoading && <span className="status loading">🔄 Connexion...</span>}
            {sessionError && <span className="status error">❌ Erreur: {sessionError}</span>}
            {!sessionLoading && !sessionError && currentSessionId && (
              <span className="status connected">✅ Session: {currentSessionId.slice(0, 8)}</span>
            )}
            {!sessionLoading && !sessionError && !currentSessionId && (
              <span className="status idle">⚪ Prêt</span>
            )}
          </div>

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
            <h3>Checklist Préparation</h3>
            <ul className="checklist">
              <li>
                <input type="checkbox" id="buff-repas" />
                <label htmlFor="buff-repas">🍽️ Buff Repas + Élixirs</label>
              </li>
              <li>
                <input type="checkbox" id="pets" />
                <label htmlFor="pets">🐾 Pets</label>
              </li>
              <li>
                <input type="checkbox" id="buffs-tente" />
                <label htmlFor="buffs-tente">🏕️ Buffs Tente</label>
              </li>
              <li>
                <input type="checkbox" id="pierre-alchimie" />
                <label htmlFor="pierre-alchimie">🔮 Pierre d'alchimie</label>
              </li>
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
