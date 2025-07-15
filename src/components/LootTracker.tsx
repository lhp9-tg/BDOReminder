import { useState, useEffect, useCallback } from 'react';
import './LootTracker.css';

interface LootData {
    [sessionNumber: number]: {
        [itemName: string]: number;
    };
}

interface AgrisData {
    [sessionNumber: number]: boolean;
}

interface LootTrackerProps {
    sessionCount: number;
    isRunning: boolean;
    resetTrigger?: number; // Trigger pour déclencher le reset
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

export const LootTracker = ({ sessionCount, isRunning, resetTrigger }: LootTrackerProps) => {
    const [selectedSpot, setSelectedSpot] = useState<string>('tshira-ruins');
    const [lootData, setLootData] = useState<LootData>({});
    const [agrisData, setAgrisData] = useState<AgrisData>({});
    const [hasStarted, setHasStarted] = useState(false);

    const currentSpot = GRINDING_SPOTS[selectedSpot as keyof typeof GRINDING_SPOTS];

    // Détecter le début d'une nouvelle session
    useEffect(() => {
        if (isRunning && !hasStarted) {
            setHasStarted(true);
        }
    }, [isRunning, hasStarted]);

    // Ajouter automatiquement une nouvelle session quand le sessionCount augmente
    useEffect(() => {
        if (hasStarted && sessionCount > 0) {
            setLootData(prev => {
                if (!prev[sessionCount]) {
                    const newSession: { [itemName: string]: number } = {};
                    currentSpot.items.forEach(item => {
                        newSession[item] = 0;
                    });
                    return {
                        ...prev,
                        [sessionCount]: newSession
                    };
                }
                return prev;
            });
        }
    }, [sessionCount, hasStarted, currentSpot.items]);

    // Initialiser la première session dès le début
    useEffect(() => {
        if (hasStarted && currentSpot.items.length > 0) {
            setLootData(prev => {
                const currentSession = sessionCount || 1;
                if (!prev[currentSession]) {
                    const newSession: { [itemName: string]: number } = {};
                    currentSpot.items.forEach(item => {
                        newSession[item] = 0;
                    });
                    return {
                        ...prev,
                        [currentSession]: newSession
                    };
                }
                return prev;
            });
        }
    }, [hasStarted, currentSpot.items, sessionCount]);

    const updateLootValue = (sessionNumber: number, itemName: string, value: string) => {
        // Permettre seulement les chiffres
        const cleanValue = value.replace(/[^0-9]/g, '');
        const numValue = parseInt(cleanValue) || 0;
        setLootData(prev => ({
            ...prev,
            [sessionNumber]: {
                ...prev[sessionNumber],
                [itemName]: numValue
            }
        }));
    };

    const updateAgrisValue = (sessionNumber: number, checked: boolean) => {
        setAgrisData(prev => ({
            ...prev,
            [sessionNumber]: checked
        }));
    };

    const getSessionNumbers = () => {
        if (!hasStarted) return [1]; // Toujours montrer session 1 au début
        const sessions = Object.keys(lootData).map(Number).sort((a, b) => a - b);
        const currentSession = sessionCount || 1;
        if (!sessions.includes(currentSession)) {
            sessions.push(currentSession);
        }
        return sessions.sort((a, b) => a - b);
    };

    const resetCurrentSession = useCallback(() => {
        const currentSession = sessionCount || 1;

        setLootData(prev => {
            const newData = { ...prev };
            if (newData[currentSession]) {
                // Reset tous les items de la session courante à 0
                currentSpot.items.forEach(item => {
                    newData[currentSession][item] = 0;
                });
            }
            return newData;
        });

        setAgrisData(prev => ({
            ...prev,
            [currentSession]: false
        }));
    }, [sessionCount, currentSpot.items]);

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
                                                value={lootData[sessionNum]?.[itemName] || 0}
                                                onChange={(e) => updateLootValue(sessionNum, itemName, e.target.value)}
                                                className="loot-input"
                                            />
                                        </td>
                                    ))}
                                    <td className="agris-input-cell">
                                        <input
                                            type="checkbox"
                                            checked={agrisData[sessionNum] || false}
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
