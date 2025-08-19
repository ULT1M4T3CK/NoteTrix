import axios from 'axios';
import { PerplexityResponse, ParsedNoteData } from '../types';

class PerplexityService {
  private apiKey: string;
  private baseUrl = 'https://api.perplexity.ai/chat/completions';

  constructor() {
    this.apiKey = process.env.PERPLEXITY_API_KEY || '';
    if (!this.apiKey) {
      throw new Error('PERPLEXITY_API_KEY is required');
    }
  }

  async parseNote(content: string): Promise<ParsedNoteData> {
    try {
      const prompt = `
        Analyze the following note content and extract:
        1. Contact information (names, email addresses, phone numbers)
        2. Action items and tasks with intelligent assignment and prioritization
        
        Note content:
        ${content}
        
        Please respond with a JSON object in this exact format:
        {
          "contacts": [
            {
              "name": "Full Name",
              "email": "email@example.com",
              "phone": "+1234567890",
              "confidence_score": 0.95,
              "ai_insights": "Brief insights about this contact based on context"
            }
          ],
          "tasks": [
            {
              "title": "Task description",
              "description": "Additional context if available",
              "assigned_to": "Contact name if clear from context",
              "priority": "low|medium|high|urgent",
              "due_date": "YYYY-MM-DD if mentioned",
              "category": "work|personal|meeting|follow-up",
              "tags": ["tag1", "tag2"],
              "dependencies": ["task1", "task2"],
              "confidence_score": 0.9,
              "ai_reasoning": "Why this task was assigned this priority/assignment"
            }
          ]
        }
        
        Guidelines:
        - Assign tasks to contacts when there's clear context
        - Determine priority based on urgency words (urgent, ASAP, important, etc.)
        - Extract due dates from natural language (tomorrow, next week, etc.)
        - Categorize tasks appropriately
        - Only include contacts and tasks that are clearly identifiable
        - Provide confidence scores (0.0-1.0) for each extraction
        - Include AI reasoning for task assignments and priorities
      `;

      const response = await axios.post<PerplexityResponse>(
        this.baseUrl,
        {
          model: 'sonar',
          messages: [
            {
              role: 'user',
              content: prompt
            }
          ],
          max_tokens: 1000,
          temperature: 0.1
        },
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json'
          }
        }
      );

      const aiResponse = response.data.choices[0]?.message?.content;
      
      if (!aiResponse) {
        throw new Error('No response from Perplexity AI');
      }

      // Clean the response - remove markdown formatting if present
      let cleanResponse = aiResponse.trim();
      if (cleanResponse.startsWith('```json')) {
        cleanResponse = cleanResponse.replace(/^```json\n/, '').replace(/\n```$/, '');
      } else if (cleanResponse.startsWith('```')) {
        cleanResponse = cleanResponse.replace(/^```\n/, '').replace(/\n```$/, '');
      }

      // Parse the JSON response
      const parsedData = JSON.parse(cleanResponse) as ParsedNoteData;
      
      // Validate the response structure
      if (!parsedData.contacts || !parsedData.tasks) {
        throw new Error('Invalid response structure from Perplexity AI');
      }

      return parsedData;
    } catch (error: any) {
      console.error('Error parsing note with Perplexity AI:', error);
      
      // Log more details about the error
      if (error.response) {
        console.error('Perplexity API Error Response:', error.response.data);
        console.error('Status:', error.response.status);
      }
      
      // Return empty data structure on error
      return {
        contacts: [],
        tasks: []
      };
    }
  }

  async extractContacts(content: string): Promise<Array<{ name: string; email?: string; phone?: string }>> {
    const parsedData = await this.parseNote(content);
    return parsedData.contacts;
  }

  async extractTasks(content: string): Promise<Array<{ title: string; description?: string }>> {
    const parsedData = await this.parseNote(content);
    return parsedData.tasks;
  }

  async enrichContact(contact: { name: string; email?: string; phone?: string }): Promise<{
    insights: string;
    suggestedTags: string[];
    relatedTasks: string[];
  }> {
    try {
      const prompt = `
        Analyze this contact and provide insights:
        Name: ${contact.name}
        Email: ${contact.email || 'Not provided'}
        Phone: ${contact.phone || 'Not provided'}
        
        Provide a JSON response with:
        {
          "insights": "Brief professional insights about this contact",
          "suggestedTags": ["tag1", "tag2"],
          "relatedTasks": ["task1", "task2"]
        }
      `;

      const response = await axios.post<PerplexityResponse>(
        this.baseUrl,
        {
          model: 'sonar',
          messages: [{ role: 'user', content: prompt }],
          max_tokens: 500,
          temperature: 0.1
        },
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json'
          }
        }
      );

      const aiResponse = response.data.choices[0]?.message?.content;
      if (!aiResponse) {
        throw new Error('No response from Perplexity AI');
      }

      let cleanResponse = aiResponse.trim();
      if (cleanResponse.startsWith('```json')) {
        cleanResponse = cleanResponse.replace(/^```json\n/, '').replace(/\n```$/, '');
      } else if (cleanResponse.startsWith('```')) {
        cleanResponse = cleanResponse.replace(/^```\n/, '').replace(/\n```$/, '');
      }

      return JSON.parse(cleanResponse);
    } catch (error: any) {
      console.error('Error enriching contact:', error);
      return {
        insights: 'Unable to generate insights',
        suggestedTags: [],
        relatedTasks: []
      };
    }
  }

  async suggestTaskAssignment(task: { title: string; description?: string }, contacts: Array<{ name: string; email?: string }>): Promise<{
    suggestedAssignee: string;
    confidence: number;
    reasoning: string;
  }> {
    try {
      const contactsList = contacts.map(c => `${c.name} (${c.email || 'no email'})`).join(', ');
      const prompt = `
        Suggest the best person to assign this task to:
        
        Task: ${task.title}
        Description: ${task.description || 'No description'}
        
        Available contacts: ${contactsList}
        
        Respond with JSON:
        {
          "suggestedAssignee": "Contact name",
          "confidence": 0.85,
          "reasoning": "Why this person is the best fit"
        }
      `;

      const response = await axios.post<PerplexityResponse>(
        this.baseUrl,
        {
          model: 'sonar',
          messages: [{ role: 'user', content: prompt }],
          max_tokens: 300,
          temperature: 0.1
        },
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json'
          }
        }
      );

      const aiResponse = response.data.choices[0]?.message?.content;
      if (!aiResponse) {
        throw new Error('No response from Perplexity AI');
      }

      let cleanResponse = aiResponse.trim();
      if (cleanResponse.startsWith('```json')) {
        cleanResponse = cleanResponse.replace(/^```json\n/, '').replace(/\n```$/, '');
      } else if (cleanResponse.startsWith('```')) {
        cleanResponse = cleanResponse.replace(/^```\n/, '').replace(/\n```$/, '');
      }

      return JSON.parse(cleanResponse);
    } catch (error: any) {
      console.error('Error suggesting task assignment:', error);
      return {
        suggestedAssignee: '',
        confidence: 0,
        reasoning: 'Unable to suggest assignment'
      };
    }
  }
}

export default new PerplexityService();
