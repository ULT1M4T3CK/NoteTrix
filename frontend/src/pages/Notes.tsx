import { useState, useEffect, useRef } from 'react'
import { Plus, Edit, Trash2, Save, X } from 'lucide-react'
import { api } from '../services/api'
import toast from 'react-hot-toast'
import { format } from 'date-fns'

interface Note {
  id: string
  title: string
  content: string
  created_at: string
  updated_at: string
}

function Notes() {
  const [notes, setNotes] = useState<Note[]>([])
  const [selectedNote, setSelectedNote] = useState<Note | null>(null)
  const [isEditing, setIsEditing] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const autoSaveTimeoutRef = useRef<NodeJS.Timeout>()

  useEffect(() => {
    fetchNotes()
  }, [])

  const fetchNotes = async () => {
    try {
      const response = await api.get('/notes')
      setNotes(response.data.data)
    } catch (error) {
      toast.error('Failed to load notes')
    } finally {
      setLoading(false)
    }
  }

  const createNote = async () => {
    try {
      const response = await api.post('/notes', {
        title: 'Untitled Note',
        content: ''
      })
      const newNote = response.data.data
      setNotes([newNote, ...notes])
      setSelectedNote(newNote)
      setIsEditing(true)
      toast.success('Note created successfully')
    } catch (error) {
      toast.error('Failed to create note')
    }
  }

  const updateNote = async (note: Note) => {
    try {
      setSaving(true)
      const response = await api.put(`/notes/${note.id}`, {
        title: note.title,
        content: note.content
      })
      const updatedNote = response.data.data
      setNotes(notes.map(n => n.id === updatedNote.id ? updatedNote : n))
      setSelectedNote(updatedNote)
      toast.success('Note saved successfully')
    } catch (error) {
      toast.error('Failed to save note')
    } finally {
      setSaving(false)
    }
  }

  const deleteNote = async (noteId: string) => {
    if (!confirm('Are you sure you want to delete this note?')) return

    try {
      await api.delete(`/notes/${noteId}`)
      setNotes(notes.filter(n => n.id !== noteId))
      if (selectedNote?.id === noteId) {
        setSelectedNote(null)
        setIsEditing(false)
      }
      toast.success('Note deleted successfully')
    } catch (error) {
      toast.error('Failed to delete note')
    }
  }

  const handleNoteChange = (field: 'title' | 'content', value: string) => {
    if (!selectedNote) return

    const updatedNote = { ...selectedNote, [field]: value }
    setSelectedNote(updatedNote)
    setNotes(notes.map(n => n.id === updatedNote.id ? updatedNote : n))

    // Auto-save after 30 seconds of inactivity
    if (autoSaveTimeoutRef.current) {
      clearTimeout(autoSaveTimeoutRef.current)
    }
    autoSaveTimeoutRef.current = setTimeout(() => {
      updateNote(updatedNote)
    }, 30000)
  }

  const handleSave = () => {
    if (autoSaveTimeoutRef.current) {
      clearTimeout(autoSaveTimeoutRef.current)
    }
    if (selectedNote) {
      updateNote(selectedNote)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  return (
    <div className="flex h-full space-x-6">
      {/* Notes List */}
      <div className="w-80 flex-shrink-0">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Notes</h1>
          <button
            onClick={createNote}
            className="btn btn-primary flex items-center"
          >
            <Plus className="w-4 h-4 mr-2" />
            New Note
          </button>
        </div>

        <div className="space-y-2 max-h-[calc(100vh-200px)] overflow-y-auto">
          {notes.map((note) => (
            <div
              key={note.id}
              className={`p-4 rounded-lg border cursor-pointer transition-colors ${
                selectedNote?.id === note.id
                  ? 'border-primary-500 bg-primary-50 dark:bg-primary-900'
                  : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
              }`}
              onClick={() => {
                setSelectedNote(note)
                setIsEditing(false)
              }}
            >
              <h3 className="font-medium text-gray-900 dark:text-white truncate">
                {note.title || 'Untitled Note'}
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1 line-clamp-2">
                {note.content || 'No content'}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-500 mt-2">
                {format(new Date(note.updated_at), 'MMM d, yyyy')}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Note Editor */}
      <div className="flex-1">
        {selectedNote ? (
          <div className="h-full flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-2">
                {isEditing ? (
                  <input
                    type="text"
                    value={selectedNote.title}
                    onChange={(e) => handleNoteChange('title', e.target.value)}
                    className="text-xl font-bold text-gray-900 dark:text-white bg-transparent border-b border-gray-300 dark:border-gray-600 focus:outline-none focus:border-primary-500"
                    placeholder="Note title"
                  />
                ) : (
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                    {selectedNote.title || 'Untitled Note'}
                  </h2>
                )}
              </div>
              
              <div className="flex items-center space-x-2">
                {saving && (
                  <span className="text-sm text-gray-500 dark:text-gray-400">Saving...</span>
                )}
                
                {isEditing ? (
                  <>
                    <button
                      onClick={handleSave}
                      className="btn btn-primary flex items-center"
                      disabled={saving}
                    >
                      <Save className="w-4 h-4 mr-2" />
                      Save
                    </button>
                    <button
                      onClick={() => setIsEditing(false)}
                      className="btn btn-secondary flex items-center"
                    >
                      <X className="w-4 h-4 mr-2" />
                      Cancel
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={() => setIsEditing(true)}
                      className="btn btn-secondary flex items-center"
                    >
                      <Edit className="w-4 h-4 mr-2" />
                      Edit
                    </button>
                    <button
                      onClick={() => deleteNote(selectedNote.id)}
                      className="btn btn-danger flex items-center"
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      Delete
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="flex-1">
              {isEditing ? (
                <textarea
                  value={selectedNote.content}
                  onChange={(e) => handleNoteChange('content', e.target.value)}
                  className="w-full h-full p-4 border border-gray-300 dark:border-gray-600 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                  placeholder="Start writing your note... The AI will automatically extract contacts and tasks."
                />
              ) : (
                <div className="w-full h-full p-4 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 overflow-y-auto">
                  <div className="whitespace-pre-wrap text-gray-900 dark:text-white">
                    {selectedNote.content || 'No content'}
                  </div>
                </div>
              )}
            </div>

            <div className="mt-4 text-sm text-gray-500 dark:text-gray-400">
              <p>Last updated: {format(new Date(selectedNote.updated_at), 'MMM d, yyyy HH:mm')}</p>
              <p className="mt-1">Auto-save enabled (30 seconds)</p>
            </div>
          </div>
        ) : (
          <div className="h-full flex items-center justify-center">
            <div className="text-center">
              <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                <Plus className="w-8 h-8 text-gray-400" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">No note selected</h3>
              <p className="text-gray-600 dark:text-gray-400">Select a note from the list or create a new one</p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default Notes
