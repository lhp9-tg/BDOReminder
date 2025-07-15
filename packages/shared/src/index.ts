// Types partagés entre frontend et backend

export interface GrindSession {
  id: string;
  spotName: string;
  startTime: string;
  endTime?: string;
  totalMinutes: number;
  agrisUsed: boolean;
  sessionNumber: number;
  createdAt: string;
  updatedAt: string;
}

export interface LootItem {
  id: string;
  sessionId: string;
  itemName: string;
  quantity: number;
}

export interface BuffState {
  id: string;
  sessionId: string;
  buffRepas: boolean;
  pets: boolean;
  buffsTente: boolean;
  pierreAlchimie: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface GrindingSpot {
  id: string;
  name: string;
  items: string[];
}

// DTOs pour les API calls
export interface CreateSessionDTO {
  spotName: string;
  sessionNumber: number;
  agrisUsed?: boolean;
}

export interface UpdateSessionDTO {
  endTime?: string;
  totalMinutes?: number;
  agrisUsed?: boolean;
}

export interface CreateLootItemDTO {
  sessionId: string;
  itemName: string;
  quantity: number;
}

export interface UpdateLootItemDTO {
  quantity: number;
}

export interface CreateBuffStateDTO {
  sessionId: string;
  buffRepas: boolean;
  pets: boolean;
  buffsTente: boolean;
  pierreAlchimie: boolean;
}

export interface UpdateBuffStateDTO {
  buffRepas?: boolean;
  pets?: boolean;
  buffsTente?: boolean;
  pierreAlchimie?: boolean;
}

// Réponses API
export interface SessionWithDetails extends GrindSession {
  lootItems: LootItem[];
  buffState?: BuffState;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

// Constantes
export const GRINDING_SPOTS: GrindingSpot[] = [
  {
    id: 'tshira-ruins',
    name: 'Ruines de Tshira',
    items: [
      'Viande de serpent',
      'Viande de scorpion',
      'Gemme noire',
      'Éclat de cristal noir tranchant'
    ]
  },
  {
    id: 'gorgo-rocky-belt',
    name: 'Ceinture rocheuse de Gorgo',
    items: []
  },
  {
    id: 'ancado-coast',
    name: "Côte d'Ancado",
    items: []
  }
];
