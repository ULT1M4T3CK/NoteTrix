import { Router, Request, Response } from 'express';
import { body, validationResult } from 'express-validator';
import { AuthRequest } from '../types';
import pool from '../database/connection';
import perplexityService from '../services/perplexityService';

const router = Router();

// Get all notes for user
router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    
    const result = await pool.query(
      'SELECT id, title, content, created_at, updated_at FROM notes WHERE user_id = $1 ORDER BY updated_at DESC',
      [userId]
    );

    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('Error fetching notes:', error);
    res.status(500).json({ error: 'Failed to fetch notes' });
  }
});

// Get single note
router.get('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;

    const result = await pool.query(
      'SELECT id, title, content, created_at, updated_at FROM notes WHERE id = $1 AND user_id = $2',
      [id, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Note not found' });
    }

    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error fetching note:', error);
    res.status(500).json({ error: 'Failed to fetch note' });
  }
});

// Create new note
router.post('/', [
  body('title').notEmpty().trim(),
  body('content').notEmpty()
], async (req: AuthRequest, res: Response) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { title, content } = req.body;
    const userId = req.user?.id;

    // Create note
    const result = await pool.query(
      'INSERT INTO notes (user_id, title, content) VALUES ($1, $2, $3) RETURNING id, title, content, created_at, updated_at',
      [userId, title, content]
    );

    const newNote = result.rows[0];

    // Parse note with Perplexity AI
    try {
      const parsedData = await perplexityService.parseNote(content);
      
      // Save extracted contacts with enhanced data
      for (const contact of parsedData.contacts) {
        await pool.query(
          'INSERT INTO contacts (user_id, name, email, phone, source_note_id, confidence_score, ai_insights) VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT DO NOTHING',
          [userId, contact.name, contact.email, contact.phone, newNote.id, contact.confidence_score || 0.8, contact.ai_insights || '']
        );
      }

      // Save extracted tasks with enhanced data
      for (const task of parsedData.tasks) {
        const dueDate = task.due_date ? new Date(task.due_date) : null;
        await pool.query(
          'INSERT INTO tasks (user_id, title, description, source_note_id, assigned_to, priority, due_date, category, tags, dependencies, confidence_score, ai_reasoning) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)',
          [
            userId, 
            task.title, 
            task.description, 
            newNote.id,
            task.assigned_to || null,
            task.priority || 'medium',
            dueDate,
            task.category || null,
            task.tags || [],
            task.dependencies || [],
            task.confidence_score || 0.8,
            task.ai_reasoning || ''
          ]
        );
      }
    } catch (aiError) {
      console.error('AI parsing error:', aiError);
      // Continue even if AI parsing fails
    }

    res.status(201).json({
      success: true,
      data: newNote
    });
  } catch (error) {
    console.error('Error creating note:', error);
    res.status(500).json({ error: 'Failed to create note' });
  }
});

// Update note
router.put('/:id', [
  body('title').notEmpty().trim(),
  body('content').notEmpty()
], async (req: AuthRequest, res: Response) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id } = req.params;
    const { title, content } = req.body;
    const userId = req.user?.id;

    // Update note
    const result = await pool.query(
      'UPDATE notes SET title = $1, content = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $3 AND user_id = $4 RETURNING id, title, content, created_at, updated_at',
      [title, content, id, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Note not found' });
    }

    const updatedNote = result.rows[0];

    // Re-parse note with Perplexity AI
    try {
      const parsedData = await perplexityService.parseNote(content);
      
      // Update contacts and tasks for this note
      // Note: This is a simplified approach. In production, you might want to be more sophisticated
      // about updating existing contacts/tasks vs creating new ones
    } catch (aiError) {
      console.error('AI parsing error on update:', aiError);
    }

    res.json({
      success: true,
      data: updatedNote
    });
  } catch (error) {
    console.error('Error updating note:', error);
    res.status(500).json({ error: 'Failed to update note' });
  }
});

// Delete note
router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;

    const result = await pool.query(
      'DELETE FROM notes WHERE id = $1 AND user_id = $2 RETURNING id',
      [id, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Note not found' });
    }

    res.json({
      success: true,
      message: 'Note deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting note:', error);
    res.status(500).json({ error: 'Failed to delete note' });
  }
});

export { router as notesRoutes };
