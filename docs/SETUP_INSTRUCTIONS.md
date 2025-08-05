# 🏥 Healthcare Contract Management System - Complete Setup Guide

## 📋 Table of Contents
1. [Prerequisites](#prerequisites)
2. [Environment Setup](#environment-setup)
3. [Database Configuration](#database-configuration)
4. [Backend Setup](#backend-setup)
5. [Frontend Setup](#frontend-setup)
6. [Docker Setup (Recommended)](#docker-setup-recommended)
7. [Azure OpenAI Configuration](#azure-openai-configuration)
8. [Testing the Application](#testing-the-application)
9. [Troubleshooting](#troubleshooting)
10. [Production Deployment](#production-deployment)

## 🔧 Prerequisites

### Required Software
Before starting, ensure you have the following installed:

#### 1. Python (CRITICAL VERSION REQUIREMENT)
```bash
# ⚠️ IMPORTANT: Use Python 3.11, NOT 3.13
# Python 3.13 has compatibility issues with several packages

# Check your Python version
python --version
python3 --version

# If you don't have Python 3.11, install it:
# macOS with Homebrew:
brew install python@3.11

# Ubuntu/Debian:
sudo apt update
sudo apt install python3.11 python3.11-venv python3.11-dev

# Windows: Download from https://www.python.org/downloads/release/python-3119/
# ⚠️ WINDOWS SPECIFIC: During installation, check "Add Python to PATH"
```

#### 2. Node.js and npm
```bash
# Install Node.js 18+ (LTS recommended)
# Check version:
node --version  # Should be 18.0.0 or higher
npm --version

# Install Node.js:
# macOS with Homebrew:
brew install node

# Ubuntu/Debian:
curl -fsSL https://deb.nodesource.com/setup_lts.x | sudo -E bash -
sudo apt-get install -y nodejs

# Windows: 
# 1. Download LTS version from https://nodejs.org/
# 2. Run installer as Administrator
# 3. Ensure "Add to PATH" is checked during installation
```

#### 3. Git
```bash
# Check if Git is installed
git --version

# Install Git if needed:
# macOS: git comes with Xcode Command Line Tools
xcode-select --install

# Ubuntu/Debian:
sudo apt install git

# Windows: 
# 1. Download from https://git-scm.com/
# 2. During installation, select "Git Bash Here" and "Git from command line"
# 3. Choose "Use Windows' default console window"
```

#### 4. Docker (Recommended for Windows)
```bash
# Install Docker and Docker Compose
# macOS: Download Docker Desktop from https://www.docker.com/products/docker-desktop
# Ubuntu/Debian:
sudo apt update
sudo apt install docker.io docker-compose
sudo usermod -aG docker $USER

# Windows: 
# 1. Enable WSL2 (Windows Subsystem for Linux)
# 2. Download Docker Desktop from https://www.docker.com/products/docker-desktop
# 3. Install and restart Windows
# 4. Docker Desktop will prompt to enable WSL2 integration
```

#### 5. Windows-Specific Requirements
```powershell
# Enable Windows Developer Mode (Optional but recommended)
# 1. Open Settings > Update & Security > For developers
# 2. Enable "Developer Mode"

# Install Windows Terminal (Recommended)
# Install from Microsoft Store or:
winget install Microsoft.WindowsTerminal

# Enable long path support (if needed)
# Run as Administrator in PowerShell:
New-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\FileSystem" -Name "LongPathsEnabled" -Value 1 -PropertyType DWORD -Force
```

## 🚀 Environment Setup

### 1. Clone the Repository
```bash
# Clone the repository
git clone <your-repository-url>
cd cfdemo

# Windows users: Use Git Bash or Windows Terminal
# If using Command Prompt or PowerShell, commands are the same

# Switch to the portable setup branch
git checkout portable-setup

# Verify you're on the correct branch
git branch --show-current
```

### 2. Create Environment Configuration
```bash
# Copy the environment template
# Windows (PowerShell):
copy .env.template .env

# Windows (Command Prompt):
copy .env.template .env

# Linux/macOS:
cp .env.template .env

# Edit the environment file with your specific configuration
# Windows: Use notepad, VS Code, or your preferred editor
notepad .env
# Or: code .env (if VS Code is installed)

# Linux/macOS: Use your preferred text editor
nano .env
```

### 3. Configure Environment Variables
Edit the `.env` file with the following required values:

```env
# =============================================================================
# Azure OpenAI Configuration (Required for AI features)
# =============================================================================
AZURE_OPENAI_API_KEY=your_actual_api_key_here
AZURE_OPENAI_ENDPOINT=https://your-resource.openai.azure.com/
AZURE_OPENAI_API_VERSION=2024-02-15-preview
AZURE_OPENAI_DEPLOYMENT_NAME=gpt-35-turbo
AZURE_OPENAI_EMBEDDING_DEPLOYMENT=text-embedding-ada-002

# =============================================================================
# Database Configuration
# =============================================================================
# For Docker setup (recommended):
MONGODB_URL=mongodb://admin:password123@localhost:27017/contracts?authSource=admin
POSTGRESQL_URL=postgresql://postgres:password123@localhost:5432/contracts

# For local database setup:
# MONGODB_URL=mongodb://localhost:27017/contracts
# POSTGRESQL_URL=postgresql://postgres:yourpassword@localhost:5432/contracts

# =============================================================================
# Application Configuration
# =============================================================================
ENVIRONMENT=development
DEBUG=true
CORS_ORIGINS=http://localhost:3000,http://localhost:3004,http://localhost:5173

# =============================================================================
# File Storage Configuration
# =============================================================================
UPLOAD_DIR=./uploads
MAX_FILE_SIZE=50MB
ALLOWED_EXTENSIONS=pdf,docx,doc

# =============================================================================
# AI Processing Configuration
# =============================================================================
USE_MOCK_AI=false
AZURE_OPENAI_BUDGET_LIMIT=100.00
COST_TRACKING_ENABLED=true
MAX_DOCUMENTS_PER_UPLOAD=10
```

## 🗄️ Database Configuration

### Option A: Docker Databases (Recommended)
The easiest way is to use Docker for databases:

```bash
# Start only the database services
docker-compose up -d mongodb postgresql

# Wait for services to start (about 30 seconds)
docker-compose logs -f mongodb postgresql

# Verify databases are running
docker-compose ps
```

### Option B: Local Database Installation

#### MongoDB Setup
```bash
# macOS with Homebrew:
brew tap mongodb/brew
brew install mongodb-community@6.0
brew services start mongodb/brew/mongodb-community

# Ubuntu/Debian:
wget -qO - https://www.mongodb.org/static/pgp/server-6.0.asc | sudo apt-key add -
echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu focal/mongodb-org/6.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-6.0.list
sudo apt-get update
sudo apt-get install -y mongodb-org
sudo systemctl start mongod
sudo systemctl enable mongod

# Verify MongoDB is running
mongosh --eval "db.adminCommand('ping')"
```

#### PostgreSQL with pgvector Setup
```bash
# macOS with Homebrew:
brew install postgresql@14
brew install pgvector
brew services start postgresql@14

# Ubuntu/Debian:
sudo apt update
sudo apt install postgresql-14 postgresql-14-pgvector postgresql-contrib
sudo systemctl start postgresql
sudo systemctl enable postgresql

# Create database and user
sudo -u postgres psql
CREATE DATABASE contracts;
CREATE USER contractuser WITH PASSWORD 'yourpassword';
GRANT ALL PRIVILEGES ON DATABASE contracts TO contractuser;
CREATE EXTENSION vector;
\q

# Update your .env file with the correct PostgreSQL URL
POSTGRESQL_URL=postgresql://contractuser:yourpassword@localhost:5432/contracts
```

## 🔧 Backend Setup

### 1. Navigate to Backend Directory
```bash
cd CFsrc/backend

# Verify you're in the correct directory
ls -la
# You should see files like: main.py, requirements.txt, routes/, services/, etc.
```

### 2. Create Virtual Environment
```bash
# ⚠️ CRITICAL: Use Python 3.11, NOT 3.13
# Windows (PowerShell or Command Prompt):
python -m venv venv
# Or if you have multiple Python versions:
py -3.11 -m venv venv

# Linux/macOS:
python3.11 -m venv venv

# Activate virtual environment
# Windows (PowerShell):
venv\Scripts\Activate.ps1

# Windows (Command Prompt):
venv\Scripts\activate.bat

# Linux/macOS:
source venv/bin/activate

# Verify virtual environment is active (should show venv in prompt)
# Windows:
where python
# Linux/macOS:
which python

python --version  # Should show Python 3.11.x
```

### 3. Install Dependencies
```bash
# Upgrade pip first
pip install --upgrade pip

# Install dependencies with specific versions for compatibility
pip install -r requirements.txt

# If you encounter issues, try installing core packages individually:
pip install fastapi==0.104.1
pip install uvicorn[standard]==0.24.0
pip install motor==3.3.2
pip install "psycopg[binary]==3.1.13"
pip install asyncpg==0.29.0
pip install openai==1.3.0
pip install python-dotenv==1.0.0
```

### 4. Test Backend Dependencies
```bash
# Test critical imports
# Windows (in activated venv):
python -c "import fastapi; import uvicorn; import motor; import psycopg; import openai; print('✅ All critical dependencies imported successfully!')"

# Linux/macOS:
python -c "
import fastapi
import uvicorn
import motor
import psycopg
import openai
print('✅ All critical dependencies imported successfully!')
"
```

### 5. Initialize Databases
```bash
# Create upload directories
# Windows (PowerShell):
New-Item -ItemType Directory -Force -Path "uploads\contracts"
New-Item -ItemType Directory -Force -Path "uploads\temp"
New-Item -ItemType Directory -Force -Path "logs"

# Windows (Command Prompt):
mkdir uploads\contracts
mkdir uploads\temp
mkdir logs

# Linux/macOS:
mkdir -p uploads/contracts
mkdir -p uploads/temp
mkdir -p logs

# Test database connections (same for all platforms)
python -c "
import asyncio
import sys
import os
sys.path.append('.')

async def test_connections():
    try:
        from database.mongodb import init_mongodb
        await init_mongodb()
        print('✅ MongoDB connection successful')
    except Exception as e:
        print(f'❌ MongoDB connection failed: {e}')
    
    try:
        from database.postgresql import init_postgresql
        await init_postgresql()
        print('✅ PostgreSQL connection successful')
    except Exception as e:
        print(f'❌ PostgreSQL connection failed: {e}')

asyncio.run(test_connections())
"
```

### 6. Start Backend Server
```bash
# Start the development server
python main.py

# Alternative method:
uvicorn main:app --host 0.0.0.0 --port 8001 --reload

# The server should start and show:
# ✅ Connected to MongoDB: contracts
# ✅ Connected to PostgreSQL with connection pool
# 🚀 Starting server on 0.0.0.0:8001
```

### 7. Verify Backend is Running
Open a new terminal and test:
```bash
# Test health endpoint
# Windows (PowerShell):
Invoke-WebRequest -Uri "http://localhost:8001/api/health"

# Windows (Command Prompt) - if curl is available:
curl http://localhost:8001/api/health

# Linux/macOS:
curl http://localhost:8001/api/health

# Should return: {"status": "🟢 healthy", "message": "Healthcare Contract Management System is running"}

# Test API documentation
# Open in browser: http://localhost:8001/docs
```

## 🎨 Frontend Setup

### 1. Navigate to Frontend Directory
```bash
# Open a new terminal window/tab
cd CFsrc/frontend

# Verify you're in the correct directory
ls -la
# You should see: package.json, src/, public/, etc.
```

### 2. Install Dependencies
```bash
# Install Node.js dependencies
npm install

# If you encounter issues, try:
npm install --legacy-peer-deps

# Or clear cache and reinstall:
npm cache clean --force
rm -rf node_modules package-lock.json
npm install
```

### 3. Configure Frontend Environment
```bash
# Create frontend environment file
cat > .env.local << EOF
NEXT_PUBLIC_API_URL=http://localhost:8001
NODE_ENV=development
EOF
```

### 4. Start Frontend Development Server
```bash
# Start the development server
npm run dev

# Alternative ports if 3000 is occupied:
npm run dev -- --port 3004

# The frontend should start and show:
# ✓ Ready in X ms
# ✓ Local:        http://localhost:3000
# ✓ Environments: .env.local
```

### 5. Verify Frontend is Running
```bash
# Open in browser: http://localhost:3000
# You should see the Healthcare Contract Management System interface
```

## 🐳 Docker Setup (Recommended)

### 1. Complete Docker Setup
```bash
# Return to project root
cd /path/to/cfdemo

# Build and start all services
docker-compose up --build

# Wait for all services to start (2-3 minutes)
# You should see logs from mongodb, postgresql, backend, and frontend
```

### 2. Verify Docker Services
```bash
# Check service status
docker-compose ps

# Should show all services as "Up"
# NAME                    STATUS
# contracts_mongodb       Up
# contracts_postgresql    Up  
# contracts_backend       Up
# contracts_frontend      Up

# View logs
docker-compose logs -f backend
docker-compose logs -f frontend
```

### 3. Access Docker-based Application
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:8000
- **API Documentation**: http://localhost:8000/docs

### 4. Docker Management Commands
```bash
# Stop all services
docker-compose down

# Stop and remove volumes (fresh start)
docker-compose down -v

# Restart specific service
docker-compose restart backend

# View service logs
docker-compose logs -f mongodb
docker-compose logs -f postgresql
docker-compose logs -f backend
docker-compose logs -f frontend

# Execute commands in containers
docker-compose exec backend bash
docker-compose exec postgresql psql -U postgres -d contracts
docker-compose exec mongodb mongosh
```

## 🔑 Azure OpenAI Configuration

### 1. Get Azure OpenAI Credentials
1. Go to [Azure Portal](https://portal.azure.com/)
2. Navigate to your Azure OpenAI resource
3. Go to "Keys and Endpoint"
4. Copy:
   - API Key
   - Endpoint URL
   - Deployment names

### 2. Configure Deployments
Ensure you have these deployments in your Azure OpenAI resource:
- **gpt-35-turbo** (for text generation and metadata extraction)
- **text-embedding-ada-002** (for vector embeddings)

### 3. Test Azure OpenAI Connection
```bash
# Test Azure OpenAI configuration
python -c "
import os
from dotenv import load_dotenv
load_dotenv()

api_key = os.getenv('AZURE_OPENAI_API_KEY')
endpoint = os.getenv('AZURE_OPENAI_ENDPOINT')

if api_key and endpoint:
    print('✅ Azure OpenAI credentials found')
    print(f'Endpoint: {endpoint}')
else:
    print('❌ Azure OpenAI credentials missing')
    print('Please check your .env file')
"
```

### 4. Cost Management Setup
```bash
# Monitor usage
curl http://localhost:8001/api/ai/usage

# Set budget alerts in your .env:
AZURE_OPENAI_BUDGET_LIMIT=100.00
DAILY_BUDGET_LIMIT=10.00
COST_TRACKING_ENABLED=true
```

## 🧪 Testing the Application

### 1. Backend API Tests
```bash
# Test health endpoints
curl http://localhost:8001/api/health
curl http://localhost:8001/api/health/mongodb
curl http://localhost:8001/api/health/postgresql
curl http://localhost:8001/api/health/ai

# Test file upload (replace with actual PDF file)
curl -X POST "http://localhost:8001/api/enhanced/upload-with-ai" \
  -F "files=@/path/to/test.pdf"
```

### 2. Frontend Integration Tests
1. Open http://localhost:3000
2. Navigate to "Upload Contracts"
3. Upload a test PDF file
4. Verify AI processing works
5. Check extracted metadata
6. Test search functionality

### 3. Database Verification
```bash
# Check MongoDB collections
docker-compose exec mongodb mongosh
use contracts
show collections
db.contracts.find().limit(5)

# Check PostgreSQL embeddings
docker-compose exec postgresql psql -U postgres -d contracts
\dt embeddings.*
SELECT COUNT(*) FROM embeddings.document_embeddings;
```

## 🐛 Troubleshooting

### Common Issues and Solutions

#### 1. Python 3.13 Compatibility Issues
**Problem**: Package compilation errors (asyncpg, tiktoken, pydantic-core)
```bash
# Solution: Use Python 3.11
pyenv install 3.11.9
pyenv local 3.11.9
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

#### 2. PostgreSQL Connection Issues
**Problem**: `psycopg` import errors
```bash
# Solution: Install binary version
pip uninstall psycopg
pip install "psycopg[binary]>=3.1.13"
```

#### 3. Virtual Environment Issues
**Problem**: Virtual environment not activating
```bash
# Solution: Use absolute paths
cd /full/path/to/CFsrc/backend
source venv/bin/activate
# Verify: which python should show the venv path
```

#### 4. Port Conflicts
**Problem**: Ports 3000, 8000, 8001 already in use
```bash
# Find processes using ports
sudo lsof -ti:3000 | xargs kill -9
sudo lsof -ti:8000 | xargs kill -9
sudo lsof -ti:8001 | xargs kill -9

# Or use different ports in docker-compose.yml
```

#### 5. Docker Issues
**Problem**: Docker services not starting
```bash
# Clean Docker environment
docker-compose down -v
docker system prune -f
docker volume prune -f

# Rebuild images
docker-compose build --no-cache
docker-compose up
```

#### 6. Azure OpenAI Rate Limits
**Problem**: Too many requests error
```bash
# Enable mock mode temporarily
echo "USE_MOCK_AI=true" >> .env

# Or implement delays
echo "AZURE_OPENAI_RATE_LIMIT=10" >> .env
```

#### 7. File Upload Issues
**Problem**: Files not uploading or processing
```bash
# Check upload directory permissions
mkdir -p uploads/contracts uploads/temp
chmod 755 uploads uploads/contracts uploads/temp

# Check file size limits
echo "MAX_FILE_SIZE=50MB" >> .env
```

#### 8. MongoDB Connection Issues
**Problem**: MongoDB authentication failed
```bash
# For Docker MongoDB
MONGODB_URL=mongodb://admin:password123@localhost:27017/contracts?authSource=admin

# For local MongoDB (no auth)
MONGODB_URL=mongodb://localhost:27017/contracts
```

### Debug Commands
```bash
# Check all environment variables
env | grep -E "(AZURE|MONGO|POSTGRES|DEBUG)"

# Test database connections
python -c "
import asyncio
from database.mongodb import init_mongodb
from database.postgresql import init_postgresql

async def test():
    try:
        await init_mongodb()
        print('✅ MongoDB OK')
    except Exception as e:
        print(f'❌ MongoDB: {e}')
    
    try:
        await init_postgresql()
        print('✅ PostgreSQL OK')
    except Exception as e:
        print(f'❌ PostgreSQL: {e}')

asyncio.run(test())
"

# Check Python packages
pip list | grep -E "(fastapi|uvicorn|motor|psycopg|openai)"

# View application logs
tail -f CFsrc/backend/logs/app.log
docker-compose logs -f backend
```

## 🚀 Production Deployment

### 1. Environment Configuration
```bash
# Create production environment
cp .env .env.production

# Update production settings
ENVIRONMENT=production
DEBUG=false
CORS_ORIGINS=https://your-domain.com
WORKERS=4
```

### 2. Production Docker Setup
```bash
# Use production docker-compose
docker-compose -f docker-compose.prod.yml up -d

# Or build production images
docker build -t contracts-backend ./backend
docker build -t contracts-frontend ./frontend
```

### 3. Security Considerations
- Change default passwords
- Use environment-specific secrets
- Enable HTTPS/SSL
- Configure firewall rules
- Set up monitoring and logging

### 4. Backup Procedures
```bash
# MongoDB backup
docker-compose exec mongodb mongodump --out /backup

# PostgreSQL backup
docker-compose exec postgresql pg_dump -U postgres contracts > backup.sql
```

## 📞 Support and Resources

### Getting Help
1. Check this README for common issues
2. Review API documentation at http://localhost:8001/docs
3. Check application logs: `docker-compose logs -f`
4. Create GitHub issue with error details and environment info

### Useful Resources
- [FastAPI Documentation](https://fastapi.tiangolo.com/)
- [Azure OpenAI Documentation](https://docs.microsoft.com/en-us/azure/cognitive-services/openai/)
- [MongoDB Documentation](https://docs.mongodb.com/)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)
- [pgvector Documentation](https://github.com/pgvector/pgvector)

### System Requirements
- **RAM**: 8GB minimum, 16GB recommended
- **Storage**: 10GB free space minimum
- **CPU**: 2 cores minimum, 4 cores recommended
- **Network**: Internet connection for Azure OpenAI API calls

---

**This setup guide provides complete instructions for deploying the Healthcare Contract Management System on any laptop or server. Follow the steps in order, and refer to the troubleshooting section if you encounter issues.**
