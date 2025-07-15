import { useState, useEffect, useRef, useCallback } from 'react';

interface TimerState {
    isRunning: boolean;
    isBreakTime: boolean;
    timeRemaining: number;
    sessionCount: number;
    totalTime: number;
}

export const useGrindTimer = () => {
    const [state, setState] = useState<TimerState>({
        isRunning: false,
        isBreakTime: false,
        timeRemaining: 10 * 60, // 10 minutes en secondes
        sessionCount: 0,
        totalTime: 0
    });

    const intervalRef = useRef<number | null>(null);
    const snapAudioRef = useRef<HTMLAudioElement | null>(null);
    const endAudioRef = useRef<HTMLAudioElement | null>(null);
    const startAudioRef = useRef<HTMLAudioElement | null>(null);
    const workerRef = useRef<Worker | null>(null);

    // Initialiser les fichiers audio et le Web Worker
    useEffect(() => {
        snapAudioRef.current = new Audio('/audio/snap.mp3');
        endAudioRef.current = new Audio('/audio/end.mp3');
        startAudioRef.current = new Audio('/audio/start.mp3');

        // Précharger les fichiers audio
        snapAudioRef.current.preload = 'auto';
        endAudioRef.current.preload = 'auto';
        startAudioRef.current.preload = 'auto';

        // Initialiser le Web Worker
        workerRef.current = new Worker('/timer-worker.js');

        workerRef.current.onmessage = (e) => {
            const { type } = e.data;
            if (type === 'TICK') {
                // Le worker nous envoie un tick, mettre à jour le timer
                tick();
            }
        };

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
            if (workerRef.current) {
                workerRef.current.terminate();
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
                    const newSessionCount = prevState.sessionCount + 1;

                    // Jouer le son des 10 minutes
                    playTenMinuteSound();

                    // Vérifier si c'est l'heure (6 sessions de 10 minutes = 1 heure)
                    if (newSessionCount % 6 === 0) {
                        // C'est l'heure ! Pause de 5 minutes
                        playHourSound();
                        return {
                            ...prevState,
                            isBreakTime: true,
                            timeRemaining: 5 * 60, // 5 minutes de pause
                            sessionCount: newSessionCount,
                            totalTime: newTotalTime
                        };
                    } else {
                        // Continuer avec une nouvelle session de 10 minutes
                        return {
                            ...prevState,
                            timeRemaining: 10 * 60,
                            sessionCount: newSessionCount,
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

    const startTimer = useCallback(() => {
        setState(prev => ({ ...prev, isRunning: true }));
        if (workerRef.current) {
            workerRef.current.postMessage({ type: 'START' });
        }
    }, []);

    const pauseTimer = useCallback(() => {
        setState(prev => ({ ...prev, isRunning: false }));
        if (workerRef.current) {
            workerRef.current.postMessage({ type: 'PAUSE' });
        }
    }, []);

    const resetTimer = useCallback(() => {
        setState({
            isRunning: false,
            isBreakTime: false,
            timeRemaining: 10 * 60,
            sessionCount: 0,
            totalTime: 0
        });
        if (workerRef.current) {
            workerRef.current.postMessage({ type: 'RESET' });
        }
    }, []);

    const skipBreak = useCallback(() => {
        if (state.isBreakTime) {
            playStartSound();
            setState(prev => ({
                ...prev,
                isBreakTime: false,
                timeRemaining: 10 * 60, // Reprendre avec une nouvelle session de 10 minutes
                isRunning: true
            }));
            if (workerRef.current) {
                workerRef.current.postMessage({ type: 'START' });
            }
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

    return {
        ...state,
        startTimer,
        pauseTimer,
        resetTimer,
        skipBreak,
        formatTime,
        formatTotalTime
    };
};
