#!/bin/bash

# Healthcare Contract Management - Quick Restart Script
# This script kills all servers and restarts the frontend on localhost:3000

echo "🔥 Healthcare Contract Management - Quick Restart"
echo "=================================================="

# Kill all processes on ports 3000 and 5173
echo "🚫 Killing all servers on ports 3000 and 5173..."
lsof -ti:3000 | xargs kill -9 2>/dev/null || echo "   No processes found on port 3000"
lsof -ti:5173 | xargs kill -9 2>/dev/null || echo "   No processes found on port 5173"

# Wait a moment for ports to be freed
sleep 2

# Navigate to frontend directory
cd "$(dirname "$0")"
echo "📁 Current directory: $(pwd)"

# Check if we're in the right directory
if [ ! -f "package.json" ]; then
    echo "❌ Error: package.json not found! Are you in the frontend directory?"
    exit 1
fi

# Install dependencies if node_modules doesn't exist
if [ ! -d "node_modules" ]; then
    echo "📦 Installing dependencies..."
    npm install
fi

# Check if vite is available
if ! command -v npx &> /dev/null; then
    echo "❌ Error: npx not found! Please install Node.js"
    exit 1
fi

echo "🚀 Starting Vite development server on port 3000..."
echo "🌐 Your app will be available at: http://localhost:3000"
echo "📋 Login page: http://localhost:3000/login"
echo ""
echo "🔄 Press Ctrl+C to stop the server"
echo "=================================================="

# Start the server with explicit port configuration
npx vite --port 3000 --host
