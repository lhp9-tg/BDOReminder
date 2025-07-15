"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PaginatedSessionsResponseSchema = exports.PaginationInfoSchema = exports.BuffStatesResponseSchema = exports.BuffStateResponseSchema = exports.LootItemsResponseSchema = exports.LootItemResponseSchema = exports.SessionsResponseSchema = exports.SessionResponseSchema = exports.ApiErrorSchema = exports.UpdateBuffStateSchema = exports.CreateBuffStateSchema = exports.UpdateLootItemSchema = exports.CreateLootItemSchema = exports.UpdateSessionSchema = exports.CreateSessionSchema = exports.BuffStateSchema = exports.LootItemSchema = exports.GrindSessionSchema = void 0;
var zod_1 = require("zod");
// ======= Types de base =======
exports.GrindSessionSchema = zod_1.z.object({
    id: zod_1.z.string(),
    startTime: zod_1.z.string(),
    endTime: zod_1.z.string().nullable(),
    totalDuration: zod_1.z.number(),
    location: zod_1.z.string(),
    isActive: zod_1.z.boolean(),
    createdAt: zod_1.z.string(),
    updatedAt: zod_1.z.string(),
});
exports.LootItemSchema = zod_1.z.object({
    id: zod_1.z.string(),
    sessionId: zod_1.z.string(),
    itemName: zod_1.z.string(),
    quantity: zod_1.z.number(),
    agrisUsed: zod_1.z.boolean(),
    createdAt: zod_1.z.string(),
    updatedAt: zod_1.z.string(),
});
exports.BuffStateSchema = zod_1.z.object({
    id: zod_1.z.string(),
    sessionId: zod_1.z.string(),
    buffName: zod_1.z.string(),
    isActive: zod_1.z.boolean(),
    createdAt: zod_1.z.string(),
    updatedAt: zod_1.z.string(),
});
// ======= Schemas pour les requêtes API =======
exports.CreateSessionSchema = zod_1.z.object({
    startTime: zod_1.z.string().optional(),
    location: zod_1.z.string().optional(),
});
exports.UpdateSessionSchema = zod_1.z.object({
    totalDuration: zod_1.z.number().optional(),
    endTime: zod_1.z.string().optional(),
    location: zod_1.z.string().optional(),
    isActive: zod_1.z.boolean().optional(),
});
exports.CreateLootItemSchema = zod_1.z.object({
    sessionId: zod_1.z.string(),
    itemName: zod_1.z.string(),
    quantity: zod_1.z.number().positive(),
    agrisUsed: zod_1.z.boolean().optional().default(false),
});
exports.UpdateLootItemSchema = zod_1.z.object({
    quantity: zod_1.z.number().positive().optional(),
    agrisUsed: zod_1.z.boolean().optional(),
});
exports.CreateBuffStateSchema = zod_1.z.object({
    sessionId: zod_1.z.string(),
    buffName: zod_1.z.string(),
    isActive: zod_1.z.boolean(),
});
exports.UpdateBuffStateSchema = zod_1.z.object({
    isActive: zod_1.z.boolean(),
});
// ======= Réponses API =======
exports.ApiErrorSchema = zod_1.z.object({
    error: zod_1.z.string(),
    details: zod_1.z.string().optional(),
});
exports.SessionResponseSchema = exports.GrindSessionSchema;
exports.SessionsResponseSchema = zod_1.z.array(exports.GrindSessionSchema);
exports.LootItemResponseSchema = exports.LootItemSchema;
exports.LootItemsResponseSchema = zod_1.z.array(exports.LootItemSchema);
exports.BuffStateResponseSchema = exports.BuffStateSchema;
exports.BuffStatesResponseSchema = zod_1.z.array(exports.BuffStateSchema);
// ======= Pagination =======
exports.PaginationInfoSchema = zod_1.z.object({
    page: zod_1.z.number(),
    limit: zod_1.z.number(),
    total: zod_1.z.number(),
    totalPages: zod_1.z.number(),
    hasNext: zod_1.z.boolean(),
    hasPrev: zod_1.z.boolean(),
});
exports.PaginatedSessionsResponseSchema = zod_1.z.object({
    sessions: zod_1.z.array(exports.GrindSessionSchema),
    pagination: exports.PaginationInfoSchema,
});
