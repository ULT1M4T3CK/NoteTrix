#!/bin/bash

echo "🚀 Setting up NoteTrix - AI-Powered Note Taking Application"
echo "=========================================================="

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 18+ first."
    exit 1
fi

# Check if PostgreSQL is installed
if ! command -v psql &> /dev/null; then
    echo "❌ PostgreSQL is not installed. Please install PostgreSQL first."
    exit 1
fi

echo "✅ Prerequisites check passed"

# Install dependencies
echo "📦 Installing dependencies..."
npm run install:all

# Create backend .env file
echo "🔧 Creating backend environment file..."
cat > backend/.env << EOF
# Server Configuration
PORT=5000
NODE_ENV=development

# Database Configuration
DATABASE_URL=postgresql://postgres:password@localhost:5432/notetrix

# JWT Configuration
JWT_SECRET=notetrix_super_secret_jwt_key_change_in_production
JWT_EXPIRES_IN=7d

# Perplexity AI Configuration
PERPLEXITY_API_KEY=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

# CORS Configuration
CORS_ORIGIN=http://localhost:3000

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
EOF

echo "✅ Environment file created"

# Setup database
echo "🗄️  Setting up database..."
cd backend
npm run db:setup
cd ..

echo ""
echo "🎉 Setup completed successfully!"
echo ""
echo "Next steps:"
echo "1. Make sure PostgreSQL is running"
echo "2. Create a database named 'notetrix'"
echo "3. Update the DATABASE_URL in backend/.env if needed"
echo "4. Run 'npm run dev' to start the application"
echo ""
echo "The application will be available at:"
echo "- Frontend: http://localhost:3000"
echo "- Backend: http://localhost:5000"
echo ""
echo "Happy note-taking with AI! 🧠✨"
