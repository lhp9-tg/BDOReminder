import { sql } from '@vercel/postgres';
import dotenv from 'dotenv';

dotenv.config();

async function createTables() {
  try {
    console.log('🗄️  Creating database tables...');

    // Table des sessions de grind
    await sql`
      CREATE TABLE IF NOT EXISTS grind_sessions (
        id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
        spot_name VARCHAR(255) NOT NULL,
        session_number INTEGER NOT NULL,
        start_time TIMESTAMP WITH TIME ZONE NOT NULL,
        end_time TIMESTAMP WITH TIME ZONE,
        total_minutes INTEGER DEFAULT 0,
        agris_used BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `;

    // Table des items de loot
    await sql`
      CREATE TABLE IF NOT EXISTS loot_items (
        id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
        session_id UUID NOT NULL REFERENCES grind_sessions(id) ON DELETE CASCADE,
        item_name VARCHAR(255) NOT NULL,
        quantity INTEGER NOT NULL DEFAULT 0,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        UNIQUE(session_id, item_name)
      );
    `;

    // Table des états de buffs
    await sql`
      CREATE TABLE IF NOT EXISTS buff_states (
        id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
        session_id UUID NOT NULL REFERENCES grind_sessions(id) ON DELETE CASCADE,
        buff_repas BOOLEAN DEFAULT FALSE,
        pets BOOLEAN DEFAULT FALSE,
        buffs_tente BOOLEAN DEFAULT FALSE,
        pierre_alchimie BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        UNIQUE(session_id)
      );
    `;

    // Index pour optimiser les requêtes
    await sql`
      CREATE INDEX IF NOT EXISTS idx_grind_sessions_created_at 
      ON grind_sessions(created_at DESC);
    `;

    await sql`
      CREATE INDEX IF NOT EXISTS idx_loot_items_session_id 
      ON loot_items(session_id);
    `;

    await sql`
      CREATE INDEX IF NOT EXISTS idx_buff_states_session_id 
      ON buff_states(session_id);
    `;

    console.log('✅ Database tables created successfully!');
  } catch (error) {
    console.error('❌ Error creating tables:', error);
    throw error;
  }
}

async function main() {
  try {
    await createTables();
    console.log('🎉 Migration completed successfully!');
  } catch (error) {
    console.error('💥 Migration failed:', error);
    process.exit(1);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}
