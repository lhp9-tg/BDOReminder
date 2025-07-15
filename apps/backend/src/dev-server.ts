import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { getDatabase } from './database';

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(helmet());
app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:3000'],
  credentials: true
}));
app.use(express.json());

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Sessions API
app.get('/api/sessions', async (req, res) => {
  try {
    const db = await getDatabase();
    const sessions = await db.all(`
      SELECT * FROM grind_sessions 
      ORDER BY created_at DESC
    `);
    
    res.json({ success: true, data: sessions });
  } catch (error) {
    console.error('Error fetching sessions:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch sessions' 
    });
  }
});

app.post('/api/sessions', async (req, res) => {
  try {
    const { startTime, totalDuration = 0, isActive = true } = req.body;
    
    const db = await getDatabase();
    const result = await db.run(`
      INSERT INTO grind_sessions (start_time, total_duration, is_active)
      VALUES (?, ?, ?)
    `, [startTime, totalDuration, isActive ? 1 : 0]);
    
    const session = await db.get(`
      SELECT * FROM grind_sessions WHERE rowid = ?
    `, [result.lastID]);
    
    res.json({ success: true, data: session });
  } catch (error) {
    console.error('Error creating session:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to create session' 
    });
  }
});

app.put('/api/sessions/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { endTime, totalDuration, isActive } = req.body;
    
    const db = await getDatabase();
    
    const updates = [];
    const values = [];
    
    if (endTime !== undefined) {
      updates.push('end_time = ?');
      values.push(endTime);
    }
    if (totalDuration !== undefined) {
      updates.push('total_duration = ?');
      values.push(totalDuration);
    }
    if (isActive !== undefined) {
      updates.push('is_active = ?');
      values.push(isActive ? 1 : 0);
    }
    
    updates.push('updated_at = CURRENT_TIMESTAMP');
    values.push(id);
    
    await db.run(`
      UPDATE grind_sessions 
      SET ${updates.join(', ')}
      WHERE id = ?
    `, values);
    
    const session = await db.get(`
      SELECT * FROM grind_sessions WHERE id = ?
    `, [id]);
    
    res.json({ success: true, data: session });
  } catch (error) {
    console.error('Error updating session:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to update session' 
    });
  }
});

app.delete('/api/sessions/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const db = await getDatabase();
    
    await db.run('DELETE FROM grind_sessions WHERE id = ?', [id]);
    
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting session:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to delete session' 
    });
  }
});

// Loot Items API
app.get('/api/loot-items', async (req, res) => {
  try {
    const { sessionId } = req.query;
    const db = await getDatabase();
    
    let query = 'SELECT * FROM loot_items';
    let params: any[] = [];
    
    if (sessionId) {
      query += ' WHERE session_id = ?';
      params.push(sessionId);
    }
    
    query += ' ORDER BY created_at DESC';
    
    const items = await db.all(query, params);
    
    res.json({ success: true, data: items });
  } catch (error) {
    console.error('Error fetching loot items:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch loot items' 
    });
  }
});

app.post('/api/loot-items', async (req, res) => {
  try {
    const { sessionId, itemName, quantity = 0, agrisUsed = false } = req.body;
    
    const db = await getDatabase();
    const result = await db.run(`
      INSERT INTO loot_items (session_id, item_name, quantity, agris_used)
      VALUES (?, ?, ?, ?)
    `, [sessionId, itemName, quantity, agrisUsed ? 1 : 0]);
    
    const item = await db.get(`
      SELECT * FROM loot_items WHERE rowid = ?
    `, [result.lastID]);
    
    res.json({ success: true, data: item });
  } catch (error) {
    console.error('Error creating loot item:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to create loot item' 
    });
  }
});

app.put('/api/loot-items/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { quantity, agrisUsed } = req.body;
    
    const db = await getDatabase();
    
    await db.run(`
      UPDATE loot_items 
      SET quantity = ?, agris_used = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `, [quantity, agrisUsed ? 1 : 0, id]);
    
    const item = await db.get(`
      SELECT * FROM loot_items WHERE id = ?
    `, [id]);
    
    res.json({ success: true, data: item });
  } catch (error) {
    console.error('Error updating loot item:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to update loot item' 
    });
  }
});

app.delete('/api/loot-items/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const db = await getDatabase();
    
    await db.run('DELETE FROM loot_items WHERE id = ?', [id]);
    
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting loot item:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to delete loot item' 
    });
  }
});

// Buff States API
app.get('/api/buff-states', async (req, res) => {
  try {
    const { sessionId } = req.query;
    const db = await getDatabase();
    
    let query = 'SELECT * FROM buff_states';
    let params: any[] = [];
    
    if (sessionId) {
      query += ' WHERE session_id = ?';
      params.push(sessionId);
    }
    
    query += ' ORDER BY created_at DESC';
    
    const states = await db.all(query, params);
    
    res.json({ success: true, data: states });
  } catch (error) {
    console.error('Error fetching buff states:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch buff states' 
    });
  }
});

app.post('/api/buff-states', async (req, res) => {
  try {
    const { sessionId, buffName, isActive = false } = req.body;
    
    const db = await getDatabase();
    
    // Upsert: insert ou update si existe déjà
    await db.run(`
      INSERT OR REPLACE INTO buff_states (session_id, buff_name, is_active)
      VALUES (?, ?, ?)
    `, [sessionId, buffName, isActive ? 1 : 0]);
    
    const state = await db.get(`
      SELECT * FROM buff_states WHERE session_id = ? AND buff_name = ?
    `, [sessionId, buffName]);
    
    res.json({ success: true, data: state });
  } catch (error) {
    console.error('Error updating buff state:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to update buff state' 
    });
  }
});

app.delete('/api/buff-states/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const db = await getDatabase();
    
    await db.run('DELETE FROM buff_states WHERE id = ?', [id]);
    
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting buff state:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to delete buff state' 
    });
  }
});

// Error handling middleware
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ 
    success: false, 
    error: 'Internal server error' 
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ 
    success: false, 
    error: 'Not found' 
  });
});

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📊 API available at http://localhost:${PORT}/api`);
});

export default app;
