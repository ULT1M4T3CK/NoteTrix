export interface User {
  id: string;
  email: string;
  password_hash: string;
  created_at: Date;
  updated_at: Date;
}

export interface Note {
  id: string;
  user_id: string;
  title: string;
  content: string;
  created_at: Date;
  updated_at: Date;
}

export interface Contact {
  id: string;
  user_id: string;
  name: string;
  email?: string;
  phone?: string;
  source_note_id?: string;
  confidence_score?: number;
  ai_insights?: string;
  task_history?: string[];
  created_at: Date;
  updated_at: Date;
}

export interface Task {
  id: string;
  user_id: string;
  title: string;
  description?: string;
  completed: boolean;
  source_note_id?: string;
  assigned_to?: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  due_date?: Date;
  category?: string;
  tags?: string[];
  dependencies?: string[];
  confidence_score?: number;
  ai_reasoning?: string;
  created_at: Date;
  updated_at: Date;
}

export interface PerplexityResponse {
  id: string;
  model: string;
  object: string;
  created: number;
  choices: Array<{
    index: number;
    message: {
      role: string;
      content: string;
    };
    finish_reason: string;
  }>;
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

export interface ParsedNoteData {
  contacts: Array<{
    name: string;
    email?: string;
    phone?: string;
    confidence_score?: number;
    ai_insights?: string;
  }>;
  tasks: Array<{
    title: string;
    description?: string;
    assigned_to?: string;
    priority: 'low' | 'medium' | 'high' | 'urgent';
    due_date?: string;
    category?: string;
    tags?: string[];
    dependencies?: string[];
    confidence_score?: number;
    ai_reasoning?: string;
  }>;
}

import { Request } from 'express';

export interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
  };
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}
