import express from 'express';
import cors from 'cors';
import { Database } from 'sqlite';
import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import { z } from 'zod';
import { CreateSessionSchema, UpdateSessionSchema, CreateLootItemSchema, UpdateLootItemSchema, CreateBuffStateSchema } from '@bdogrindtimer/shared';

const app = express();

// Configuration CORS pour production
const corsOptions = {
    origin: process.env.NODE_ENV === 'production' 
        ? ['https://your-domain.vercel.app'] // Remplacez par votre domaine Vercel
        : ['http://localhost:5173', 'http://localhost:3000'],
    credentials: true
};

app.use(cors(corsOptions));
app.use(express.json());

let db: Database | null = null;

// Initialisation de la base de données
async function initDatabase() {
    if (db) return db;
    
    db = await open({
        filename: process.env.NODE_ENV === 'production' ? '/tmp/database.db' : './database.db',
        driver: sqlite3.Database
    });

    // Créer les tables si elles n'existent pas
    await db.exec(`
        CREATE TABLE IF NOT EXISTS sessions (
            id TEXT PRIMARY KEY,
            location TEXT NOT NULL,
            startTime TEXT,
            endTime TEXT,
            isActive BOOLEAN DEFAULT 1,
            createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
            updatedAt TEXT DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS loot_items (
            id TEXT PRIMARY KEY,
            sessionId TEXT NOT NULL,
            itemName TEXT NOT NULL,
            quantity INTEGER NOT NULL,
            agrisUsed BOOLEAN DEFAULT 0,
            createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (sessionId) REFERENCES sessions (id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS buff_states (
            id TEXT PRIMARY KEY,
            sessionId TEXT NOT NULL,
            buffName TEXT NOT NULL,
            isActive BOOLEAN NOT NULL,
            createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
            updatedAt TEXT DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (sessionId) REFERENCES sessions (id) ON DELETE CASCADE,
            UNIQUE(sessionId, buffName)
        );
    `);

    return db;
}

// Routes Sessions
app.get('/api/sessions', async (req, res) => {
    try {
        const db = await initDatabase();
        const { page = '1', limit = '10', location } = req.query;
        
        const pageNum = parseInt(page as string);
        const limitNum = parseInt(limit as string);
        const offset = (pageNum - 1) * limitNum;

        let whereClause = '';
        let params: any[] = [];
        
        if (location) {
            whereClause = 'WHERE location = ?';
            params.push(location);
        }

        const sessions = await db.all(
            `SELECT * FROM sessions ${whereClause} ORDER BY createdAt DESC LIMIT ? OFFSET ?`,
            [...params, limitNum, offset]
        );

        const totalCount = await db.get(
            `SELECT COUNT(*) as count FROM sessions ${whereClause}`,
            params
        );

        const totalPages = Math.ceil(totalCount.count / limitNum);

        res.json({
            sessions,
            pagination: {
                currentPage: pageNum,
                totalPages,
                totalCount: totalCount.count,
                limit: limitNum
            }
        });
    } catch (error) {
        console.error('Erreur lors de la récupération des sessions:', error);
        res.status(500).json({ error: 'Erreur serveur' });
    }
});

app.get('/api/sessions/active', async (req, res) => {
    try {
        const db = await initDatabase();
        const activeSession = await db.get(
            'SELECT * FROM sessions WHERE isActive = 1 ORDER BY createdAt DESC LIMIT 1'
        );
        res.json(activeSession || null);
    } catch (error) {
        console.error('Erreur lors de la récupération de la session active:', error);
        res.status(500).json({ error: 'Erreur serveur' });
    }
});

app.post('/api/sessions', async (req, res) => {
    try {
        const sessionData = CreateSessionSchema.parse(req.body);
        const db = await initDatabase();
        
        const sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        
        await db.run(
            'INSERT INTO sessions (id, location, startTime, isActive) VALUES (?, ?, ?, ?)',
            [sessionId, sessionData.location, sessionData.startTime || new Date().toISOString(), true]
        );

        const session = await db.get('SELECT * FROM sessions WHERE id = ?', [sessionId]);
        res.status(201).json(session);
    } catch (error) {
        if (error instanceof z.ZodError) {
            res.status(400).json({ error: 'Données invalides', details: error.errors });
        } else {
            console.error('Erreur lors de la création de session:', error);
            res.status(500).json({ error: 'Erreur serveur' });
        }
    }
});

app.put('/api/sessions/:id', async (req, res) => {
    try {
        const sessionData = UpdateSessionSchema.parse(req.body);
        const db = await initDatabase();
        
        await db.run(
            'UPDATE sessions SET location = COALESCE(?, location), startTime = COALESCE(?, startTime), endTime = COALESCE(?, endTime), isActive = COALESCE(?, isActive), updatedAt = CURRENT_TIMESTAMP WHERE id = ?',
            [sessionData.location, sessionData.startTime, sessionData.endTime, sessionData.isActive, req.params.id]
        );

        const session = await db.get('SELECT * FROM sessions WHERE id = ?', [req.params.id]);
        if (!session) {
            return res.status(404).json({ error: 'Session non trouvée' });
        }
        res.json(session);
    } catch (error) {
        if (error instanceof z.ZodError) {
            res.status(400).json({ error: 'Données invalides', details: error.errors });
        } else {
            console.error('Erreur lors de la mise à jour de session:', error);
            res.status(500).json({ error: 'Erreur serveur' });
        }
    }
});

app.delete('/api/sessions/:id', async (req, res) => {
    try {
        const db = await initDatabase();
        const result = await db.run('DELETE FROM sessions WHERE id = ?', [req.params.id]);
        
        if (result.changes === 0) {
            return res.status(404).json({ error: 'Session non trouvée' });
        }
        
        res.status(204).send();
    } catch (error) {
        console.error('Erreur lors de la suppression de session:', error);
        res.status(500).json({ error: 'Erreur serveur' });
    }
});

// Routes Loot Items
app.get('/api/loot-items/session/:sessionId', async (req, res) => {
    try {
        const db = await initDatabase();
        const lootItems = await db.all(
            'SELECT * FROM loot_items WHERE sessionId = ? ORDER BY createdAt ASC',
            [req.params.sessionId]
        );
        res.json(lootItems);
    } catch (error) {
        console.error('Erreur lors de la récupération des loot items:', error);
        res.status(500).json({ error: 'Erreur serveur' });
    }
});

app.post('/api/loot-items', async (req, res) => {
    try {
        const lootItemData = CreateLootItemSchema.parse(req.body);
        const db = await initDatabase();
        
        const lootItemId = `loot_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        
        await db.run(
            'INSERT INTO loot_items (id, sessionId, itemName, quantity, agrisUsed) VALUES (?, ?, ?, ?, ?)',
            [lootItemId, lootItemData.sessionId, lootItemData.itemName, lootItemData.quantity, lootItemData.agrisUsed || false]
        );

        const lootItem = await db.get('SELECT * FROM loot_items WHERE id = ?', [lootItemId]);
        res.status(201).json(lootItem);
    } catch (error) {
        if (error instanceof z.ZodError) {
            res.status(400).json({ error: 'Données invalides', details: error.errors });
        } else {
            console.error('Erreur lors de la création de loot item:', error);
            res.status(500).json({ error: 'Erreur serveur' });
        }
    }
});

app.put('/api/loot-items/:id', async (req, res) => {
    try {
        const lootItemData = UpdateLootItemSchema.parse(req.body);
        const db = await initDatabase();
        
        await db.run(
            'UPDATE loot_items SET quantity = COALESCE(?, quantity), agrisUsed = COALESCE(?, agrisUsed) WHERE id = ?',
            [lootItemData.quantity, lootItemData.agrisUsed, req.params.id]
        );

        const lootItem = await db.get('SELECT * FROM loot_items WHERE id = ?', [req.params.id]);
        if (!lootItem) {
            return res.status(404).json({ error: 'Loot item non trouvé' });
        }
        res.json(lootItem);
    } catch (error) {
        if (error instanceof z.ZodError) {
            res.status(400).json({ error: 'Données invalides', details: error.errors });
        } else {
            console.error('Erreur lors de la mise à jour de loot item:', error);
            res.status(500).json({ error: 'Erreur serveur' });
        }
    }
});

app.delete('/api/loot-items/:id', async (req, res) => {
    try {
        const db = await initDatabase();
        const result = await db.run('DELETE FROM loot_items WHERE id = ?', [req.params.id]);
        
        if (result.changes === 0) {
            return res.status(404).json({ error: 'Loot item non trouvé' });
        }
        
        res.status(204).send();
    } catch (error) {
        console.error('Erreur lors de la suppression de loot item:', error);
        res.status(500).json({ error: 'Erreur serveur' });
    }
});

// Routes Buff States
app.get('/api/buff-states/session/:sessionId', async (req, res) => {
    try {
        const db = await initDatabase();
        const buffStates = await db.all(
            'SELECT * FROM buff_states WHERE sessionId = ? ORDER BY createdAt ASC',
            [req.params.sessionId]
        );
        res.json(buffStates);
    } catch (error) {
        console.error('Erreur lors de la récupération des buff states:', error);
        res.status(500).json({ error: 'Erreur serveur' });
    }
});

app.post('/api/buff-states', async (req, res) => {
    try {
        const buffStateData = CreateBuffStateSchema.parse(req.body);
        const db = await initDatabase();
        
        const buffStateId = `buff_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        
        // Utiliser INSERT OR REPLACE pour gérer l'unicité
        await db.run(`
            INSERT OR REPLACE INTO buff_states (id, sessionId, buffName, isActive, updatedAt) 
            VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
        `, [buffStateId, buffStateData.sessionId, buffStateData.buffName, buffStateData.isActive]);

        const buffState = await db.get('SELECT * FROM buff_states WHERE sessionId = ? AND buffName = ?', 
            [buffStateData.sessionId, buffStateData.buffName]);
        res.status(201).json(buffState);
    } catch (error) {
        if (error instanceof z.ZodError) {
            res.status(400).json({ error: 'Données invalides', details: error.errors });
        } else {
            console.error('Erreur lors de la création/mise à jour de buff state:', error);
            res.status(500).json({ error: 'Erreur serveur' });
        }
    }
});

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Export pour Vercel
export default app;
