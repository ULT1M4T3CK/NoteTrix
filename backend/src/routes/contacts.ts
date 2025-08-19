import { Router, Request, Response } from 'express';
import { AuthRequest } from '../types';
import pool from '../database/connection';
import perplexityService from '../services/perplexityService';

const router = Router();

// Get all contacts for user
router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    
    const result = await pool.query(
      `SELECT c.id, c.name, c.email, c.phone, c.confidence_score, c.ai_insights, c.task_history, c.created_at, c.updated_at,
              n.title as source_note_title
       FROM contacts c
       LEFT JOIN notes n ON c.source_note_id = n.id
       WHERE c.user_id = $1
       ORDER BY c.name ASC`,
      [userId]
    );

    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('Error fetching contacts:', error);
    res.status(500).json({ error: 'Failed to fetch contacts' });
  }
});

// Get single contact
router.get('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;

    const result = await pool.query(
      `SELECT c.id, c.name, c.email, c.phone, c.confidence_score, c.ai_insights, c.task_history, c.created_at, c.updated_at,
              n.title as source_note_title
       FROM contacts c
       LEFT JOIN notes n ON c.source_note_id = n.id
       WHERE c.id = $1 AND c.user_id = $2`,
      [id, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Contact not found' });
    }

    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error fetching contact:', error);
    res.status(500).json({ error: 'Failed to fetch contact' });
  }
});

// Create new contact manually
router.post('/', async (req: AuthRequest, res: Response) => {
  try {
    const { name, email, phone } = req.body;
    const userId = req.user?.id;

    if (!name) {
      return res.status(400).json({ error: 'Name is required' });
    }

    const result = await pool.query(
      'INSERT INTO contacts (user_id, name, email, phone) VALUES ($1, $2, $3, $4) RETURNING id, name, email, phone, created_at, updated_at',
      [userId, name, email, phone]
    );

    res.status(201).json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error creating contact:', error);
    res.status(500).json({ error: 'Failed to create contact' });
  }
});

// Update contact
router.put('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { name, email, phone } = req.body;
    const userId = req.user?.id;

    if (!name) {
      return res.status(400).json({ error: 'Name is required' });
    }

    const result = await pool.query(
      'UPDATE contacts SET name = $1, email = $2, phone = $3, updated_at = CURRENT_TIMESTAMP WHERE id = $4 AND user_id = $5 RETURNING id, name, email, phone, created_at, updated_at',
      [name, email, phone, id, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Contact not found' });
    }

    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error updating contact:', error);
    res.status(500).json({ error: 'Failed to update contact' });
  }
});

// Delete contact
router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;

    const result = await pool.query(
      'DELETE FROM contacts WHERE id = $1 AND user_id = $2 RETURNING id',
      [id, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Contact not found' });
    }

    res.json({
      success: true,
      message: 'Contact deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting contact:', error);
    res.status(500).json({ error: 'Failed to delete contact' });
  }
});

// Enrich contact with AI insights
router.post('/:id/enrich', async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;

    // Get contact details
    const contactResult = await pool.query(
      'SELECT name, email, phone FROM contacts WHERE id = $1 AND user_id = $2',
      [id, userId]
    );

    if (contactResult.rows.length === 0) {
      return res.status(404).json({ error: 'Contact not found' });
    }

    const contact = contactResult.rows[0];

    // Get AI enrichment
    const enrichment = await perplexityService.enrichContact(contact);

    // Update contact with AI insights
    await pool.query(
      'UPDATE contacts SET ai_insights = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
      [enrichment.insights, id]
    );

    res.json({
      success: true,
      data: {
        contact: contact,
        enrichment: enrichment
      }
    });
  } catch (error) {
    console.error('Error enriching contact:', error);
    res.status(500).json({ error: 'Failed to enrich contact' });
  }
});

export { router as contactsRoutes };
