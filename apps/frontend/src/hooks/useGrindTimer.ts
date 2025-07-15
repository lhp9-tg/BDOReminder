import { useState, useEffect, useRef, useCallback } from 'react';
import { useGrindSessions } from './useGrindSessions';

interface TimerState {
    isRunning: boolean;
    isBreakTime: boolean;
    timeRemaining: number;
    sessionCount: number;
    totalTime: number;
    currentHourCount: number; // Compteur pour les 6 périodes de 10 minutes
    resetTrigger: number; // Trigger pour le reset des loots
}

export const useGrindTimer = () => {
    const {
        currentSession,
        createSession,
        updateCurrentSession,
        endCurrentSession,
        error: sessionError,
        isLoading: sessionLoading,
    } = useGrindSessions();
    const [state, setState] = useState<TimerState>({
        isRunning: false,
        isBreakTime: false,
        timeRemaining: 10 * 60, // 10 minutes en secondes
        sessionCount: 0,
        totalTime: 0,
        currentHourCount: 0,
        resetTrigger: 0
    });

    const intervalRef = useRef<NodeJS.Timeout | null>(null);
    const snapAudioRef = useRef<HTMLAudioElement | null>(null);
    const endAudioRef = useRef<HTMLAudioElement | null>(null);
    const startAudioRef = useRef<HTMLAudioElement | null>(null);

    // Initialiser les fichiers audio
    useEffect(() => {
        snapAudioRef.current = new Audio('/audio/snap.mp3');
        endAudioRef.current = new Audio('/audio/end.mp3');
        startAudioRef.current = new Audio('/audio/start.mp3');

        // Précharger les fichiers audio
        snapAudioRef.current.preload = 'auto';
        endAudioRef.current.preload = 'auto';
        startAudioRef.current.preload = 'auto';

        return () => {
            if (snapAudioRef.current) {
                snapAudioRef.current.src = '';
            }
            if (endAudioRef.current) {
                endAudioRef.current.src = '';
            }
            if (startAudioRef.current) {
                startAudioRef.current.src = '';
            }
        };
    }, []);

    // Son pour les 10 minutes (snap.mp3)
    const playTenMinuteSound = useCallback(() => {
        if (snapAudioRef.current) {
            snapAudioRef.current.currentTime = 0;
            snapAudioRef.current.play().catch(error => {
                console.error('Erreur lors de la lecture de snap.mp3:', error);
            });
        }
    }, []);

    // Son pour l'heure (end.mp3)
    const playHourSound = useCallback(() => {
        if (endAudioRef.current) {
            endAudioRef.current.currentTime = 0;
            endAudioRef.current.play().catch((error: any) => {
                console.error('Erreur lors de la lecture de end.mp3:', error);
            });
        }
    }, []);

    // Son pour le début d'une nouvelle session après pause (start.mp3)
    const playStartSound = useCallback(() => {
        if (startAudioRef.current) {
            startAudioRef.current.currentTime = 0;
            startAudioRef.current.play().catch((error: any) => {
                console.error('Erreur lors de la lecture de start.mp3:', error);
            });
        }
    }, []);

    const tick = useCallback(() => {
        setState(prevState => {
            if (!prevState.isRunning) return prevState;

            const newTimeRemaining = prevState.timeRemaining - 1;
            const newTotalTime = prevState.totalTime + 1;

            // Si le temps est écoulé
            if (newTimeRemaining <= 0) {
                if (prevState.isBreakTime) {
                    // Fin de la pause, reprendre le travail
                    playStartSound();
                    return {
                        ...prevState,
                        isBreakTime: false,
                        timeRemaining: 10 * 60, // 10 minutes
                        totalTime: newTotalTime
                    };
                } else {
                    // Fin d'une session de 10 minutes
                    const newCurrentHourCount = prevState.currentHourCount + 1;

                    // Jouer le son des 10 minutes
                    playTenMinuteSound();

                    // Vérifier si c'est l'heure (6 sessions de 10 minutes = 1 heure)
                    if (newCurrentHourCount % 6 === 0) {
                        // C'est l'heure ! Pause de 5 minutes et nouvelle session d'1 heure
                        playHourSound();
                        return {
                            ...prevState,
                            isBreakTime: true,
                            timeRemaining: 5 * 60, // 5 minutes de pause
                            sessionCount: prevState.sessionCount + 1, // Nouvelle session d'1 heure
                            currentHourCount: newCurrentHourCount,
                            totalTime: newTotalTime
                        };
                    } else {
                        // Continuer avec une nouvelle session de 10 minutes dans la même heure
                        return {
                            ...prevState,
                            timeRemaining: 10 * 60,
                            currentHourCount: newCurrentHourCount,
                            totalTime: newTotalTime
                        };
                    }
                }
            }

            return {
                ...prevState,
                timeRemaining: newTimeRemaining,
                totalTime: newTotalTime
            };
        });
    }, [playTenMinuteSound, playHourSound, playStartSound]);

    useEffect(() => {
        if (state.isRunning) {
            intervalRef.current = setInterval(tick, 1000);
        } else {
            if (intervalRef.current) {
                clearInterval(intervalRef.current);
                intervalRef.current = null;
            }
        }

        return () => {
            if (intervalRef.current) {
                clearInterval(intervalRef.current);
            }
        };
    }, [state.isRunning, tick]);

    const startTimer = useCallback(async () => {
        // Créer une nouvelle session si elle n'existe pas
        if (!currentSession) {
            await createSession();
        }
        setState(prev => ({ ...prev, isRunning: true }));
    }, [currentSession, createSession]);

    const pauseTimer = useCallback(async () => {
        setState(prev => ({ ...prev, isRunning: false }));
        
        // Mettre à jour la session avec le temps total
        if (currentSession) {
            await updateCurrentSession({
                totalDuration: state.totalTime,
            });
        }
    }, [currentSession, updateCurrentSession, state.totalTime]);

    const resetTimer = useCallback(async () => {
        // Terminer la session actuelle si elle existe
        if (currentSession) {
            await endCurrentSession();
        }
        
        setState({
            isRunning: false,
            isBreakTime: false,
            timeRemaining: 10 * 60,
            sessionCount: 0,
            totalTime: 0,
            currentHourCount: 0,
            resetTrigger: state.resetTrigger + 1 // Incrémente pour déclencher le reset du LootTracker
        });
    }, [currentSession, endCurrentSession, state.resetTrigger]);

    const skipBreak = useCallback(() => {
        if (state.isBreakTime) {
            playStartSound();
            setState(prev => ({
                ...prev,
                isBreakTime: false,
                timeRemaining: 10 * 60, // Reprendre avec une nouvelle session de 10 minutes
                isRunning: true
            }));
        }
    }, [state.isBreakTime, playStartSound]);

    const formatTime = useCallback((seconds: number): string => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }, []);

    const formatTotalTime = useCallback((seconds: number): string => {
        const hours = Math.floor(seconds / 3600);
        const mins = Math.floor((seconds % 3600) / 60);
        return `${hours}h ${mins.toString().padStart(2, '0')}m`;
    }, []);

    // Mettre à jour la session avec le temps total toutes les 30 secondes
    useEffect(() => {
        if (state.isRunning && currentSession && state.totalTime > 0) {
            const updateInterval = setInterval(async () => {
                await updateCurrentSession({
                    totalDuration: state.totalTime,
                });
            }, 30000); // Toutes les 30 secondes

            return () => clearInterval(updateInterval);
        }
    }, [state.isRunning, state.totalTime, currentSession, updateCurrentSession]);

    return {
        ...state,
        currentSessionId: currentSession?.id || null,
        sessionError,
        sessionLoading,
        startTimer,
        pauseTimer,
        resetTimer,
        skipBreak,
        formatTime,
        formatTotalTime
    };
};
