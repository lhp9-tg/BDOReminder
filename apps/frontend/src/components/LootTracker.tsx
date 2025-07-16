import React, { useState, useEffect, useCallback } from 'react';
import { sessionsApi, lootItemsApi, buffStatesApi } from '../services/api';
import type { SessionResponse } from '@bdogrindtimer/shared';
import './LootTracker.css';

interface LootTrackerProps {
    resetTrigger?: number;
}

const GRINDING_SPOTS = {
    'tshira-ruins': {
        name: 'Ruines de Tshira',
        items: [
            'Viande de serpent',
            'Viande de scorpion',
            'Gemme noire',
            'Éclat de cristal noir tranchant'
        ]
    },
    'gorgo-rocky-belt': {
        name: 'Ceinture rocheuse de Gorgo',
        items: []
    },
    'ancado-coast': {
        name: "Côte d'Ancado",
        items: []
    }
};

export const LootTracker = ({ resetTrigger }: LootTrackerProps) => {
    const [selectedSpot, setSelectedSpot] = useState<string>('tshira-ruins');
    const [sessions, setSessions] = useState<SessionResponse[]>([]);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [hasStarted, setHasStarted] = useState(false);
    const [activeSession, setActiveSession] = useState<SessionResponse | null>(null);
    const [lootValues, setLootValues] = useState<{ [sessionId: string]: { [itemName: string]: string } }>({});
    const [agrisValues, setAgrisValues] = useState<{ [sessionId: string]: boolean }>({});
    // État pour stocker les IDs des items existants pour optimiser les updates
    const [existingLootItems, setExistingLootItems] = useState<{ [sessionId: string]: { [itemName: string]: string } }>({});

    const currentSpot = GRINDING_SPOTS[selectedSpot as keyof typeof GRINDING_SPOTS];

    // Charger les sessions avec pagination
    const loadSessions = useCallback(async () => {
        try {
            const response = await sessionsApi.getPaginated({
                page: currentPage,
                limit: 10,
                location: selectedSpot
            });

            // Vérifier s'il y a une session active
            const active = await sessionsApi.getActive();
            setActiveSession(active);

            // Intégrer la session active dans la liste si elle n'y est pas
            let finalSessions = [...response.sessions];
            if (active && !response.sessions.find(s => s.id === active.id)) {
                // Ajouter la session active et trier par created_at DESC pour maintenir l'ordre chronologique
                finalSessions = [active, ...response.sessions].sort((a, b) =>
                    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
                );
            }

            setSessions(finalSessions);
            setTotalPages(response.pagination.totalPages);

            // Charger les données de loot pour toutes les sessions
            await loadLootData(finalSessions);
        } catch (error) {
            console.error('Erreur lors du chargement des sessions:', error);
        }
    }, [currentPage, selectedSpot]);

    // Charger les données de loot existantes
    const loadLootData = useCallback(async (sessionsList: SessionResponse[]) => {
        try {
            const newLootValues: { [sessionId: string]: { [itemName: string]: string } } = {};
            const newAgrisValues: { [sessionId: string]: boolean } = {};
            const newExistingLootItems: { [sessionId: string]: { [itemName: string]: string } } = {};

            console.log('Chargement des données pour', sessionsList.length, 'sessions');

            for (const session of sessionsList) {
                console.log('Chargement session:', session.id);

                // Charger les loot items
                try {
                    const lootItems = await lootItemsApi.getBySession(session.id);
                    console.log('Loot items reçus pour session', session.id, ':', lootItems);
                    newLootValues[session.id] = {};
                    newExistingLootItems[session.id] = {};
                    // L'API retourne directement un array, pas un objet avec une propriété lootItems
                    lootItems.forEach(item => {
                        newLootValues[session.id][item.itemName] = item.quantity.toString();
                        newExistingLootItems[session.id][item.itemName] = item.id;
                    });
                } catch (error) {
                    // Pas d'items pour cette session, ignorer
                    console.log('Pas de loot items pour la session:', session.id, error);
                    newLootValues[session.id] = {};
                    newExistingLootItems[session.id] = {};
                }

                // Charger l'état Agris
                try {
                    const buffStates = await buffStatesApi.getBySession(session.id);
                    console.log('Buff states reçus pour session', session.id, ':', buffStates);
                    // L'API retourne directement un array, pas un objet avec une propriété buffStates
                    const agrisState = buffStates.find(buff => buff.buffName === 'agris');
                    newAgrisValues[session.id] = agrisState?.isActive || false;
                } catch (error) {
                    // Pas de buff states pour cette session, ignorer
                    console.log('Pas de buff states pour la session:', session.id, error);
                    newAgrisValues[session.id] = false;
                }
            }

            console.log('Données chargées - lootValues:', newLootValues);
            console.log('Données chargées - existingLootItems:', newExistingLootItems);

            setLootValues(prev => ({ ...prev, ...newLootValues }));
            setAgrisValues(prev => ({ ...prev, ...newAgrisValues }));
            setExistingLootItems(prev => ({ ...prev, ...newExistingLootItems }));
        } catch (error) {
            console.error('Erreur lors du chargement des données de loot:', error);
        }
    }, []);

    // Charger les sessions au changement de page ou de spot
    useEffect(() => {
        loadSessions();
    }, [loadSessions]);

    // Modifier la condition hasStarted pour utiliser les sessions ou la session active
    useEffect(() => {
        if (sessions.length > 0 || activeSession) {
            setHasStarted(true);
        }
    }, [sessions, activeSession]);

    // Réinitialiser lors du reset
    useEffect(() => {
        if (resetTrigger) {
            setHasStarted(false);
            setActiveSession(null);
            setLootValues({});
            setAgrisValues({});
            setExistingLootItems({});
            // Recharger les sessions après reset
            loadSessions();
        }
    }, [resetTrigger, loadSessions]);

    // Fonctions pour gérer les changements de valeurs
    const handleLootValueChange = async (sessionId: string, itemName: string, value: string) => {
        // Permettre seulement les chiffres
        if (/^\d*$/.test(value)) {
            setLootValues(prev => ({
                ...prev,
                [sessionId]: {
                    ...prev[sessionId],
                    [itemName]: value
                }
            }));

            // Sauvegarder immédiatement si c'est la session active
            if (activeSession && sessionId === activeSession.id) {
                try {
                    const quantity = parseInt(value) || 0;
                    const existingItemId = existingLootItems[sessionId]?.[itemName];

                    if (existingItemId) {
                        // Mettre à jour l'item existant
                        if (quantity > 0) {
                            await lootItemsApi.update(existingItemId, {
                                quantity: quantity
                            });
                            console.log('Loot mis à jour:', sessionId, itemName, value);
                        } else {
                            // Supprimer l'item si quantité = 0
                            await lootItemsApi.delete(existingItemId);
                            // Retirer de notre état local
                            setExistingLootItems(prev => {
                                const newState = { ...prev };
                                if (newState[sessionId]) {
                                    delete newState[sessionId][itemName];
                                }
                                return newState;
                            });
                            console.log('Loot supprimé:', sessionId, itemName);
                        }
                    } else if (quantity > 0) {
                        // Créer un nouvel item seulement si quantité > 0
                        const newItem = await lootItemsApi.create({
                            sessionId: sessionId,
                            itemName: itemName,
                            quantity: quantity,
                            agrisUsed: false
                        });
                        // Stocker l'ID pour les futures updates
                        setExistingLootItems(prev => ({
                            ...prev,
                            [sessionId]: {
                                ...prev[sessionId],
                                [itemName]: newItem.id
                            }
                        }));
                        console.log('Loot créé:', sessionId, itemName, value);
                    }
                } catch (error) {
                    console.error('Erreur lors de la sauvegarde du loot:', error);
                }
            }
        }
    };

    // Gérer le focus sur les inputs (enlever le 0 par défaut)
    const handleLootInputFocus = (sessionId: string, itemName: string, e: React.FocusEvent<HTMLInputElement>) => {
        const currentValue = getLootValue(sessionId, itemName);
        if (currentValue === '0') {
            e.target.select(); // Sélectionner tout le texte pour le remplacer facilement
        }
    };

    // Gérer la perte de focus (remettre 0 si vide)
    const handleLootInputBlur = (sessionId: string, itemName: string, e: React.FocusEvent<HTMLInputElement>) => {
        const currentValue = e.target.value.trim();
        if (currentValue === '' || currentValue === '0') {
            setLootValues(prev => ({
                ...prev,
                [sessionId]: {
                    ...prev[sessionId],
                    [itemName]: '0'
                }
            }));
        }
    };

    const handleAgrisChange = async (sessionId: string, checked: boolean) => {
        setAgrisValues(prev => ({
            ...prev,
            [sessionId]: checked
        }));

        // Sauvegarder immédiatement si c'est la session active
        if (activeSession && sessionId === activeSession.id) {
            try {
                await buffStatesApi.createOrUpdate({
                    sessionId: sessionId,
                    buffName: 'agris',
                    isActive: checked
                });
                console.log('État Agris sauvegardé:', sessionId, checked);
            } catch (error) {
                console.error('Erreur lors de la sauvegarde Agris:', error);
            }
        }
    };

    // Obtenir la valeur d'un loot pour une session et un item
    const getLootValue = (sessionId: string, itemName: string): string => {
        return lootValues[sessionId]?.[itemName] || '0';
    };

    // Obtenir l'état Agris pour une session
    const getAgrisValue = (sessionId: string): boolean => {
        return agrisValues[sessionId] || false;
    };

    // Vérifier si une session est modifiable (seulement la session active)
    const isSessionEditable = (sessionId: string): boolean => {
        return activeSession?.id === sessionId;
    };

    // Formater la date d'une session en français
    const formatSessionDate = (session: SessionResponse): string => {
        const date = new Date(session.startTime || session.createdAt);
        return date.toLocaleDateString('fr-FR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    if (selectedSpot !== 'tshira-ruins') {
        return (
            <div className="loot-tracker">
                <div className="loot-header">
                    <h3>📊 Suivi des Loots</h3>
                    <select
                        value={selectedSpot}
                        onChange={(e) => setSelectedSpot(e.target.value)}
                        className="spot-selector"
                    >
                        {Object.entries(GRINDING_SPOTS).map(([key, spot]) => (
                            <option key={key} value={key}>{spot.name}</option>
                        ))}
                    </select>
                </div>
                <div className="not-implemented">
                    <p>Cette zone n'est pas encore implémentée</p>
                </div>
            </div>
        );
    }

    return (
        <div className="loot-tracker">
            <div className="loot-header">
                <h3>📊 Suivi des Loots</h3>
                <div className="header-controls">
                    <select
                        value={selectedSpot}
                        onChange={(e) => setSelectedSpot(e.target.value)}
                        className="spot-selector"
                    >
                        {Object.entries(GRINDING_SPOTS).map(([key, spot]) => (
                            <option key={key} value={key}>{spot.name}</option>
                        ))}
                    </select>
                </div>
            </div>

            {!hasStarted ? (
                <div className="waiting-message">
                    <p>Démarrez le timer pour commencer le suivi des loots</p>
                </div>
            ) : (
                <div className="loot-table-container">
                    <table className="loot-table">
                        <thead>
                            <tr>
                                <th className="session-header">Session</th>
                                {currentSpot.items.map(itemName => (
                                    <th key={itemName} className="item-header">
                                        {itemName}
                                    </th>
                                ))}
                                <th className="agris-header">Agris</th>
                            </tr>
                        </thead>
                        <tbody>
                            {/* Afficher toutes les sessions dans l'ordre chronologique */}
                            {sessions.map(session => (
                                <tr key={session.id}>
                                    <td className="session-name">
                                        {formatSessionDate(session)}{session.isActive ? ' (Active)' : ''}
                                    </td>
                                    {currentSpot.items.map(itemName => (
                                        <td key={`${session.id}-${itemName}`} className="loot-input-cell">
                                            <input
                                                type="text"
                                                inputMode="numeric"
                                                pattern="[0-9]*"
                                                value={getLootValue(session.id, itemName)}
                                                onChange={(e) => handleLootValueChange(session.id, itemName, e.target.value)}
                                                onFocus={(e) => handleLootInputFocus(session.id, itemName, e)}
                                                onBlur={(e) => handleLootInputBlur(session.id, itemName, e)}
                                                readOnly={!isSessionEditable(session.id)}
                                                className={`loot-input ${!isSessionEditable(session.id) ? 'readonly' : ''}`}
                                            />
                                        </td>
                                    ))}
                                    <td className="agris-input-cell">
                                        <input
                                            type="checkbox"
                                            checked={getAgrisValue(session.id)}
                                            onChange={(e) => handleAgrisChange(session.id, e.target.checked)}
                                            disabled={!isSessionEditable(session.id)}
                                            className={`agris-checkbox ${!isSessionEditable(session.id) ? 'disabled' : ''}`}
                                        />
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>

                    {totalPages > 1 && (
                        <div className="pagination-controls" style={{
                            display: 'flex',
                            justifyContent: 'center',
                            alignItems: 'center',
                            gap: '12px',
                            marginTop: '20px',
                            padding: '15px',
                            borderTop: '1px solid #e9ecef'
                        }}>
                            <button
                                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                disabled={currentPage === 1}
                                style={{
                                    padding: '8px 16px',
                                    border: currentPage === 1 ? '1px solid #e9ecef' : '1px solid #667eea',
                                    borderRadius: '10px',
                                    background: currentPage === 1
                                        ? 'linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%)'
                                        : 'linear-gradient(135deg, #667eea 0%, #5a67d8 100%)',
                                    color: currentPage === 1 ? '#6c757d' : '#fff',
                                    cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                                    fontSize: '14px',
                                    fontWeight: '600',
                                    transition: 'all 0.2s ease',
                                    boxShadow: currentPage === 1
                                        ? 'none'
                                        : '0 2px 4px rgba(102, 126, 234, 0.2)',
                                    transform: currentPage === 1 ? 'none' : 'translateY(0)'
                                }}
                                onMouseEnter={(e) => {
                                    if (currentPage !== 1) {
                                        e.currentTarget.style.transform = 'translateY(-1px)';
                                        e.currentTarget.style.boxShadow = '0 5px 15px rgba(102, 126, 234, 0.3)';
                                    }
                                }}
                                onMouseLeave={(e) => {
                                    if (currentPage !== 1) {
                                        e.currentTarget.style.transform = 'translateY(0)';
                                        e.currentTarget.style.boxShadow = '0 2px 4px rgba(102, 126, 234, 0.2)';
                                    }
                                }}
                            >
                                ← Précédent
                            </button>

                            <div style={{
                                margin: '0 16px',
                                fontSize: '14px',
                                color: '#2c3e50',
                                fontWeight: '600',
                                background: 'linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%)',
                                padding: '8px 16px',
                                borderRadius: '20px',
                                border: '1px solid #dee2e6',
                                boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.1)'
                            }}>
                                Page {currentPage} sur {totalPages}
                            </div>

                            <button
                                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                                disabled={currentPage === totalPages}
                                style={{
                                    padding: '8px 16px',
                                    border: currentPage === totalPages ? '1px solid #e9ecef' : '1px solid #667eea',
                                    borderRadius: '10px',
                                    background: currentPage === totalPages
                                        ? 'linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%)'
                                        : 'linear-gradient(135deg, #667eea 0%, #5a67d8 100%)',
                                    color: currentPage === totalPages ? '#6c757d' : '#fff',
                                    cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
                                    fontSize: '14px',
                                    fontWeight: '600',
                                    transition: 'all 0.2s ease',
                                    boxShadow: currentPage === totalPages
                                        ? 'none'
                                        : '0 2px 4px rgba(102, 126, 234, 0.2)',
                                    transform: currentPage === totalPages ? 'none' : 'translateY(0)'
                                }}
                                onMouseEnter={(e) => {
                                    if (currentPage !== totalPages) {
                                        e.currentTarget.style.transform = 'translateY(-1px)';
                                        e.currentTarget.style.boxShadow = '0 5px 15px rgba(102, 126, 234, 0.3)';
                                    }
                                }}
                                onMouseLeave={(e) => {
                                    if (currentPage !== totalPages) {
                                        e.currentTarget.style.transform = 'translateY(0)';
                                        e.currentTarget.style.boxShadow = '0 2px 4px rgba(102, 126, 234, 0.2)';
                                    }
                                }}
                            >
                                Suivant →
                            </button>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};
