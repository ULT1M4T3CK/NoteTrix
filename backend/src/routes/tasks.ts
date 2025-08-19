import { Router, Request, Response } from 'express';
import { AuthRequest } from '../types';
import pool from '../database/connection';

const router = Router();

// Get all tasks for user
router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    const { completed } = req.query;
    
    let query = `
      SELECT t.id, t.title, t.description, t.completed, t.assigned_to, t.priority, t.due_date, t.category, t.tags, t.dependencies, t.confidence_score, t.ai_reasoning, t.created_at, t.updated_at,
             n.title as source_note_title
       FROM tasks t
       LEFT JOIN notes n ON t.source_note_id = n.id
       WHERE t.user_id = $1
    `;
    
    const params: any[] = [userId];
    
    if (completed !== undefined) {
      query += ` AND t.completed = $2`;
      params.push(completed === 'true' ? true : false);
    }
    
    query += ` ORDER BY t.created_at DESC`;

    const result = await pool.query(query, params);

    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('Error fetching tasks:', error);
    res.status(500).json({ error: 'Failed to fetch tasks' });
  }
});

// Get single task
router.get('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;

    const result = await pool.query(
      `SELECT t.id, t.title, t.description, t.completed, t.assigned_to, t.priority, t.due_date, t.category, t.tags, t.dependencies, t.confidence_score, t.ai_reasoning, t.created_at, t.updated_at,
              n.title as source_note_title
       FROM tasks t
       LEFT JOIN notes n ON t.source_note_id = n.id
       WHERE t.id = $1 AND t.user_id = $2`,
      [id, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Task not found' });
    }

    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error fetching task:', error);
    res.status(500).json({ error: 'Failed to fetch task' });
  }
});

// Create new task manually
router.post('/', async (req: AuthRequest, res: Response) => {
  try {
    const { title, description } = req.body;
    const userId = req.user?.id;

    if (!title) {
      return res.status(400).json({ error: 'Title is required' });
    }

    const result = await pool.query(
      'INSERT INTO tasks (user_id, title, description) VALUES ($1, $2, $3) RETURNING id, title, description, completed, created_at, updated_at',
      [userId, title, description]
    );

    res.status(201).json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error creating task:', error);
    res.status(500).json({ error: 'Failed to create task' });
  }
});

// Update task (mark complete/incomplete)
router.put('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { title, description, completed } = req.body;
    const userId = req.user?.id;

    let query = 'UPDATE tasks SET updated_at = CURRENT_TIMESTAMP';
    const params: any[] = [];
    let paramIndex = 1;

    if (title !== undefined) {
      query += `, title = $${paramIndex}`;
      params.push(title);
      paramIndex++;
    }

    if (description !== undefined) {
      query += `, description = $${paramIndex}`;
      params.push(description);
      paramIndex++;
    }

    if (completed !== undefined) {
      query += `, completed = $${paramIndex}`;
      params.push(completed);
      paramIndex++;
    }

    query += ` WHERE id = $${paramIndex} AND user_id = $${paramIndex + 1} RETURNING id, title, description, completed, created_at, updated_at`;
    params.push(id, userId);

    const result = await pool.query(query, params);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Task not found' });
    }

    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error updating task:', error);
    res.status(500).json({ error: 'Failed to update task' });
  }
});

// Toggle task completion
router.patch('/:id/toggle', async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;

    const result = await pool.query(
      `UPDATE tasks 
       SET completed = NOT completed, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $1 AND user_id = $2 
       RETURNING id, title, description, completed, created_at, updated_at`,
      [id, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Task not found' });
    }

    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error toggling task:', error);
    res.status(500).json({ error: 'Failed to toggle task' });
  }
});

// Delete task
router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;

    const result = await pool.query(
      'DELETE FROM tasks WHERE id = $1 AND user_id = $2 RETURNING id',
      [id, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Task not found' });
    }

    res.json({
      success: true,
      message: 'Task deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting task:', error);
    res.status(500).json({ error: 'Failed to delete task' });
  }
});

export { router as tasksRoutes };
