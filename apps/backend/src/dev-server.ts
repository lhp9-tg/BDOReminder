import express from 'express';
import cors from 'cors';
import { getDatabase } from './database.js';
import {
    CreateSessionSchema,
    UpdateSessionSchema,
    CreateLootItemSchema,
    UpdateLootItemSchema,
    CreateBuffStateSchema,
    UpdateBuffStateSchema,
    type GrindSession,
    type LootItem,
    type BuffState
} from '@bdogrindtimer/shared';

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// ======= Routes Sessions =======

// GET /api/sessions - Récupérer toutes les sessions
app.get('/api/sessions', async (req, res) => {
    try {
        const db = await getDatabase();
        const sessions = await db.all(`
      SELECT 
        id,
        start_time as startTime,
        end_time as endTime,
        total_duration as totalDuration,
        location,
        is_active as isActive,
        created_at as createdAt,
        updated_at as updatedAt
      FROM grind_sessions 
      ORDER BY created_at DESC
    `);
        res.json(sessions);
    } catch (error) {
        console.error('Erreur lors de la récupération des sessions:', error);
        res.status(500).json({ error: 'Erreur serveur' });
    }
});

// GET /api/sessions/active - Récupérer la session active (ou la dernière session si aucune active)
app.get('/api/sessions/active', async (req, res) => {
    try {
        const db = await getDatabase();
        let session = await db.get(`
      SELECT 
        id,
        start_time as startTime,
        end_time as endTime,
        total_duration as totalDuration,
        location,
        is_active as isActive,
        created_at as createdAt,
        updated_at as updatedAt
      FROM grind_sessions 
      WHERE is_active = 1 
      ORDER BY created_at DESC
      LIMIT 1
    `);

        // Si aucune session active, récupérer la dernière session non terminée
        if (!session) {
            session = await db.get(`
        SELECT 
          id,
          start_time as startTime,
          end_time as endTime,
          total_duration as totalDuration,
          location,
          is_active as isActive,
          created_at as createdAt,
          updated_at as updatedAt
        FROM grind_sessions 
        WHERE end_time IS NULL
        ORDER BY created_at DESC
        LIMIT 1
      `);
        }

        res.json(session || null);
    } catch (error) {
        console.error('Erreur lors de la récupération de la session active:', error);
        res.status(500).json({ error: 'Erreur serveur' });
    }
});

// GET /api/sessions/latest - Récupérer la dernière session (active ou non)
app.get('/api/sessions/latest', async (req, res) => {
    try {
        const db = await getDatabase();
        const session = await db.get(`
      SELECT 
        id,
        start_time as startTime,
        end_time as endTime,
        total_duration as totalDuration,
        location,
        is_active as isActive,
        created_at as createdAt,
        updated_at as updatedAt
      FROM grind_sessions 
      WHERE end_time IS NULL
      ORDER BY created_at DESC
      LIMIT 1
    `);

        res.json(session || null);
    } catch (error) {
        console.error('Erreur lors de la récupération de la dernière session:', error);
        res.status(500).json({ error: 'Erreur serveur' });
    }
});

// POST /api/sessions - Créer une nouvelle session
app.post('/api/sessions', async (req, res) => {
    try {
        const validatedData = CreateSessionSchema.parse(req.body);
        const db = await getDatabase();

        // Terminer toutes les sessions actives existantes
        await db.run('UPDATE grind_sessions SET is_active = 0, updated_at = CURRENT_TIMESTAMP WHERE is_active = 1');

        const startTime = validatedData.startTime || new Date().toISOString();
        const location = validatedData.location || 'tshira-ruins';

        const result = await db.run(`
      INSERT INTO grind_sessions (start_time, location)
      VALUES (?, ?)
    `, [startTime, location]);

        const session = await db.get(`
      SELECT 
        id,
        start_time as startTime,
        end_time as endTime,
        total_duration as totalDuration,
        location,
        is_active as isActive,
        created_at as createdAt,
        updated_at as updatedAt
      FROM grind_sessions 
      WHERE rowid = ?
    `, [result.lastID]);

        res.status(201).json(session);
    } catch (error) {
        console.error('Erreur lors de la création de session:', error);
        if (error instanceof Error && 'issues' in error) {
            res.status(400).json({ error: 'Données invalides', details: error.message });
        } else {
            res.status(500).json({ error: 'Erreur serveur' });
        }
    }
});

// PUT /api/sessions/:id - Mettre à jour une session
app.put('/api/sessions/:id', async (req, res) => {
    try {
        const sessionId = req.params.id;
        const validatedData = UpdateSessionSchema.parse(req.body);
        const db = await getDatabase();

        const updates: string[] = [];
        const values: any[] = [];

        if (validatedData.startTime !== undefined) {
            updates.push('start_time = ?');
            values.push(validatedData.startTime);
        }

        if (validatedData.totalDuration !== undefined) {
            updates.push('total_duration = ?');
            values.push(validatedData.totalDuration);
        }

        if (validatedData.endTime !== undefined) {
            updates.push('end_time = ?');
            values.push(validatedData.endTime);
        }

        if (validatedData.isActive !== undefined) {
            updates.push('is_active = ?');
            values.push(validatedData.isActive);
        }

        if (validatedData.location !== undefined) {
            updates.push('location = ?');
            values.push(validatedData.location);
        }

        if (updates.length === 0) {
            return res.status(400).json({ error: 'Aucune donnée à mettre à jour' });
        }

        updates.push('updated_at = CURRENT_TIMESTAMP');
        values.push(sessionId);

        await db.run(
            `UPDATE grind_sessions SET ${updates.join(', ')} WHERE id = ?`,
            values
        );

        const session = await db.get(`
      SELECT 
        id,
        start_time as startTime,
        end_time as endTime,
        total_duration as totalDuration,
        location,
        is_active as isActive,
        created_at as createdAt,
        updated_at as updatedAt
      FROM grind_sessions 
      WHERE id = ?
    `, [sessionId]);

        if (!session) {
            return res.status(404).json({ error: 'Session non trouvée' });
        }

        res.json(session);
    } catch (error) {
        console.error('Erreur lors de la mise à jour de session:', error);
        if (error instanceof Error && 'issues' in error) {
            res.status(400).json({ error: 'Données invalides', details: error.message });
        } else {
            res.status(500).json({ error: 'Erreur serveur' });
        }
    }
});

// GET /api/sessions/paginated - Récupérer les sessions avec pagination et filtrage
app.get('/api/sessions/paginated', async (req, res) => {
    try {
        const db = await getDatabase();
        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 10;
        const location = req.query.location as string;

        const offset = (page - 1) * limit;

        let whereClause = '';
        const params: any[] = [];

        if (location) {
            whereClause = 'WHERE location = ?';
            params.push(location);
        }

        // Récupérer les sessions avec pagination
        const sessions = await db.all(`
            SELECT 
                id,
                start_time as startTime,
                end_time as endTime,
                total_duration as totalDuration,
                location,
                is_active as isActive,
                created_at as createdAt,
                updated_at as updatedAt
            FROM grind_sessions 
            ${whereClause}
            ORDER BY created_at DESC
            LIMIT ? OFFSET ?
        `, [...params, limit, offset]);

        // Compter le total pour la pagination
        const countResult = await db.get(`
            SELECT COUNT(*) as total 
            FROM grind_sessions 
            ${whereClause}
        `, params);

        const total = countResult.total;
        const totalPages = Math.ceil(total / limit);

        res.json({
            sessions,
            pagination: {
                page,
                limit,
                total,
                totalPages,
                hasNext: page < totalPages,
                hasPrev: page > 1
            }
        });
    } catch (error) {
        console.error('Erreur lors de la récupération paginée:', error);
        res.status(500).json({ error: 'Erreur serveur' });
    }
});

// DELETE /api/sessions/:id - Supprimer une session
app.delete('/api/sessions/:id', async (req, res) => {
    try {
        const sessionId = req.params.id;
        const db = await getDatabase();

        // Vérifier que la session n'est pas active
        const session = await db.get('SELECT is_active FROM grind_sessions WHERE id = ?', [sessionId]);

        if (!session) {
            return res.status(404).json({ error: 'Session non trouvée' });
        }

        if (session.is_active) {
            return res.status(400).json({ error: 'Impossible de supprimer une session active' });
        }

        const result = await db.run('DELETE FROM grind_sessions WHERE id = ?', [sessionId]);

        if (result.changes === 0) {
            return res.status(404).json({ error: 'Session non trouvée' });
        }

        res.status(204).send();
    } catch (error) {
        console.error('Erreur lors de la suppression de session:', error);
        res.status(500).json({ error: 'Erreur serveur' });
    }
});

// ======= Routes Loot Items =======

// GET /api/loot-items?sessionId=xxx - Récupérer les items d'une session
app.get('/api/loot-items', async (req, res) => {
    try {
        const sessionId = req.query.sessionId as string;

        if (!sessionId) {
            return res.status(400).json({ error: 'sessionId requis' });
        }

        const db = await getDatabase();
        const items = await db.all(`
      SELECT 
        id,
        session_id as sessionId,
        item_name as itemName,
        quantity,
        agris_used as agrisUsed,
        created_at as createdAt,
        updated_at as updatedAt
      FROM loot_items 
      WHERE session_id = ?
      ORDER BY created_at ASC
    `, [sessionId]);

        res.json(items);
    } catch (error) {
        console.error('Erreur lors de la récupération des items:', error);
        res.status(500).json({ error: 'Erreur serveur' });
    }
});

// POST /api/loot-items - Créer un nouvel item
app.post('/api/loot-items', async (req, res) => {
    try {
        const validatedData = CreateLootItemSchema.parse(req.body);
        const db = await getDatabase();

        const result = await db.run(`
      INSERT INTO loot_items (session_id, item_name, quantity, agris_used)
      VALUES (?, ?, ?, ?)
    `, [validatedData.sessionId, validatedData.itemName, validatedData.quantity, validatedData.agrisUsed]);

        const item = await db.get(`
      SELECT 
        id,
        session_id as sessionId,
        item_name as itemName,
        quantity,
        agris_used as agrisUsed,
        created_at as createdAt,
        updated_at as updatedAt
      FROM loot_items 
      WHERE rowid = ?
    `, [result.lastID]);

        res.status(201).json(item);
    } catch (error) {
        console.error('Erreur lors de la création d\'item:', error);
        if (error instanceof Error && 'issues' in error) {
            res.status(400).json({ error: 'Données invalides', details: error.message });
        } else {
            res.status(500).json({ error: 'Erreur serveur' });
        }
    }
});

// PUT /api/loot-items/:id - Mettre à jour un item
app.put('/api/loot-items/:id', async (req, res) => {
    try {
        const itemId = req.params.id;
        const validatedData = UpdateLootItemSchema.parse(req.body);
        const db = await getDatabase();

        const updates: string[] = [];
        const values: any[] = [];

        if (validatedData.quantity !== undefined) {
            updates.push('quantity = ?');
            values.push(validatedData.quantity);
        }

        if (validatedData.agrisUsed !== undefined) {
            updates.push('agris_used = ?');
            values.push(validatedData.agrisUsed);
        }

        if (updates.length === 0) {
            return res.status(400).json({ error: 'Aucune donnée à mettre à jour' });
        }

        updates.push('updated_at = CURRENT_TIMESTAMP');
        values.push(itemId);

        await db.run(
            `UPDATE loot_items SET ${updates.join(', ')} WHERE id = ?`,
            values
        );

        const item = await db.get(`
      SELECT 
        id,
        session_id as sessionId,
        item_name as itemName,
        quantity,
        agris_used as agrisUsed,
        created_at as createdAt,
        updated_at as updatedAt
      FROM loot_items 
      WHERE id = ?
    `, [itemId]);

        if (!item) {
            return res.status(404).json({ error: 'Item non trouvé' });
        }

        res.json(item);
    } catch (error) {
        console.error('Erreur lors de la mise à jour d\'item:', error);
        if (error instanceof Error && 'issues' in error) {
            res.status(400).json({ error: 'Données invalides', details: error.message });
        } else {
            res.status(500).json({ error: 'Erreur serveur' });
        }
    }
});

// DELETE /api/loot-items/:id - Supprimer un item
app.delete('/api/loot-items/:id', async (req, res) => {
    try {
        const itemId = req.params.id;
        const db = await getDatabase();

        const result = await db.run('DELETE FROM loot_items WHERE id = ?', [itemId]);

        if (result.changes === 0) {
            return res.status(404).json({ error: 'Item non trouvé' });
        }

        res.status(204).send();
    } catch (error) {
        console.error('Erreur lors de la suppression d\'item:', error);
        res.status(500).json({ error: 'Erreur serveur' });
    }
});

// ======= Routes Buff States =======

// GET /api/buff-states?sessionId=... - Récupérer les buff states d'une session
app.get('/api/buff-states', async (req, res) => {
    try {
        const sessionId = req.query.sessionId as string;
        if (!sessionId) {
            return res.status(400).json({ error: 'sessionId est requis' });
        }

        const db = await getDatabase();
        const buffStates = await db.all(`
      SELECT 
        id,
        session_id as sessionId,
        buff_name as buffName,
        is_active as isActive,
        created_at as createdAt,
        updated_at as updatedAt
      FROM buff_states 
      WHERE session_id = ?
      ORDER BY buff_name
    `, [sessionId]);

        res.json(buffStates);
    } catch (error) {
        console.error('Erreur lors de la récupération des buff states:', error);
        res.status(500).json({ error: 'Erreur serveur' });
    }
});

// POST /api/buff-states - Créer ou mettre à jour un buff state
app.post('/api/buff-states', async (req, res) => {
    try {
        const validatedData = CreateBuffStateSchema.parse(req.body);
        const db = await getDatabase();

        // Utiliser INSERT OR REPLACE pour créer ou mettre à jour
        await db.run(`
      INSERT OR REPLACE INTO buff_states (session_id, buff_name, is_active)
      VALUES (?, ?, ?)
    `, [validatedData.sessionId, validatedData.buffName, validatedData.isActive ? 1 : 0]);

        // Récupérer le buff state créé/mis à jour
        const buffState = await db.get(`
      SELECT 
        id,
        session_id as sessionId,
        buff_name as buffName,
        is_active as isActive,
        created_at as createdAt,
        updated_at as updatedAt
      FROM buff_states 
      WHERE session_id = ? AND buff_name = ?
    `, [validatedData.sessionId, validatedData.buffName]);

        res.status(201).json(buffState);
    } catch (error) {
        console.error('Erreur lors de la création du buff state:', error);
        if (error instanceof Error && 'issues' in error) {
            res.status(400).json({ error: 'Données invalides', details: error.message });
        } else {
            res.status(500).json({ error: 'Erreur serveur' });
        }
    }
});

// ======= Route de nettoyage =======

// POST /api/cleanup - Nettoyer les sessions orphelines
app.post('/api/cleanup', async (req, res) => {
    try {
        const db = await getDatabase();

        // Supprimer les sessions inactives créées il y a plus de 24h sans items
        const result = await db.run(`
      DELETE FROM grind_sessions 
      WHERE is_active = 0 
        AND created_at < datetime('now', '-1 day')
        AND id NOT IN (
          SELECT DISTINCT session_id FROM loot_items
        )
    `);

        res.json({
            message: 'Nettoyage terminé',
            deletedSessions: result.changes
        });
    } catch (error) {
        console.error('Erreur lors du nettoyage:', error);
        res.status(500).json({ error: 'Erreur serveur' });
    }
});

// ======= Route de santé =======

app.get('/api/health', (req, res) => {
    res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Démarrer le serveur
app.listen(PORT, () => {
    console.log(`🚀 Serveur backend démarré sur http://localhost:${PORT}`);
    console.log(`📊 API disponible sur http://localhost:${PORT}/api`);
});

export default app;
