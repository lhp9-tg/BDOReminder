import sqlite3 from 'sqlite3';
import { open, Database } from 'sqlite';
import * as path from 'path';

let db: Database | null = null;

export async function getDatabase(): Promise<Database> {
    if (db) {
        return db;
    }

    const dbPath = process.env.NODE_ENV === 'production'
        ? ':memory:' // En production, on utilisera Vercel Postgres
        : path.join(process.cwd(), 'dev.db');

    db = await open({
        filename: dbPath,
        driver: sqlite3.Database
    });

    // Initialiser les tables si nécessaire
    await initTables(db);

    return db;
}

async function initTables(database: Database) {
    await database.exec(`
    CREATE TABLE IF NOT EXISTS grind_sessions (
      id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      start_time TEXT NOT NULL,
      end_time TEXT,
      total_duration INTEGER DEFAULT 0,
      location TEXT DEFAULT 'tshira-ruins',
      is_active BOOLEAN DEFAULT 1,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS loot_items (
      id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      session_id TEXT NOT NULL,
      item_name TEXT NOT NULL,
      quantity INTEGER DEFAULT 0,
      agris_used BOOLEAN DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (session_id) REFERENCES grind_sessions(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS buff_states (
      id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      session_id TEXT NOT NULL,
      buff_name TEXT NOT NULL,
      is_active BOOLEAN DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (session_id) REFERENCES grind_sessions(id) ON DELETE CASCADE,
      UNIQUE(session_id, buff_name)
    );

    CREATE INDEX IF NOT EXISTS idx_loot_items_session_id ON loot_items(session_id);
    CREATE INDEX IF NOT EXISTS idx_buff_states_session_id ON buff_states(session_id);
    CREATE INDEX IF NOT EXISTS idx_grind_sessions_is_active ON grind_sessions(is_active);
    CREATE INDEX IF NOT EXISTS idx_grind_sessions_location ON grind_sessions(location);
  `);

    // Migration pour ajouter la colonne location si elle n'existe pas
    try {
        await database.exec(`ALTER TABLE grind_sessions ADD COLUMN location TEXT DEFAULT 'tshira-ruins'`);
    } catch (error) {
        // La colonne existe déjà, ignorer l'erreur
    }
}
