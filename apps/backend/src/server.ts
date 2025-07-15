import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import { sql } from '@vercel/postgres';
import { z } from 'zod';
import type { 
  GrindSession, 
  LootItem, 
  BuffState, 
  SessionWithDetails,
  CreateSessionDTO,
  UpdateSessionDTO,
  CreateLootItemDTO,
  UpdateLootItemDTO,
  CreateBuffStateDTO,
  UpdateBuffStateDTO,
  ApiResponse
} from '@bdogrindtimer/shared';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(helmet());
app.use(cors({
  origin: process.env.NODE_ENV === 'production' 
    ? ['https://your-vercel-domain.vercel.app'] 
    : ['http://localhost:5174'],
  credentials: true
}));
app.use(express.json());

// Schemas de validation Zod
const createSessionSchema = z.object({
  spotName: z.string().min(1),
  sessionNumber: z.number().int().positive(),
  agrisUsed: z.boolean().optional().default(false)
});

const updateSessionSchema = z.object({
  endTime: z.string().optional(),
  totalMinutes: z.number().int().nonnegative().optional(),
  agrisUsed: z.boolean().optional()
});

const createLootItemSchema = z.object({
  sessionId: z.string().uuid(),
  itemName: z.string().min(1),
  quantity: z.number().int().nonnegative()
});

const updateLootItemSchema = z.object({
  quantity: z.number().int().nonnegative()
});

const createBuffStateSchema = z.object({
  sessionId: z.string().uuid(),
  buffRepas: z.boolean(),
  pets: z.boolean(),
  buffsTente: z.boolean(),
  pierreAlchimie: z.boolean()
});

const updateBuffStateSchema = z.object({
  buffRepas: z.boolean().optional(),
  pets: z.boolean().optional(),
  buffsTente: z.boolean().optional(),
  pierreAlchimie: z.boolean().optional()
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Sessions endpoints
app.get('/api/sessions', async (req, res) => {
  try {
    const result = await sql`
      SELECT s.*, 
             json_agg(
               json_build_object(
                 'id', l.id,
                 'sessionId', l.session_id,
                 'itemName', l.item_name,
                 'quantity', l.quantity
               )
             ) FILTER (WHERE l.id IS NOT NULL) as loot_items,
             json_build_object(
               'id', b.id,
               'sessionId', b.session_id,
               'buffRepas', b.buff_repas,
               'pets', b.pets,
               'buffsTente', b.buffs_tente,
               'pierreAlchimie', b.pierre_alchimie,
               'createdAt', b.created_at,
               'updatedAt', b.updated_at
             ) as buff_state
      FROM grind_sessions s
      LEFT JOIN loot_items l ON s.id = l.session_id
      LEFT JOIN buff_states b ON s.id = b.session_id
      GROUP BY s.id, b.id, b.session_id, b.buff_repas, b.pets, b.buffs_tente, b.pierre_alchimie, b.created_at, b.updated_at
      ORDER BY s.created_at DESC
    `;

    const sessions: SessionWithDetails[] = result.rows.map(row => ({
      id: row.id,
      spotName: row.spot_name,
      startTime: row.start_time,
      endTime: row.end_time,
      totalMinutes: row.total_minutes,
      agrisUsed: row.agris_used,
      sessionNumber: row.session_number,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      lootItems: row.loot_items || [],
      buffState: row.buff_state?.id ? row.buff_state : undefined
    }));

    const response: ApiResponse<SessionWithDetails[]> = {
      success: true,
      data: sessions
    };
    
    res.json(response);
  } catch (error) {
    console.error('Error fetching sessions:', error);
    const response: ApiResponse<never> = {
      success: false,
      error: 'Failed to fetch sessions'
    };
    res.status(500).json(response);
  }
});

app.post('/api/sessions', async (req, res) => {
  try {
    const data = createSessionSchema.parse(req.body);
    
    const result = await sql`
      INSERT INTO grind_sessions (spot_name, session_number, agris_used, start_time)
      VALUES (${data.spotName}, ${data.sessionNumber}, ${data.agrisUsed}, NOW())
      RETURNING *
    `;

    const session: GrindSession = {
      id: result.rows[0].id,
      spotName: result.rows[0].spot_name,
      startTime: result.rows[0].start_time,
      endTime: result.rows[0].end_time,
      totalMinutes: result.rows[0].total_minutes,
      agrisUsed: result.rows[0].agris_used,
      sessionNumber: result.rows[0].session_number,
      createdAt: result.rows[0].created_at,
      updatedAt: result.rows[0].updated_at
    };

    const response: ApiResponse<GrindSession> = {
      success: true,
      data: session
    };
    
    res.status(201).json(response);
  } catch (error) {
    console.error('Error creating session:', error);
    const response: ApiResponse<never> = {
      success: false,
      error: error instanceof z.ZodError ? 'Invalid data' : 'Failed to create session'
    };
    res.status(400).json(response);
  }
});

app.patch('/api/sessions/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const data = updateSessionSchema.parse(req.body);
    
    const updateFields: string[] = [];
    const updateValues: any[] = [];
    let paramIndex = 1;

    if (data.endTime !== undefined) {
      updateFields.push(`end_time = $${paramIndex++}`);
      updateValues.push(data.endTime);
    }
    if (data.totalMinutes !== undefined) {
      updateFields.push(`total_minutes = $${paramIndex++}`);
      updateValues.push(data.totalMinutes);
    }
    if (data.agrisUsed !== undefined) {
      updateFields.push(`agris_used = $${paramIndex++}`);
      updateValues.push(data.agrisUsed);
    }

    updateFields.push(`updated_at = NOW()`);
    updateValues.push(id);

    const query = `
      UPDATE grind_sessions 
      SET ${updateFields.join(', ')}
      WHERE id = $${paramIndex}
      RETURNING *
    `;

    const result = await sql.query(query, updateValues);

    if (result.rows.length === 0) {
      const response: ApiResponse<never> = {
        success: false,
        error: 'Session not found'
      };
      return res.status(404).json(response);
    }

    const session: GrindSession = {
      id: result.rows[0].id,
      spotName: result.rows[0].spot_name,
      startTime: result.rows[0].start_time,
      endTime: result.rows[0].end_time,
      totalMinutes: result.rows[0].total_minutes,
      agrisUsed: result.rows[0].agris_used,
      sessionNumber: result.rows[0].session_number,
      createdAt: result.rows[0].created_at,
      updatedAt: result.rows[0].updated_at
    };

    const response: ApiResponse<GrindSession> = {
      success: true,
      data: session
    };
    
    res.json(response);
  } catch (error) {
    console.error('Error updating session:', error);
    const response: ApiResponse<never> = {
      success: false,
      error: error instanceof z.ZodError ? 'Invalid data' : 'Failed to update session'
    };
    res.status(400).json(response);
  }
});

// Loot items endpoints
app.post('/api/loot-items', async (req, res) => {
  try {
    const data = createLootItemSchema.parse(req.body);
    
    const result = await sql`
      INSERT INTO loot_items (session_id, item_name, quantity)
      VALUES (${data.sessionId}, ${data.itemName}, ${data.quantity})
      ON CONFLICT (session_id, item_name)
      DO UPDATE SET quantity = ${data.quantity}, updated_at = NOW()
      RETURNING *
    `;

    const lootItem: LootItem = {
      id: result.rows[0].id,
      sessionId: result.rows[0].session_id,
      itemName: result.rows[0].item_name,
      quantity: result.rows[0].quantity
    };

    const response: ApiResponse<LootItem> = {
      success: true,
      data: lootItem
    };
    
    res.status(201).json(response);
  } catch (error) {
    console.error('Error creating loot item:', error);
    const response: ApiResponse<never> = {
      success: false,
      error: error instanceof z.ZodError ? 'Invalid data' : 'Failed to create loot item'
    };
    res.status(400).json(response);
  }
});

// Buff states endpoints
app.post('/api/buff-states', async (req, res) => {
  try {
    const data = createBuffStateSchema.parse(req.body);
    
    const result = await sql`
      INSERT INTO buff_states (session_id, buff_repas, pets, buffs_tente, pierre_alchimie)
      VALUES (${data.sessionId}, ${data.buffRepas}, ${data.pets}, ${data.buffsTente}, ${data.pierreAlchimie})
      ON CONFLICT (session_id)
      DO UPDATE SET 
        buff_repas = ${data.buffRepas},
        pets = ${data.pets},
        buffs_tente = ${data.buffsTente},
        pierre_alchimie = ${data.pierreAlchimie},
        updated_at = NOW()
      RETURNING *
    `;

    const buffState: BuffState = {
      id: result.rows[0].id,
      sessionId: result.rows[0].session_id,
      buffRepas: result.rows[0].buff_repas,
      pets: result.rows[0].pets,
      buffsTente: result.rows[0].buffs_tente,
      pierreAlchimie: result.rows[0].pierre_alchimie,
      createdAt: result.rows[0].created_at,
      updatedAt: result.rows[0].updated_at
    };

    const response: ApiResponse<BuffState> = {
      success: true,
      data: buffState
    };
    
    res.status(201).json(response);
  } catch (error) {
    console.error('Error creating buff state:', error);
    const response: ApiResponse<never> = {
      success: false,
      error: error instanceof z.ZodError ? 'Invalid data' : 'Failed to create buff state'
    };
    res.status(400).json(response);
  }
});

app.patch('/api/buff-states/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const data = updateBuffStateSchema.parse(req.body);
    
    const updateFields: string[] = [];
    const updateValues: any[] = [];
    let paramIndex = 1;

    if (data.buffRepas !== undefined) {
      updateFields.push(`buff_repas = $${paramIndex++}`);
      updateValues.push(data.buffRepas);
    }
    if (data.pets !== undefined) {
      updateFields.push(`pets = $${paramIndex++}`);
      updateValues.push(data.pets);
    }
    if (data.buffsTente !== undefined) {
      updateFields.push(`buffs_tente = $${paramIndex++}`);
      updateValues.push(data.buffsTente);
    }
    if (data.pierreAlchimie !== undefined) {
      updateFields.push(`pierre_alchimie = $${paramIndex++}`);
      updateValues.push(data.pierreAlchimie);
    }

    updateFields.push(`updated_at = NOW()`);
    updateValues.push(sessionId);

    const query = `
      UPDATE buff_states 
      SET ${updateFields.join(', ')}
      WHERE session_id = $${paramIndex}
      RETURNING *
    `;

    const result = await sql.query(query, updateValues);

    if (result.rows.length === 0) {
      const response: ApiResponse<never> = {
        success: false,
        error: 'Buff state not found'
      };
      return res.status(404).json(response);
    }

    const buffState: BuffState = {
      id: result.rows[0].id,
      sessionId: result.rows[0].session_id,
      buffRepas: result.rows[0].buff_repas,
      pets: result.rows[0].pets,
      buffsTente: result.rows[0].buffs_tente,
      pierreAlchimie: result.rows[0].pierre_alchimie,
      createdAt: result.rows[0].created_at,
      updatedAt: result.rows[0].updated_at
    };

    const response: ApiResponse<BuffState> = {
      success: true,
      data: buffState
    };
    
    res.json(response);
  } catch (error) {
    console.error('Error updating buff state:', error);
    const response: ApiResponse<never> = {
      success: false,
      error: error instanceof z.ZodError ? 'Invalid data' : 'Failed to update buff state'
    };
    res.status(400).json(response);
  }
});

// Error handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error(err.stack);
  const response: ApiResponse<never> = {
    success: false,
    error: 'Internal server error'
  };
  res.status(500).json(response);
});

app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
