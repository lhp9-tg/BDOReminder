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
    formatTotalTime,
    loading,
    error,
    currentSession
  } = useGrindTimer();

  return (
    <div className="app">
      <div className="app-container">
        <div className="timer-container">
          <h1>BDO Grind Timer</h1>

          {error && (
            <div className="error-message" style={{
              backgroundColor: '#ffebee',
              color: '#c62828',
              padding: '10px',
              borderRadius: '4px',
              marginBottom: '15px'
            }}>
              ⚠️ {error}
            </div>
          )}

          {loading && (
            <div className="loading-indicator" style={{
              textAlign: 'center',
              padding: '10px',
              color: '#666'
            }}>
              🔄 Chargement...
            </div>
          )}

          {currentSession && (
            <div className="session-info" style={{
              backgroundColor: '#e8f5e8',
              padding: '10px',
              borderRadius: '4px',
              marginBottom: '15px',
              fontSize: '14px',
              color: '#2e7d32'
            }}>
              📊 Session active: {currentSession.id.substring(0, 8)}...
            </div>
          )}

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
          <LootTracker
            sessionCount={sessionCount}
            isRunning={isRunning}
            resetTrigger={resetTrigger}
            currentSession={currentSession}
          />
        </div>
      </div>
    </div>
  )
}

export default App
