import { useState, useEffect } from 'react'
import { Plus, Edit, Trash2, Mail, Phone, FileText, Users } from 'lucide-react'
import { api } from '../services/api'
import toast from 'react-hot-toast'
import { format } from 'date-fns'

interface Contact {
  id: string
  name: string
  email?: string
  phone?: string
  created_at: string
  updated_at: string
  source_note_title?: string
}

function Contacts() {
  const [contacts, setContacts] = useState<Contact[]>([])
  const [loading, setLoading] = useState(true)
  const [showAddForm, setShowAddForm] = useState(false)
  const [editingContact, setEditingContact] = useState<Contact | null>(null)
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: ''
  })

  useEffect(() => {
    fetchContacts()
  }, [])

  const fetchContacts = async () => {
    try {
      const response = await api.get('/contacts')
      setContacts(response.data.data)
    } catch (error) {
      toast.error('Failed to load contacts')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.name.trim()) {
      toast.error('Name is required')
      return
    }

    try {
      if (editingContact) {
        const response = await api.put(`/contacts/${editingContact.id}`, formData)
        setContacts(contacts.map(c => c.id === editingContact.id ? response.data.data : c))
        toast.success('Contact updated successfully')
      } else {
        const response = await api.post('/contacts', formData)
        setContacts([response.data.data, ...contacts])
        toast.success('Contact created successfully')
      }
      
      resetForm()
    } catch (error) {
      toast.error(editingContact ? 'Failed to update contact' : 'Failed to create contact')
    }
  }

  const deleteContact = async (contactId: string) => {
    if (!confirm('Are you sure you want to delete this contact?')) return

    try {
      await api.delete(`/contacts/${contactId}`)
      setContacts(contacts.filter(c => c.id !== contactId))
      toast.success('Contact deleted successfully')
    } catch (error) {
      toast.error('Failed to delete contact')
    }
  }

  const editContact = (contact: Contact) => {
    setEditingContact(contact)
    setFormData({
      name: contact.name,
      email: contact.email || '',
      phone: contact.phone || ''
    })
    setShowAddForm(true)
  }

  const resetForm = () => {
    setFormData({ name: '', email: '', phone: '' })
    setEditingContact(null)
    setShowAddForm(false)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Contacts</h1>
          <p className="text-gray-600 mt-1">
            AI-extracted contacts from your notes
          </p>
        </div>
        <button
          onClick={() => setShowAddForm(true)}
          className="btn btn-primary flex items-center"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Contact
        </button>
      </div>

      {/* Add/Edit Form */}
      {showAddForm && (
        <div className="card">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            {editingContact ? 'Edit Contact' : 'Add New Contact'}
          </h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-gray-700">
                Name *
              </label>
              <input
                type="text"
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="input mt-1"
                placeholder="Enter contact name"
                required
              />
            </div>
            
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                Email
              </label>
              <input
                type="email"
                id="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="input mt-1"
                placeholder="Enter email address"
              />
            </div>
            
            <div>
              <label htmlFor="phone" className="block text-sm font-medium text-gray-700">
                Phone
              </label>
              <input
                type="tel"
                id="phone"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="input mt-1"
                placeholder="Enter phone number"
              />
            </div>
            
            <div className="flex items-center space-x-3">
              <button type="submit" className="btn btn-primary">
                {editingContact ? 'Update Contact' : 'Add Contact'}
              </button>
              <button
                type="button"
                onClick={resetForm}
                className="btn btn-secondary"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Contacts Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {contacts.map((contact) => (
          <div key={contact.id} className="card">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  {contact.name}
                </h3>
                
                <div className="space-y-2">
                  {contact.email && (
                    <div className="flex items-center text-sm text-gray-600">
                      <Mail className="w-4 h-4 mr-2" />
                      <a 
                        href={`mailto:${contact.email}`}
                        className="hover:text-primary-600 transition-colors"
                      >
                        {contact.email}
                      </a>
                    </div>
                  )}
                  
                  {contact.phone && (
                    <div className="flex items-center text-sm text-gray-600">
                      <Phone className="w-4 h-4 mr-2" />
                      <a 
                        href={`tel:${contact.phone}`}
                        className="hover:text-primary-600 transition-colors"
                      >
                        {contact.phone}
                      </a>
                    </div>
                  )}
                  
                  {contact.source_note_title && (
                    <div className="flex items-center text-sm text-gray-500">
                      <FileText className="w-4 h-4 mr-2" />
                      <span className="truncate">From: {contact.source_note_title}</span>
                    </div>
                  )}
                </div>
                
                <p className="text-xs text-gray-500 mt-3">
                  Added: {format(new Date(contact.created_at), 'MMM d, yyyy')}
                </p>
              </div>
              
              <div className="flex items-center space-x-1 ml-4">
                <button
                  onClick={() => editContact(contact)}
                  className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
                  title="Edit contact"
                >
                  <Edit className="w-4 h-4" />
                </button>
                <button
                  onClick={() => deleteContact(contact.id)}
                  className="p-2 text-gray-400 hover:text-red-600 transition-colors"
                  title="Delete contact"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {contacts.length === 0 && !loading && (
        <div className="text-center py-12">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Users className="w-8 h-8 text-gray-400" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No contacts yet</h3>
          <p className="text-gray-600 mb-4">
            Contacts will be automatically extracted from your notes using AI, or you can add them manually.
          </p>
          <button
            onClick={() => setShowAddForm(true)}
            className="btn btn-primary"
          >
            Add Your First Contact
          </button>
        </div>
      )}
    </div>
  )
}

export default Contacts
