import {
    type CreateSessionRequest,
    type UpdateSessionRequest,
    type CreateLootItemRequest,
    type UpdateLootItemRequest,
    type CreateBuffStateRequest,
    type SessionResponse,
    type SessionsResponse,
    type LootItemResponse,
    type LootItemsResponse,
    type BuffStateResponse,
    type BuffStatesResponse,
    type PaginatedSessionsResponse,
} from '@bdogrindtimer/shared';

const API_BASE_URL = import.meta.env.VITE_API_URL || 
    (import.meta.env.PROD ? '/api' : 'http://localhost:3001/api');

class ApiError extends Error {
    constructor(public status: number, message: string) {
        super(message);
        this.name = 'ApiError';
    }
}

async function apiRequest<T>(
    endpoint: string,
    options: RequestInit = {}
): Promise<T> {
    const url = `${API_BASE_URL}${endpoint}`;

    const response = await fetch(url, {
        headers: {
            'Content-Type': 'application/json',
            ...options.headers,
        },
        ...options,
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Erreur réseau' }));
        throw new ApiError(response.status, errorData.error || 'Erreur inconnue');
    }

    // Pour les réponses 204 No Content
    if (response.status === 204) {
        return null as T;
    }

    return response.json();
}

// ======= API Sessions =======

export const sessionsApi = {
    // Récupérer toutes les sessions
    getAll: (): Promise<SessionsResponse> =>
        apiRequest<SessionsResponse>('/sessions'),

    // Récupérer la session active
    getActive: (): Promise<SessionResponse | null> =>
        apiRequest<SessionResponse | null>('/sessions/active'),

    // Récupérer la dernière session (active ou non)
    getLatest: (): Promise<SessionResponse | null> =>
        apiRequest<SessionResponse | null>('/sessions/latest'),

    // Récupérer les sessions avec pagination et filtrage
    getPaginated: (params?: { page?: number; limit?: number; location?: string }): Promise<PaginatedSessionsResponse> =>
        apiRequest<PaginatedSessionsResponse>(`/sessions/paginated?${new URLSearchParams(
            Object.entries(params || {}).filter(([_, v]) => v !== undefined).map(([k, v]) => [k, String(v)])
        ).toString()}`),

    // Créer une nouvelle session
    create: (data: CreateSessionRequest = {}): Promise<SessionResponse> =>
        apiRequest<SessionResponse>('/sessions', {
            method: 'POST',
            body: JSON.stringify(data),
        }),

    // Mettre à jour une session
    update: (id: string, data: UpdateSessionRequest): Promise<SessionResponse> =>
        apiRequest<SessionResponse>(`/sessions/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data),
        }),

    // Supprimer une session
    delete: (id: string): Promise<null> =>
        apiRequest<null>(`/sessions/${id}`, {
            method: 'DELETE',
        }),
};

// ======= API Loot Items =======

export const lootItemsApi = {
    // Récupérer les items d'une session
    getBySession: (sessionId: string): Promise<LootItemsResponse> =>
        apiRequest<LootItemsResponse>(`/loot-items?sessionId=${sessionId}`),

    // Créer un nouvel item
    create: (data: CreateLootItemRequest): Promise<LootItemResponse> =>
        apiRequest<LootItemResponse>('/loot-items', {
            method: 'POST',
            body: JSON.stringify(data),
        }),

    // Mettre à jour un item
    update: (id: string, data: UpdateLootItemRequest): Promise<LootItemResponse> =>
        apiRequest<LootItemResponse>(`/loot-items/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data),
        }),

    // Supprimer un item
    delete: (id: string): Promise<null> =>
        apiRequest<null>(`/loot-items/${id}`, {
            method: 'DELETE',
        }),
};

// ======= API Buff States =======

export const buffStatesApi = {
    // Récupérer les buff states d'une session
    getBySession: (sessionId: string): Promise<BuffStatesResponse> =>
        apiRequest<BuffStatesResponse>(`/buff-states?sessionId=${sessionId}`),

    // Créer ou mettre à jour un buff state
    createOrUpdate: (data: CreateBuffStateRequest): Promise<BuffStateResponse> =>
        apiRequest<BuffStateResponse>('/buff-states', {
            method: 'POST',
            body: JSON.stringify(data),
        }),
};

// ======= API Utilitaires =======

export const utilsApi = {
    // Vérifier la santé du serveur
    health: (): Promise<{ status: string; timestamp: string }> =>
        apiRequest<{ status: string; timestamp: string }>('/health'),

    // Nettoyer les sessions orphelines
    cleanup: (): Promise<{ message: string; deletedSessions: number }> =>
        apiRequest<{ message: string; deletedSessions: number }>('/cleanup', {
            method: 'POST',
        }),
};

export { ApiError };
