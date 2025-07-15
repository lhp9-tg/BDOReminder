const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

// Types pour les réponses API
interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface GrindSession {
  id: string;
  startTime: string;
  endTime?: string;
  totalDuration: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface LootItem {
  id: string;
  sessionId: string;
  itemName: string;
  quantity: number;
  agrisUsed: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface BuffState {
  id: string;
  sessionId: string;
  buffName: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

// Configuration des headers par défaut
const defaultHeaders = {
  'Content-Type': 'application/json',
};

// Fonction utilitaire pour les requêtes
async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      headers: { ...defaultHeaders, ...options.headers },
      ...options,
    });

    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.error || `HTTP error! status: ${response.status}`);
    }

    return data;
  } catch (error) {
    console.error(`API Error (${endpoint}):`, error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

// Services pour les sessions de grind
export const grindSessionService = {
  // Récupérer toutes les sessions
  async getSessions(): Promise<ApiResponse<GrindSession[]>> {
    return apiRequest<GrindSession[]>('/sessions');
  },

  // Créer une nouvelle session
  async createSession(): Promise<ApiResponse<GrindSession>> {
    return apiRequest<GrindSession>('/sessions', {
      method: 'POST',
      body: JSON.stringify({
        startTime: new Date().toISOString(),
        totalDuration: 0,
        isActive: true,
      }),
    });
  },

  // Mettre à jour une session
  async updateSession(
    id: string,
    updates: Partial<Pick<GrindSession, 'endTime' | 'totalDuration' | 'isActive'>>
  ): Promise<ApiResponse<GrindSession>> {
    return apiRequest<GrindSession>(`/sessions/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  },

  // Supprimer une session
  async deleteSession(id: string): Promise<ApiResponse<void>> {
    return apiRequest<void>(`/sessions/${id}`, {
      method: 'DELETE',
    });
  },
};

// Services pour les items de loot
export const lootItemService = {
  // Récupérer tous les items d'une session
  async getSessionLoot(sessionId: string): Promise<ApiResponse<LootItem[]>> {
    return apiRequest<LootItem[]>(`/loot-items?sessionId=${sessionId}`);
  },

  // Ajouter un item de loot
  async addLootItem(item: {
    sessionId: string;
    itemName: string;
    quantity: number;
    agrisUsed: boolean;
  }): Promise<ApiResponse<LootItem>> {
    return apiRequest<LootItem>('/loot-items', {
      method: 'POST',
      body: JSON.stringify(item),
    });
  },

  // Mettre à jour un item de loot
  async updateLootItem(
    id: string,
    updates: Partial<Pick<LootItem, 'quantity' | 'agrisUsed'>>
  ): Promise<ApiResponse<LootItem>> {
    return apiRequest<LootItem>(`/loot-items/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  },

  // Supprimer un item de loot
  async deleteLootItem(id: string): Promise<ApiResponse<void>> {
    return apiRequest<void>(`/loot-items/${id}`, {
      method: 'DELETE',
    });
  },
};

// Services pour les états de buff
export const buffStateService = {
  // Récupérer tous les buffs d'une session
  async getSessionBuffs(sessionId: string): Promise<ApiResponse<BuffState[]>> {
    return apiRequest<BuffState[]>(`/buff-states?sessionId=${sessionId}`);
  },

  // Mettre à jour l'état d'un buff
  async updateBuffState(item: {
    sessionId: string;
    buffName: string;
    isActive: boolean;
  }): Promise<ApiResponse<BuffState>> {
    return apiRequest<BuffState>('/buff-states', {
      method: 'POST',
      body: JSON.stringify(item),
    });
  },

  // Supprimer un état de buff
  async deleteBuffState(id: string): Promise<ApiResponse<void>> {
    return apiRequest<void>(`/buff-states/${id}`, {
      method: 'DELETE',
    });
  },
};
