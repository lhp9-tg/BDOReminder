import { useState, useEffect, useCallback } from 'react';
import { grindSessionService, type GrindSession } from '../services/api';

interface UseGrindSessionsReturn {
  sessions: GrindSession[];
  currentSession: GrindSession | null;
  isLoading: boolean;
  error: string | null;
  createSession: () => Promise<GrindSession | null>;
  updateCurrentSession: (updates: Partial<GrindSession>) => Promise<void>;
  endCurrentSession: () => Promise<void>;
  deleteSession: (id: string) => Promise<void>;
  refreshSessions: () => Promise<void>;
}

export const useGrindSessions = (): UseGrindSessionsReturn => {
  const [sessions, setSessions] = useState<GrindSession[]>([]);
  const [currentSession, setCurrentSession] = useState<GrindSession | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Charger toutes les sessions
  const refreshSessions = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      const response = await grindSessionService.getSessions();
      
      if (response.success && response.data) {
        setSessions(response.data);
        
        // Trouver la session active actuelle
        const activeSession = response.data.find(session => session.isActive);
        setCurrentSession(activeSession || null);
      } else {
        setError(response.error || 'Erreur lors du chargement des sessions');
      }
    } catch (err) {
      setError('Erreur réseau lors du chargement des sessions');
      console.error('Error refreshing sessions:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Créer une nouvelle session
  const createSession = useCallback(async (): Promise<GrindSession | null> => {
    setError(null);
    
    try {
      // Terminer la session actuelle si elle existe
      if (currentSession) {
        await endCurrentSession();
      }

      const response = await grindSessionService.createSession();
      
      if (response.success && response.data) {
        const newSession = response.data;
        setCurrentSession(newSession);
        setSessions(prev => [newSession, ...prev]);
        return newSession;
      } else {
        setError(response.error || 'Erreur lors de la création de la session');
        return null;
      }
    } catch (err) {
      setError('Erreur réseau lors de la création de la session');
      console.error('Error creating session:', err);
      return null;
    }
  }, [currentSession]);

  // Mettre à jour la session actuelle
  const updateCurrentSession = useCallback(async (updates: Partial<GrindSession>) => {
    if (!currentSession) return;
    
    setError(null);
    
    try {
      const response = await grindSessionService.updateSession(currentSession.id, updates);
      
      if (response.success && response.data) {
        const updatedSession = response.data;
        setCurrentSession(updatedSession);
        setSessions(prev => 
          prev.map(session => 
            session.id === updatedSession.id ? updatedSession : session
          )
        );
      } else {
        setError(response.error || 'Erreur lors de la mise à jour de la session');
      }
    } catch (err) {
      setError('Erreur réseau lors de la mise à jour de la session');
      console.error('Error updating session:', err);
    }
  }, [currentSession]);

  // Terminer la session actuelle
  const endCurrentSession = useCallback(async () => {
    if (!currentSession) return;
    
    setError(null);
    
    try {
      const updates = {
        endTime: new Date().toISOString(),
        isActive: false,
      };
      
      const response = await grindSessionService.updateSession(currentSession.id, updates);
      
      if (response.success && response.data) {
        const updatedSession = response.data;
        setCurrentSession(null);
        setSessions(prev => 
          prev.map(session => 
            session.id === updatedSession.id ? updatedSession : session
          )
        );
      } else {
        setError(response.error || 'Erreur lors de la fin de la session');
      }
    } catch (err) {
      setError('Erreur réseau lors de la fin de la session');
      console.error('Error ending session:', err);
    }
  }, [currentSession]);

  // Supprimer une session
  const deleteSession = useCallback(async (id: string) => {
    setError(null);
    
    try {
      const response = await grindSessionService.deleteSession(id);
      
      if (response.success) {
        setSessions(prev => prev.filter(session => session.id !== id));
        
        if (currentSession && currentSession.id === id) {
          setCurrentSession(null);
        }
      } else {
        setError(response.error || 'Erreur lors de la suppression de la session');
      }
    } catch (err) {
      setError('Erreur réseau lors de la suppression de la session');
      console.error('Error deleting session:', err);
    }
  }, [currentSession]);

  // Charger les sessions au montage du composant
  useEffect(() => {
    refreshSessions();
  }, [refreshSessions]);

  return {
    sessions,
    currentSession,
    isLoading,
    error,
    createSession,
    updateCurrentSession,
    endCurrentSession,
    deleteSession,
    refreshSessions,
  };
};
