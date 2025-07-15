import { useState, useEffect, useCallback } from 'react';
import { lootItemService, type LootItem } from '../services/api';

interface UseLootTrackerReturn {
  lootItems: LootItem[];
  isLoading: boolean;
  error: string | null;
  addLootItem: (itemName: string, quantity: number, agrisUsed: boolean) => Promise<void>;
  updateLootItem: (id: string, quantity: number, agrisUsed: boolean) => Promise<void>;
  deleteLootItem: (id: string) => Promise<void>;
  clearSessionLoot: () => void;
  refreshLoot: () => Promise<void>;
}

export const useLootTracker = (sessionId: string | null): UseLootTrackerReturn => {
  const [lootItems, setLootItems] = useState<LootItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Charger les items de loot pour la session
  const refreshLoot = useCallback(async () => {
    if (!sessionId) {
      setLootItems([]);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await lootItemService.getSessionLoot(sessionId);
      
      if (response.success && response.data) {
        setLootItems(response.data);
      } else {
        setError(response.error || 'Erreur lors du chargement du loot');
      }
    } catch (err) {
      setError('Erreur réseau lors du chargement du loot');
      console.error('Error refreshing loot:', err);
    } finally {
      setIsLoading(false);
    }
  }, [sessionId]);

  // Ajouter un item de loot
  const addLootItem = useCallback(async (itemName: string, quantity: number, agrisUsed: boolean) => {
    if (!sessionId) return;

    setError(null);

    try {
      const response = await lootItemService.addLootItem({
        sessionId,
        itemName,
        quantity,
        agrisUsed,
      });

      if (response.success && response.data) {
        setLootItems(prev => [...prev, response.data!]);
      } else {
        setError(response.error || 'Erreur lors de l\'ajout du loot');
      }
    } catch (err) {
      setError('Erreur réseau lors de l\'ajout du loot');
      console.error('Error adding loot item:', err);
    }
  }, [sessionId]);

  // Mettre à jour un item de loot
  const updateLootItem = useCallback(async (id: string, quantity: number, agrisUsed: boolean) => {
    setError(null);

    try {
      const response = await lootItemService.updateLootItem(id, {
        quantity,
        agrisUsed,
      });

      if (response.success && response.data) {
        setLootItems(prev =>
          prev.map(item => (item.id === id ? response.data! : item))
        );
      } else {
        setError(response.error || 'Erreur lors de la mise à jour du loot');
      }
    } catch (err) {
      setError('Erreur réseau lors de la mise à jour du loot');
      console.error('Error updating loot item:', err);
    }
  }, []);

  // Supprimer un item de loot
  const deleteLootItem = useCallback(async (id: string) => {
    setError(null);

    try {
      const response = await lootItemService.deleteLootItem(id);

      if (response.success) {
        setLootItems(prev => prev.filter(item => item.id !== id));
      } else {
        setError(response.error || 'Erreur lors de la suppression du loot');
      }
    } catch (err) {
      setError('Erreur réseau lors de la suppression du loot');
      console.error('Error deleting loot item:', err);
    }
  }, []);

  // Vider le loot de la session (côté local uniquement)
  const clearSessionLoot = useCallback(() => {
    setLootItems([]);
  }, []);

  // Charger les items au changement de session
  useEffect(() => {
    refreshLoot();
  }, [refreshLoot]);

  return {
    lootItems,
    isLoading,
    error,
    addLootItem,
    updateLootItem,
    deleteLootItem,
    clearSessionLoot,
    refreshLoot,
  };
};
