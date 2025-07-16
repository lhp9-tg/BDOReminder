import { z } from 'zod';

// ======= Types de base =======

export const GrindSessionSchema = z.object({
    id: z.string(),
    startTime: z.string(),
    endTime: z.string().nullable(),
    totalDuration: z.number(),
    location: z.string(),
    isActive: z.boolean(),
    createdAt: z.string(),
    updatedAt: z.string(),
});

export const LootItemSchema = z.object({
    id: z.string(),
    sessionId: z.string(),
    itemName: z.string(),
    quantity: z.number(),
    agrisUsed: z.boolean(),
    createdAt: z.string(),
    updatedAt: z.string(),
});

export const BuffStateSchema = z.object({
    id: z.string(),
    sessionId: z.string(),
    buffName: z.string(),
    isActive: z.boolean(),
    createdAt: z.string(),
    updatedAt: z.string(),
});

// ======= Types exportés =======

export type GrindSession = z.infer<typeof GrindSessionSchema>;
export type LootItem = z.infer<typeof LootItemSchema>;
export type BuffState = z.infer<typeof BuffStateSchema>;

// ======= Schemas pour les requêtes API =======

export const CreateSessionSchema = z.object({
    startTime: z.string().optional(),
    location: z.string().optional(),
});

export const UpdateSessionSchema = z.object({
    startTime: z.string().optional(),
    totalDuration: z.number().optional(),
    endTime: z.string().optional(),
    location: z.string().optional(),
    isActive: z.boolean().optional(),
});

export const CreateLootItemSchema = z.object({
    sessionId: z.string(),
    itemName: z.string(),
    quantity: z.number().positive(),
    agrisUsed: z.boolean().optional().default(false),
});

export const UpdateLootItemSchema = z.object({
    quantity: z.number().positive().optional(),
    agrisUsed: z.boolean().optional(),
});

export const CreateBuffStateSchema = z.object({
    sessionId: z.string(),
    buffName: z.string(),
    isActive: z.boolean(),
});

export const UpdateBuffStateSchema = z.object({
    isActive: z.boolean(),
});

// ======= Types des requêtes API =======

export type CreateSessionRequest = z.infer<typeof CreateSessionSchema>;
export type UpdateSessionRequest = z.infer<typeof UpdateSessionSchema>;
export type CreateLootItemRequest = z.infer<typeof CreateLootItemSchema>;
export type UpdateLootItemRequest = z.infer<typeof UpdateLootItemSchema>;
export type CreateBuffStateRequest = z.infer<typeof CreateBuffStateSchema>;
export type UpdateBuffStateRequest = z.infer<typeof UpdateBuffStateSchema>;

// ======= Réponses API =======

export const ApiErrorSchema = z.object({
    error: z.string(),
    details: z.string().optional(),
});

export const SessionResponseSchema = GrindSessionSchema;
export const SessionsResponseSchema = z.array(GrindSessionSchema);
export const LootItemResponseSchema = LootItemSchema;
export const LootItemsResponseSchema = z.array(LootItemSchema);
export const BuffStateResponseSchema = BuffStateSchema;
export const BuffStatesResponseSchema = z.array(BuffStateSchema);

// ======= Pagination =======

export const PaginationInfoSchema = z.object({
    page: z.number(),
    limit: z.number(),
    total: z.number(),
    totalPages: z.number(),
    hasNext: z.boolean(),
    hasPrev: z.boolean(),
});

export const PaginatedSessionsResponseSchema = z.object({
    sessions: z.array(GrindSessionSchema),
    pagination: PaginationInfoSchema,
});

export type PaginationInfo = z.infer<typeof PaginationInfoSchema>;
export type PaginatedSessionsResponse = z.infer<typeof PaginatedSessionsResponseSchema>;

export type ApiError = z.infer<typeof ApiErrorSchema>;
export type SessionResponse = z.infer<typeof SessionResponseSchema>;
export type SessionsResponse = z.infer<typeof SessionsResponseSchema>;
export type LootItemResponse = z.infer<typeof LootItemResponseSchema>;
export type LootItemsResponse = z.infer<typeof LootItemsResponseSchema>;
export type BuffStateResponse = z.infer<typeof BuffStateResponseSchema>;
export type BuffStatesResponse = z.infer<typeof BuffStatesResponseSchema>;
