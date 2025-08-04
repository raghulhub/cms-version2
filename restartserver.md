# Contract Management System - Server Restart Guide

## 🚀 Complete Server Restart Procedure

This guide provides step-by-step instructions to restart all services for the Contract Management System.

## 📋 Prerequisites

- **Operating System**: macOS (current setup)
- **Node.js**: Installed for frontend development
- **Python**: 3.11+ with virtual environment
- **Docker**: For database containers
- **Ports Required**:
  - `3000` - Frontend (React/Vite)
  - `8001` - Backend (FastAPI)
  - `5432` - PostgreSQL
  - `27017` - MongoDB
  - `8080` - pgAdmin
  - `8081` - Mongo Express

## 🛑 Step 1: Stop All Existing Services

```bash
# Stop all Node.js/npm development servers
pkill -f "npm.*dev"

# Stop all Python FastAPI servers
pkill -f "python.*main.py"

# Stop Vite development servers
pkill -f "vite"

# Wait for processes to fully terminate
sleep 2
```

## 🐳 Step 2: Start Database Containers

```bash
# Navigate to docker containers directory
cd /Users/raghavendhargarlapati/Documents/cfdemo/CFsrc/dockercontainers

# Start all database services in detached mode
docker-compose up -d
```

**Expected Output:**
```
✔ Container mongodb         Running
✔ Container pgadmin_server  Running  
✔ Container pg_server       Running
✔ Container mongoexpress    Running
```

## 🔧 Step 3: Start Backend Server (FastAPI)

```bash
# Navigate to backend directory
cd /Users/raghavendhargarlapati/Documents/cfdemo/CFsrc/backend

# Activate Python virtual environment
source .venv/bin/activate

# Start FastAPI server
python main.py
```

**Expected Output:**
```
INFO: Started server process [XXXX]
✅ MongoDB connected and ready for application data
✅ PostgreSQL with pgvector ready for vector embeddings
✅ AzureOpenAI embedding service initialized successfully
✅ AzureOpenAI service initialized and ready for AI operations
✅ Budget monitor initialized for Azure OpenAI cost tracking
✅ File storage service initialized for contract file management
INFO: Uvicorn running on http://0.0.0.0:8001
```

## 🎨 Step 4: Start Frontend Server (React/Vite)

```bash
# Open new terminal window/tab
# Navigate to frontend directory
cd /Users/raghavendhargarlapati/Documents/cfdemo/CFsrc/frontend

# Start development server
npm run dev
```

**Expected Output:**
```
VITE v5.4.19  ready in XXX ms

➜  Local:   http://localhost:3000/
➜  Network: http://192.168.0.240:3000/
```

## ✅ Step 5: Verify All Services

### 1. **Frontend Application**
- URL: http://localhost:3000
- Expected: Dashboard with navigation icons
- Test: Click "Contract Management" → should navigate to `/contracts`

### 2. **Backend API**
- URL: http://localhost:8001/docs
- Expected: FastAPI Swagger documentation
- Test: Try health check endpoints

### 3. **Database Services**
- **MongoDB**: http://localhost:8081 (Mongo Express)
- **PostgreSQL**: http://localhost:8080 (pgAdmin)
- **Direct connections**: Available on standard ports

## 🚨 Troubleshooting

### Common Issues & Solutions

#### 1. **Port Already in Use**
```bash
# Check what's using the port
lsof -i :3000
lsof -i :8001

# Kill specific processes if needed
kill -9 <PID>
```

#### 2. **Docker Containers Not Starting**
```bash
# Check container status
docker-compose ps

# Restart specific container
docker-compose restart mongodb
docker-compose restart postgres

# View container logs
docker-compose logs mongodb
docker-compose logs postgres
```

#### 3. **Python Virtual Environment Issues**
```bash
# Recreate virtual environment if needed
cd /Users/raghavendhargarlapati/Documents/cfdemo/CFsrc/backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

#### 4. **Node.js/npm Issues**
```bash
# Clear npm cache and reinstall
cd /Users/raghavendhargarlapati/Documents/cfdemo/CFsrc/frontend
npm cache clean --force
rm -rf node_modules package-lock.json
npm install
```

#### 5. **Database Connection Issues**
- **MongoDB**: Check if container is running on port 27017
- **PostgreSQL**: Verify pgvector extension is loaded
- **Credentials**: Ensure environment variables are set correctly

## 🔄 Quick Restart Script

Create this script for one-command restart:

```bash
#!/bin/bash
# File: restart-all.sh

echo "🛑 Stopping all services..."
pkill -f "npm.*dev" 2>/dev/null
pkill -f "python.*main.py" 2>/dev/null
pkill -f "vite" 2>/dev/null
sleep 2

echo "🐳 Starting Docker containers..."
cd /Users/raghavendhargarlapati/Documents/cfdemo/CFsrc/dockercontainers
docker-compose up -d

echo "🔧 Starting backend server..."
cd /Users/raghavendhargarlapati/Documents/cfdemo/CFsrc/backend
source .venv/bin/activate
python main.py &

sleep 5

echo "🎨 Starting frontend server..."
cd /Users/raghavendhargarlapati/Documents/cfdemo/CFsrc/frontend
npm run dev &

echo "✅ All services started!"
echo "Frontend: http://localhost:3000"
echo "Backend: http://localhost:8001"
echo "API Docs: http://localhost:8001/docs"
```

Make it executable:
```bash
chmod +x restart-all.sh
./restart-all.sh
```

## 📊 Service Health Check URLs

| Service | URL | Description |
|---------|-----|-------------|
| **Frontend** | http://localhost:3000 | Main application |
| **Backend API** | http://localhost:8001/docs | API documentation |
| **Backend Health** | http://localhost:8001/health | Health check |
| **MongoDB Admin** | http://localhost:8081 | Mongo Express |
| **PostgreSQL Admin** | http://localhost:8080 | pgAdmin |

## 🔧 Environment Variables Required

Ensure these are set in `/Users/raghavendhargarlapati/Documents/cfdemo/CFsrc/backend/.env`:

```bash
# Database
MONGO_URL=mongodb://localhost:27017
POSTGRES_URL=postgresql://admin:999999@localhost:5432/contractflow

# Azure OpenAI
AZURE_OPENAI_ENDPOINT=https://ciq.openai.azure.com/
AZURE_OPENAI_API_KEY=<your-key>
TENANT_ID=<tenant-id>
CLIENT_ID=<client-id>
CLIENT_SECRET=<client-secret>

# Other settings
EMBD_DIM=1536
API_VERSION=2024-02-01
```

## 📝 Notes

- **Development Mode**: All servers run in development mode with auto-reload
- **Background Processes**: Backend and frontend can run simultaneously
- **Database Persistence**: Docker containers maintain data between restarts
- **Hot Reload**: Both frontend and backend support hot reload for development

## 🆘 Emergency Reset

If everything fails, complete reset:

```bash
# Stop all
pkill -f "npm.*dev"
pkill -f "python.*main.py" 
pkill -f "vite"

# Reset Docker
cd /Users/raghavendhargarlapati/Documents/cfdemo/CFsrc/dockercontainers
docker-compose down
docker-compose up -d

# Reset Python environment
cd /Users/raghavendhargarlapati/Documents/cfdemo/CFsrc/backend
rm -rf .venv
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

# Reset Node modules
cd /Users/raghavendhargarlapati/Documents/cfdemo/CFsrc/frontend
rm -rf node_modules package-lock.json
npm install

# Restart everything
# Follow steps 2-4 above
```

---

## 🔄 Last Updated
- **Date**: 4 August 2025
- **System**: macOS with Docker Desktop
- **Tested**: All services running successfully
- **Frontend**: http://localhost:3000 ✅
- **Backend**: http://localhost:8001 ✅
- **MongoDB**: Fixed duplicate key error on document_id field ✅
