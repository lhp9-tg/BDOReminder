import { useState, useEffect } from 'react';
import { lootItemsApi } from '../services/api';
import type { SessionResponse, LootItemResponse } from '@bdogrindtimer/shared';
import './LootTracker.css';

interface LootTrackerProps {
    sessionCount: number;
    isRunning: boolean;
    resetTrigger?: number;
    currentSession: SessionResponse | null;
}

export const LootTracker = ({ currentSession }: LootTrackerProps) => {
    const [lootItems, setLootItems] = useState<LootItemResponse[]>([]);
    const [newItemName, setNewItemName] = useState('');
    const [newItemQuantity, setNewItemQuantity] = useState('');
    const [newItemAgris, setNewItemAgris] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Charger les loot items de la session active
    useEffect(() => {
        if (!currentSession) {
            setLootItems([]);
            return;
        }

        const loadLootItems = async () => {
            setLoading(true);
            setError(null);
            try {
                const items = await lootItemsApi.getBySession(currentSession.id);
                setLootItems(items);
            } catch (err) {
                console.error('Erreur lors du chargement des loots:', err);
                setError('Impossible de charger les loots');
            } finally {
                setLoading(false);
            }
        };

        loadLootItems();
    }, [currentSession]);

    const addLootItem = async () => {
        if (!currentSession || !newItemName.trim()) return;

        const quantity = parseInt(newItemQuantity) || 1;
        
        setLoading(true);
        setError(null);
        try {
            const newItem = await lootItemsApi.create({
                sessionId: currentSession.id,
                itemName: newItemName.trim(),
                quantity,
                agrisUsed: newItemAgris
            });

            setLootItems(prev => [...prev, newItem]);
            setNewItemName('');
            setNewItemQuantity('');
            setNewItemAgris(false);
        } catch (err) {
            console.error('Erreur lors de l\'ajout du loot:', err);
            setError('Impossible d\'ajouter le loot');
        } finally {
            setLoading(false);
        }
    };

    const updateLootItem = async (id: string, quantity: number) => {
        setLoading(true);
        setError(null);
        try {
            const updatedItem = await lootItemsApi.update(id, { quantity });
            setLootItems(prev => 
                prev.map(item => 
                    item.id === id ? updatedItem : item
                )
            );
        } catch (err) {
            console.error('Erreur lors de la mise à jour du loot:', err);
            setError('Impossible de mettre à jour le loot');
        } finally {
            setLoading(false);
        }
    };

    const deleteLootItem = async (id: string) => {
        setLoading(true);
        setError(null);
        try {
            await lootItemsApi.delete(id);
            setLootItems(prev => prev.filter(item => item.id !== id));
        } catch (err) {
            console.error('Erreur lors de la suppression du loot:', err);
            setError('Impossible de supprimer le loot');
        } finally {
            setLoading(false);
        }
    };

    if (!currentSession) {
        return (
            <div className="loot-tracker">
                <h3>📦 Loot Tracker</h3>
                <p>Démarrez une session pour commencer à tracker les loots</p>
            </div>
        );
    }

    return (
        <div className="loot-tracker">
            <h3>📦 Loot Tracker</h3>
            
            {error && (
                <div className="error-message" style={{ 
                    backgroundColor: '#ffebee', 
                    color: '#c62828', 
                    padding: '8px', 
                    borderRadius: '4px', 
                    marginBottom: '10px',
                    fontSize: '14px'
                }}>
                    ⚠️ {error}
                </div>
            )}

            {/* Formulaire d'ajout */}
            <div className="add-loot-form" style={{
                backgroundColor: '#f5f5f5',
                padding: '15px',
                borderRadius: '8px',
                marginBottom: '15px'
            }}>
                <div style={{ marginBottom: '10px' }}>
                    <input
                        type="text"
                        placeholder="Nom de l'item"
                        value={newItemName}
                        onChange={(e) => setNewItemName(e.target.value)}
                        style={{
                            width: '100%',
                            padding: '8px',
                            border: '1px solid #ddd',
                            borderRadius: '4px',
                            marginBottom: '8px'
                        }}
                    />
                    <input
                        type="number"
                        placeholder="Quantité"
                        value={newItemQuantity}
                        onChange={(e) => setNewItemQuantity(e.target.value)}
                        min="1"
                        style={{
                            width: '100px',
                            padding: '8px',
                            border: '1px solid #ddd',
                            borderRadius: '4px',
                            marginRight: '10px'
                        }}
                    />
                    <label style={{ fontSize: '14px' }}>
                        <input
                            type="checkbox"
                            checked={newItemAgris}
                            onChange={(e) => setNewItemAgris(e.target.checked)}
                            style={{ marginRight: '5px' }}
                        />
                        Agris utilisé
                    </label>
                </div>
                <button
                    onClick={addLootItem}
                    disabled={loading || !newItemName.trim()}
                    style={{
                        backgroundColor: '#4caf50',
                        color: 'white',
                        border: 'none',
                        padding: '8px 16px',
                        borderRadius: '4px',
                        cursor: loading || !newItemName.trim() ? 'not-allowed' : 'pointer',
                        opacity: loading || !newItemName.trim() ? 0.6 : 1
                    }}
                >
                    {loading ? '⏳ Ajout...' : '➕ Ajouter'}
                </button>
            </div>

            {/* Liste des loots */}
            <div className="loot-list">
                {loading && lootItems.length === 0 && (
                    <div style={{ textAlign: 'center', padding: '20px', color: '#666' }}>
                        🔄 Chargement des loots...
                    </div>
                )}

                {lootItems.length === 0 && !loading && (
                    <div style={{ textAlign: 'center', padding: '20px', color: '#666' }}>
                        Aucun loot pour cette session
                    </div>
                )}

                {lootItems.map((item) => (
                    <div key={item.id} className="loot-item" style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '10px',
                        border: '1px solid #ddd',
                        borderRadius: '4px',
                        marginBottom: '8px',
                        backgroundColor: item.agrisUsed ? '#e8f5e8' : 'white'
                    }}>
                        <div style={{ flex: 1 }}>
                            <strong>{item.itemName}</strong>
                            {item.agrisUsed && <span style={{ color: '#2e7d32', marginLeft: '8px' }}>🧪 Agris</span>}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <input
                                type="number"
                                value={item.quantity}
                                onChange={(e) => updateLootItem(item.id, parseInt(e.target.value) || 0)}
                                min="0"
                                style={{
                                    width: '60px',
                                    padding: '4px',
                                    border: '1px solid #ddd',
                                    borderRadius: '4px',
                                    textAlign: 'center'
                                }}
                            />
                            <button
                                onClick={() => deleteLootItem(item.id)}
                                disabled={loading}
                                style={{
                                    backgroundColor: '#f44336',
                                    color: 'white',
                                    border: 'none',
                                    padding: '4px 8px',
                                    borderRadius: '4px',
                                    cursor: loading ? 'not-allowed' : 'pointer',
                                    opacity: loading ? 0.6 : 1
                                }}
                            >
                                🗑️
                            </button>
                        </div>
                    </div>
                ))}
            </div>

            {/* Statistiques */}
            {lootItems.length > 0 && (
                <div className="loot-stats" style={{
                    marginTop: '15px',
                    padding: '10px',
                    backgroundColor: '#f0f8ff',
                    borderRadius: '4px'
                }}>
                    <h4>📊 Statistiques</h4>
                    <p>Total items: {lootItems.length}</p>
                    <p>Avec Agris: {lootItems.filter(item => item.agrisUsed).length}</p>
                    <p>Quantité totale: {lootItems.reduce((sum, item) => sum + item.quantity, 0)}</p>
                </div>
            )}
        </div>
    );
};
