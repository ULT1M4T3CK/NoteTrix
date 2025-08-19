import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { FileText, Users, CheckSquare, Plus } from 'lucide-react'
import { api } from '../services/api'
import toast from 'react-hot-toast'

interface Stats {
  notes: number
  contacts: number
  tasks: number
  completedTasks: number
}

function Dashboard() {
  const [stats, setStats] = useState<Stats>({
    notes: 0,
    contacts: 0,
    tasks: 0,
    completedTasks: 0
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchStats()
  }, [])

  const fetchStats = async () => {
    try {
      const [notesRes, contactsRes, tasksRes] = await Promise.all([
        api.get('/notes'),
        api.get('/contacts'),
        api.get('/tasks')
      ])

      const tasks = tasksRes.data.data
      const completedTasks = tasks.filter((task: any) => task.completed).length

      setStats({
        notes: notesRes.data.data.length,
        contacts: contactsRes.data.data.length,
        tasks: tasks.length,
        completedTasks
      })
    } catch (error) {
      toast.error('Failed to load dashboard stats')
    } finally {
      setLoading(false)
    }
  }

  const statCards = [
    {
      title: 'Total Notes',
      value: stats.notes,
      icon: FileText,
      color: 'bg-blue-500',
      link: '/notes'
    },
    {
      title: 'Contacts',
      value: stats.contacts,
      icon: Users,
      color: 'bg-green-500',
      link: '/contacts'
    },
    {
      title: 'Total Tasks',
      value: stats.tasks,
      icon: CheckSquare,
      color: 'bg-purple-500',
      link: '/tasks'
    },
    {
      title: 'Completed Tasks',
      value: stats.completedTasks,
      icon: CheckSquare,
      color: 'bg-emerald-500',
      link: '/tasks'
    }
  ]

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-600 mt-2">Welcome to your AI-powered note-taking workspace</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat, index) => (
          <Link
            key={index}
            to={stat.link}
            className="card hover:shadow-md transition-shadow cursor-pointer"
          >
            <div className="flex items-center">
              <div className={`p-3 rounded-lg ${stat.color} text-white`}>
                <stat.icon className="w-6 h-6" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">{stat.title}</p>
                <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="card">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Link
            to="/notes"
            className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <Plus className="w-5 h-5 text-primary-600 mr-3" />
            <span className="font-medium text-gray-900">Create New Note</span>
          </Link>
          
          <Link
            to="/contacts"
            className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <Users className="w-5 h-5 text-green-600 mr-3" />
            <span className="font-medium text-gray-900">View Contacts</span>
          </Link>
          
          <Link
            to="/tasks"
            className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <CheckSquare className="w-5 h-5 text-purple-600 mr-3" />
            <span className="font-medium text-gray-900">Manage Tasks</span>
          </Link>
        </div>
      </div>

      {/* AI Features */}
      <div className="card">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">AI Features</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-4 bg-blue-50 rounded-lg">
            <h3 className="font-semibold text-blue-900 mb-2">Smart Contact Extraction</h3>
            <p className="text-blue-700 text-sm">
              Automatically extract names, emails, and phone numbers from your notes using Perplexity AI.
            </p>
          </div>
          
          <div className="p-4 bg-green-50 rounded-lg">
            <h3 className="font-semibold text-green-900 mb-2">Task Generation</h3>
            <p className="text-green-700 text-sm">
              AI-powered task extraction from action items in your notes for better organization.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Dashboard
