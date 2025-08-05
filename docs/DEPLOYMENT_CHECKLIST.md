# 🚀 Deployment Checklist for Another Laptop

## Pre-Installation Requirements

### ✅ System Requirements
- [ ] Windows 10+ (recommended), macOS, or Ubuntu 20.04+
- [ ] 8GB+ RAM (16GB recommended)
- [ ] 20GB+ free disk space
- [ ] Internet connection for downloading dependencies
- [ ] **Windows-specific**: Administrator privileges for installation

### ✅ Required Software
- [ ] Python 3.11 (NOT 3.12 or 3.13 - compatibility issues)
  - [ ] **Windows**: Check "Add Python to PATH" during installation
- [ ] Node.js 18+ with npm
  - [ ] **Windows**: Install as Administrator, ensure PATH is updated
- [ ] Git
  - [ ] **Windows**: Include Git Bash and command line tools
- [ ] Docker & Docker Compose (optional but recommended)
  - [ ] **Windows**: Enable WSL2 integration with Docker Desktop

### ✅ Azure OpenAI Setup
- [ ] Azure OpenAI resource created
- [ ] GPT-3.5-turbo model deployed
- [ ] text-embedding-ada-002 model deployed
- [ ] API key and endpoint URL ready

### ✅ Windows-Specific Preparation
- [ ] Enable Windows Developer Mode (optional but recommended)
- [ ] Install Windows Terminal from Microsoft Store
- [ ] Enable long path support if needed
- [ ] Ensure PowerShell execution policy allows scripts

## Quick Installation (5-10 minutes)

### Option 1: Windows Automated Setup (Recommended for Windows)
```batch
REM 1. Clone the repository and switch to portable-setup branch
git clone <your-repo-url>
cd cfdemo
git checkout portable-setup

REM 2. Run the automated Windows setup script (as Administrator)
windows-setup.bat

REM 3. Update .env file with your Azure OpenAI credentials
notepad .env

REM 4. Start the application
cd CFsrc\backend && venv\Scripts\activate.bat && python main.py
REM In a new window:
cd CFsrc\frontend && npm run dev
```

### Option 2: Cross-Platform Setup (Mac/Linux/Windows)
```bash
# 1. Clone the repository and switch to portable-setup branch
git clone <your-repo-url>
cd cfdemo
git checkout portable-setup

# 2. Run the automated setup script
# Windows (PowerShell as Administrator):
.\windows-setup.ps1
# Mac/Linux:
./quick-setup.sh

# 3. Update .env file with your Azure OpenAI credentials
# Windows:
notepad .env
# Mac/Linux:
nano .env

# 4. Start the application
cd CFsrc/backend && source venv/bin/activate && python main.py &
cd ../frontend && npm run dev
```

### Option 3: Docker Setup (Easiest - All Platforms)
```bash
# 1. Clone and setup
git clone <your-repo-url>
cd cfdemo
git checkout portable-setup

# 2. Copy environment template
# Windows:
copy .env.template .env
# Mac/Linux:
cp .env.template .env

# 3. Update .env with your Azure OpenAI credentials
# Windows:
notepad .env
# Mac/Linux:
nano .env

# 4. Start everything with Docker
docker-compose up --build
```

### Option 4: Load Sample Data (For Testing)
```bash
# After setting up the system, load sample contracts and data:
python load_sample_data.py

# To clear sample data later:
python load_sample_data.py clear
```

## Manual Installation (15-20 minutes)

Follow the detailed [SETUP_INSTRUCTIONS.md](SETUP_INSTRUCTIONS.md) guide for step-by-step manual installation.

## Verification Steps

### ✅ Backend Health Check
- [ ] Navigate to http://localhost:8001/api/health
- [ ] Should return: `{"status": "healthy", "timestamp": "..."}`

### ✅ Frontend Access
- [ ] Navigate to http://localhost:3000
- [ ] Should see the Healthcare Contract Management dashboard

### ✅ Database Connectivity
- [ ] Backend logs show successful MongoDB connection
- [ ] Backend logs show successful PostgreSQL connection

### ✅ AI Integration Test
- [ ] Upload a test contract
- [ ] Verify AI extraction works
- [ ] Check semantic search functionality

### ✅ Sample Data Verification
- [ ] Load sample data: `python load_sample_data.py`
- [ ] Verify 8 sample contracts are visible in the dashboard
- [ ] Test search functionality with sample data
- [ ] Verify payor and document type data is loaded

### ✅ Windows-Specific Checks
- [ ] Virtual environment activates properly with `venv\Scripts\activate.bat`
- [ ] No permission errors when creating upload directories
- [ ] Docker Desktop is running (if using Docker setup)
- [ ] Windows Defender/antivirus allows application to run

## Common Issues & Quick Fixes

### 🐛 Python Version Issues
**Problem**: Package compilation errors during pip install
**Solution**: Ensure Python 3.11 (not 3.12/3.13)
```bash
python3.11 --version  # Should show 3.11.x
```

### 🐛 Database Connection Issues
**Problem**: Can't connect to databases
**Solution**: Use Docker setup
```bash
docker-compose up -d mongodb postgresql
```

### 🐛 Azure OpenAI Errors
**Problem**: Authentication or quota errors
**Solution**: Verify .env configuration
```bash
# Check your .env file has:
AZURE_OPENAI_API_KEY=your_actual_key
AZURE_OPENAI_ENDPOINT=https://your-resource.openai.azure.com/
```

### 🐛 Frontend Build Issues
**Problem**: npm install fails
**Solution**: Use legacy peer deps
```bash
npm install --legacy-peer-deps
```

### 🐛 Windows Permission Issues
**Problem**: Access denied errors during setup
**Solution**: Run as Administrator
```batch
REM Right-click Command Prompt or PowerShell and select "Run as administrator"
REM Or run setup scripts as administrator
```

### 🐛 Windows Path Issues
**Problem**: Python or Node.js not found in PATH
**Solution**: Reinstall with PATH option or manually add to PATH
```batch
REM Check current PATH
echo %PATH%

REM Add Python to PATH manually (replace with your Python installation path)
setx PATH "%PATH%;C:\Python311;C:\Python311\Scripts"

REM Add Node.js to PATH manually (replace with your Node.js installation path)  
setx PATH "%PATH%;C:\Program Files\nodejs"
```

### 🐛 Docker Desktop Issues on Windows
**Problem**: Docker commands fail
**Solution**: Enable WSL2 and restart Docker Desktop
```batch
REM Enable WSL2 feature
dism.exe /online /enable-feature /featurename:Microsoft-Windows-Subsystem-Linux /all /norestart
dism.exe /online /enable-feature /featurename:VirtualMachinePlatform /all /norestart

REM Restart computer, then download and install WSL2 kernel update
REM Restart Docker Desktop and enable WSL2 integration
```

### 🐛 Sample Data Loading Issues
**Problem**: Sample data fails to load
**Solution**: Ensure databases are running first
```bash
# Start databases first
docker-compose up -d mongodb postgresql

# Wait for them to initialize, then load data
python load_sample_data.py
```

## Production Deployment Notes

### 🔒 Security Checklist
- [ ] Change default passwords in .env
- [ ] Use HTTPS in production
- [ ] Configure proper CORS settings
- [ ] Set up proper authentication
- [ ] Configure rate limiting

### 🌐 Environment Configuration
- [ ] Update API URLs for production
- [ ] Configure production database connections
- [ ] Set up monitoring and logging
- [ ] Configure backup strategies

## Support & Troubleshooting

### 📞 Getting Help
1. Check the logs in `CFsrc/backend/logs/`
2. Review the detailed [SETUP_INSTRUCTIONS.md](SETUP_INSTRUCTIONS.md)
3. Check Docker container logs: `docker-compose logs`
4. Verify all environment variables in `.env`

### 🔍 Debugging Commands
```bash
# Check backend logs
tail -f CFsrc/backend/logs/app.log

# Check Docker services
docker-compose ps

# Test database connections
docker-compose exec postgresql pg_isready -U postgres
docker-compose exec mongodb mongosh --eval "db.adminCommand('ping')"

# Check Python environment
cd CFsrc/backend && source venv/bin/activate && python -c "import fastapi; print('FastAPI OK')"
```

## Performance Optimization

### 🚀 Recommended Settings
- Use Docker for consistent performance
- Enable database indexing (automatically configured)
- Configure proper caching headers
- Use production-grade WSGI server (gunicorn)

### 📊 Monitoring Setup
- Monitor Azure OpenAI usage and costs
- Set up application performance monitoring
- Configure database performance monitoring
- Implement health checks and alerting

---

## 🎯 Success Criteria

Your installation is successful when:
- ✅ Backend API responds at http://localhost:8001/api/health
- ✅ Frontend loads at http://localhost:3000
- ✅ You can upload and process contracts
- ✅ AI extraction extracts metadata from documents
- ✅ Search functionality works (both text and semantic)
- ✅ No error messages in logs

## 📋 Next Steps After Installation

1. **Upload Test Contracts**: Use the provided sample contracts to test functionality
2. **Configure User Management**: Set up authentication and user roles
3. **Customize Extraction Fields**: Modify AI extraction templates for your needs
4. **Set Up Monitoring**: Implement cost tracking and performance monitoring
5. **Deploy to Production**: Follow production deployment guidelines

---

**Total Setup Time**: 5-20 minutes depending on method chosen
**Skill Level Required**: Beginner to Intermediate
**Support**: Comprehensive documentation and troubleshooting guides included
