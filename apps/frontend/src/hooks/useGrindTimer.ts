import { useState, useEffect, useRef, useCallback } from 'react';
import { sessionsApi } from '../services/api';
import type { SessionResponse } from '@bdogrindtimer/shared';

interface TimerState {
    isRunning: boolean;
    isBreakTime: boolean;
    timeRemaining: number;
    sessionCount: number;
    totalTime: number;
    currentHourCount: number; // Compteur pour les 6 périodes de 10 minutes
    resetTrigger: number; // Trigger pour le reset des loots
    sessionCreatedTrigger: number; // Trigger pour notifier la création d'une nouvelle session
    currentSession: SessionResponse | null; // Session active du backend
    loading: boolean;
    error: string | null;
}

export const useGrindTimer = () => {
    const [state, setState] = useState<TimerState>({
        isRunning: false,
        isBreakTime: false,
        timeRemaining: 10 * 60, // 10 minutes en secondes
        sessionCount: 0,
        totalTime: 0,
        currentHourCount: 0,
        resetTrigger: 0,
        sessionCreatedTrigger: 0,
        currentSession: null,
        loading: false,
        error: null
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

    // Créer une nouvelle session
    const createSession = useCallback(async () => {
        setState(prev => ({ ...prev, loading: true, error: null }));
        try {
            const newSession = await sessionsApi.create({
                startTime: new Date().toISOString()
            });
            setState(prev => ({
                ...prev,
                currentSession: newSession,
                sessionCreatedTrigger: prev.sessionCreatedTrigger + 1, // Incrémenter le trigger
                loading: false
            }));
            return newSession;
        } catch (error) {
            console.error('Erreur lors de la création de session:', error);
            setState(prev => ({
                ...prev,
                loading: false,
                error: 'Impossible de créer une nouvelle session'
            }));
            return null;
        }
    }, []);

    // Terminer la session actuelle
    const endCurrentSession = useCallback(async () => {
        if (!state.currentSession) return;

        setState(prev => ({ ...prev, loading: true, error: null }));
        try {
            await sessionsApi.update(state.currentSession.id, {
                endTime: new Date().toISOString(),
                totalDuration: state.totalTime,
                isActive: false
            });
            setState(prev => ({
                ...prev,
                currentSession: null,
                loading: false
            }));
        } catch (error) {
            console.error('Erreur lors de la fin de session:', error);
            setState(prev => ({
                ...prev,
                loading: false,
                error: 'Impossible de terminer la session'
            }));
        }
    }, [state.currentSession, state.totalTime]);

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
        // Si pas de session active, en créer une nouvelle
        if (!state.currentSession) {
            const newSession = await createSession();
            if (!newSession) return; // Échec de création
        }
        setState(prev => ({ ...prev, isRunning: true }));

        // Mettre à jour immédiatement le statut dans le backend
        if (state.currentSession) {
            try {
                await sessionsApi.update(state.currentSession.id, {
                    isActive: true,
                    totalDuration: state.totalTime
                });
            } catch (error) {
                console.error('Erreur lors de la mise à jour de démarrage:', error);
            }
        }
    }, [state.currentSession, createSession, state.totalTime]);

    const pauseTimer = useCallback(async () => {
        setState(prev => ({ ...prev, isRunning: false }));

        // Sauvegarder immédiatement lors de la pause
        if (state.currentSession) {
            try {
                await sessionsApi.update(state.currentSession.id, {
                    totalDuration: state.totalTime,
                    isActive: false
                });
            } catch (error) {
                console.error('Erreur lors de la sauvegarde de pause:', error);
            }
        }
    }, [state.currentSession, state.totalTime]);

    const resetTimer = useCallback(async () => {
        // Supprimer la session active lors du reset
        if (state.currentSession) {
            try {
                // D'abord terminer la session pour la rendre inactive
                await sessionsApi.update(state.currentSession.id, {
                    endTime: new Date().toISOString(),
                    totalDuration: state.totalTime,
                    isActive: false
                });

                // Puis la supprimer
                await sessionsApi.delete(state.currentSession.id);
                console.log('Session terminée et supprimée lors du reset:', state.currentSession.id);
            } catch (error) {
                console.error('Erreur lors de la suppression de session:', error);
                // En cas d'erreur, terminer la session normalement sans la supprimer
                await endCurrentSession();
            }
        }

        setState({
            isRunning: false,
            isBreakTime: false,
            timeRemaining: 10 * 60,
            sessionCount: 0,
            totalTime: 0,
            currentHourCount: 0,
            resetTrigger: state.resetTrigger + 1, // Incrémente pour déclencher le reset du LootTracker
            sessionCreatedTrigger: state.sessionCreatedTrigger, // Garder la valeur actuelle
            currentSession: null,
            loading: false,
            error: null
        });
    }, [state.currentSession, state.totalTime, state.resetTrigger, state.sessionCreatedTrigger, endCurrentSession]);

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

    // Charger la session active au démarrage
    useEffect(() => {
        const loadActiveSession = async () => {
            setState(prev => ({ ...prev, loading: true, error: null }));
            try {
                // Charger la session active (l'endpoint /active a été modifié pour inclure les sessions en pause)
                const latestSession = await sessionsApi.getActive();
                if (latestSession) {
                    // Utiliser totalDuration de la session backend comme source de vérité
                    const totalSeconds = latestSession.totalDuration;

                    // Calculer les sessions d'1h complètes (3600s chacune)
                    const completedHours = Math.floor(totalSeconds / 3600);
                    const secondsInCurrentHour = totalSeconds % 3600;

                    // Dans chaque heure : 6 périodes de 10min (600s) + 1 pause de 5min (300s)
                    // Total par heure : 6*600 + 300 = 3900s, mais on compte seulement 3600s (1h effective)
                    // Les pauses ne comptent pas dans le temps total

                    // Calculer combien de périodes complètes de 10min dans l'heure actuelle
                    const completedPeriodsInHour = Math.floor(secondsInCurrentHour / 600);
                    const secondsInCurrentPeriod = secondsInCurrentHour % 600;

                    let isInBreak = false;
                    let timeRemaining: number;
                    let currentHourCount: number;

                    if (completedPeriodsInHour >= 6) {
                        // On a fait 6 périodes, donc on est en pause
                        isInBreak = true;
                        currentHourCount = 6; // On affiche qu'on a complété 6 périodes
                        timeRemaining = 300; // 5 minutes de pause complètes

                        // Note: La pause ne consomme pas de temps du totalDuration
                        // donc on reste en pause jusqu'à ce que l'utilisateur skip ou que ça se termine naturellement
                    } else {
                        // On est dans une période normale de 10 minutes
                        isInBreak = false;
                        currentHourCount = completedPeriodsInHour;
                        timeRemaining = 600 - secondsInCurrentPeriod; // Temps restant dans la période actuelle

                        // Si on a exactement fini une période, on démarre la suivante
                        if (timeRemaining === 0) {
                            timeRemaining = 600;
                        }
                    }

                    setState(prev => ({
                        ...prev,
                        currentSession: latestSession,
                        isRunning: latestSession.isActive,
                        totalTime: totalSeconds,
                        sessionCount: completedHours,
                        currentHourCount: currentHourCount,
                        timeRemaining: timeRemaining,
                        isBreakTime: isInBreak,
                        loading: false
                    }));
                } else {
                    setState(prev => ({ ...prev, loading: false }));
                }
            } catch (error) {
                console.error('Erreur lors du chargement de la session active:', error);
                setState(prev => ({
                    ...prev,
                    loading: false,
                    error: 'Impossible de charger la session active'
                }));
            }
        };

        loadActiveSession();
    }, []);

    // Sauvegarder le totalTime vers le backend périodiquement
    useEffect(() => {
        if (!state.currentSession || !state.isRunning) return;

        const saveInterval = setInterval(async () => {
            try {
                await sessionsApi.update(state.currentSession!.id, {
                    totalDuration: state.totalTime,
                    isActive: state.isRunning
                });
            } catch (error) {
                console.error('Erreur lors de la sauvegarde:', error);
            }
        }, 5000); // Sauvegarder toutes les 5 secondes

        return () => clearInterval(saveInterval);
    }, [state.currentSession, state.isRunning, state.totalTime]);

    return {
        ...state,
        startTimer,
        pauseTimer,
        resetTimer,
        skipBreak,
        formatTime,
        formatTotalTime,
        createSession,
        endCurrentSession
    };
};
