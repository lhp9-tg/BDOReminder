import { useState, useEffect, useCallback } from 'react';
import { lootItemsApi, buffStatesApi } from '../services/api';
import type { SessionResponse, LootItemResponse, BuffStateResponse } from '@bdogrindtimer/shared';
import './LootTracker.css';

interface LootTrackerProps {
    sessionCount: number;
    isRunning: boolean;
    resetTrigger?: number;
    currentSession: SessionResponse | null;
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

export const LootTracker = ({ sessionCount, isRunning, resetTrigger, currentSession }: LootTrackerProps) => {
    const [selectedSpot, setSelectedSpot] = useState<string>('tshira-ruins');
    const [lootItems, setLootItems] = useState<LootItemResponse[]>([]);
    const [loading, setLoading] = useState(false);
    const [hasStarted, setHasStarted] = useState(false);
    const [agrisActive, setAgrisActive] = useState(false);

    const currentSpot = GRINDING_SPOTS[selectedSpot as keyof typeof GRINDING_SPOTS];

    // Charger les loot items depuis l'API
    const loadLootItems = useCallback(async () => {
        if (!currentSession) return;
        
        setLoading(true);
        try {
            const items = await lootItemsApi.getBySession(currentSession.id);
            setLootItems(items);

            // Charger aussi le statut Agris depuis l'API buff-states
            const buffStates = await buffStatesApi.getBySession(currentSession.id);
            const agrisBuff = buffStates.find(buff => buff.buffName === 'agris');
            setAgrisActive(agrisBuff?.isActive ?? false);
        } catch (error) {
            console.error('Erreur lors du chargement des loot items:', error);
        } finally {
            setLoading(false);
        }
    }, [currentSession]);

    // Charger les items au changement de session
    useEffect(() => {
        loadLootItems();
    }, [loadLootItems]);

    // Créer ou mettre à jour un loot item (sans agris, c'est géré au niveau session maintenant)
    const updateLootItem = useCallback(async (itemName: string, quantity: number) => {
        if (!currentSession) return;

        try {
            // Chercher si l'item existe déjà
            const existingItem = lootItems.find(item => item.itemName === itemName);
            
            if (existingItem) {
                // Mettre à jour l'item existant (garder l'ancien agris pour compatibilité backend)
                const updatedItem = await lootItemsApi.update(existingItem.id, {
                    quantity,
                    agrisUsed: existingItem.agrisUsed // Garder l'ancienne valeur
                });
                setLootItems(prev => prev.map(item => 
                    item.id === existingItem.id ? updatedItem : item
                ));
            } else {
                // Créer un nouvel item (agris défaut à false, géré au niveau session)
                const newItem = await lootItemsApi.create({
                    sessionId: currentSession.id,
                    itemName,
                    quantity,
                    agrisUsed: false // Valeur par défaut, ignorée
                });
                setLootItems(prev => [...prev, newItem]);
            }
        } catch (error) {
            console.error('Erreur lors de la mise à jour du loot item:', error);
        }
    }, [currentSession, lootItems]);

    // Obtenir la quantité d'un item pour affichage
    const getItemQuantity = useCallback((itemName: string) => {
        const item = lootItems.find(item => item.itemName === itemName);
        return item?.quantity || 0;
    }, [lootItems]);

    // Détecter le début d'une nouvelle session
    useEffect(() => {
        if (currentSession && !hasStarted) {
            setHasStarted(true);
        }
    }, [currentSession, hasStarted]);

    // Réinitialiser lors du reset
    useEffect(() => {
        if (resetTrigger) {
            setLootItems([]);
            setHasStarted(false);
            setAgrisActive(false); // Reset aussi l'état Agris
        }
    }, [resetTrigger]);

    const updateLootValue = async (sessionNumber: number, itemName: string, value: string) => {
        // Permettre seulement les chiffres
        const cleanValue = value.replace(/[^0-9]/g, '');
        const numValue = parseInt(cleanValue) || 0;
        
        await updateLootItem(itemName, numValue);
    };

    const updateAgrisValue = async (sessionNumber: number, checked: boolean) => {
        if (!currentSession) return;
        
        try {
            // Mettre à jour le buff state Agris au niveau session
            await buffStatesApi.createOrUpdate({
                sessionId: currentSession.id,
                buffName: 'agris',
                isActive: checked
            });
            
            // Mettre à jour l'état local
            setAgrisActive(checked);
        } catch (error) {
            console.error('Erreur lors de la mise à jour du statut Agris:', error);
        }
    };

    const getSessionNumbers = () => {
        // Pour l'API backend, on affiche juste la session courante
        return [sessionCount || 1];
    };

    const resetCurrentSession = useCallback(async () => {
        if (!currentSession) return;
        
        // Supprimer tous les loot items de la session courante
        try {
            const deletePromises = lootItems.map(item => 
                lootItemsApi.delete(item.id)
            );
            await Promise.all(deletePromises);
            setLootItems([]);
        } catch (error) {
            console.error('Erreur lors du reset de session:', error);
        }
    }, [currentSession, lootItems]);

    // Exposer la fonction de reset via le callback
    useEffect(() => {
        if (resetTrigger && resetTrigger > 0) {
            resetCurrentSession();
        }
    }, [resetTrigger, resetCurrentSession]);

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
                            {getSessionNumbers().map(sessionNum => (
                                <tr key={sessionNum}>
                                    <td className="session-name">S{sessionNum}</td>
                                    {currentSpot.items.map(itemName => (
                                        <td key={`${sessionNum}-${itemName}`} className="loot-input-cell">
                                            <input
                                                type="text"
                                                inputMode="numeric"
                                                pattern="[0-9]*"
                                                value={getItemQuantity(itemName)}
                                                onChange={(e) => updateLootValue(sessionNum, itemName, e.target.value)}
                                                className="loot-input"
                                            />
                                        </td>
                                    ))}
                                    <td className="agris-input-cell">
                                        <input
                                            type="checkbox"
                                            checked={agrisActive}
                                            onChange={(e) => updateAgrisValue(sessionNum, e.target.checked)}
                                            className="agris-checkbox"
                                        />
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
};
