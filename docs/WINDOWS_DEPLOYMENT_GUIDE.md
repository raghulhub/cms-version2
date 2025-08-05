# 🪟 Windows Deployment Guide - Healthcare Contract Management System

## 🎯 Quick Start for Windows Users

This guide is specifically designed for deploying the Healthcare Contract Management System on Windows laptops. All commands and instructions are Windows-optimized.

## 📋 Pre-Installation Checklist

### ✅ Windows System Requirements
- **OS**: Windows 10 or Windows 11 (64-bit)
- **RAM**: 8GB minimum (16GB recommended)
- **Storage**: 20GB free space
- **Privileges**: Administrator access for installation
- **Internet**: Required for downloading dependencies and Azure OpenAI API

### ✅ Required Software Installation

#### 1. Python 3.11 (CRITICAL VERSION)
```powershell
# Download Python 3.11 from official website
# https://www.python.org/downloads/release/python-3119/

# ⚠️ IMPORTANT: During installation:
# ✅ Check "Add Python 3.11 to PATH"
# ✅ Check "Install for all users" (requires admin)
# ✅ Check "Add Python to environment variables"

# Verify installation
python --version
# Should show: Python 3.11.x
```

#### 2. Node.js and npm
```powershell
# Download Node.js LTS from official website
# https://nodejs.org/

# ⚠️ IMPORTANT: During installation:
# ✅ Run installer as Administrator
# ✅ Check "Add to PATH"
# ✅ Check "Install additional tools for compiling native modules"

# Verify installation
node --version
npm --version
```

#### 3. Git for Windows
```powershell
# Download Git from official website
# https://git-scm.com/download/win

# ⚠️ IMPORTANT: During installation:
# ✅ Select "Git from the command line and also from 3rd-party software"
# ✅ Select "Use Windows' default console window"
# ✅ Enable "Git Bash Here" context menu

# Verify installation
git --version
```

#### 4. Docker Desktop (Recommended)
```powershell
# Download Docker Desktop from official website
# https://www.docker.com/products/docker-desktop

# ⚠️ IMPORTANT: Prerequisites:
# 1. Enable WSL2 (Windows Subsystem for Linux)
# 2. Enable Hyper-V (if available)
# 3. Enable virtualization in BIOS

# Enable WSL2 (run in PowerShell as Administrator)
dism.exe /online /enable-feature /featurename:Microsoft-Windows-Subsystem-Linux /all /norestart
dism.exe /online /enable-feature /featurename:VirtualMachinePlatform /all /norestart

# Restart Windows, then install Docker Desktop
# After installation, enable WSL2 integration in Docker Desktop settings
```

#### 5. Windows Terminal (Recommended)
```powershell
# Install from Microsoft Store or use winget
winget install Microsoft.WindowsTerminal

# Or download from GitHub releases
# https://github.com/microsoft/terminal/releases
```

## 🚀 Installation Methods

### Method 1: Automated Windows Setup (Recommended)

#### Step 1: Clone Repository
```cmd
REM Open Command Prompt as Administrator
git clone https://github.com/yourusername/cfdemo.git
cd cfdemo
git checkout portable-setup
```

#### Step 2: Run Automated Setup
```cmd
REM Run the Windows batch setup script
windows-setup.bat

REM This script will:
REM - Verify all prerequisites
REM - Create Python virtual environment
REM - Install all dependencies
REM - Set up databases with Docker
REM - Create sample data
REM - Configure environment
```

#### Step 3: Configure Azure OpenAI
```cmd
REM The script will open notepad to edit .env file
REM Update these values with your Azure OpenAI credentials:
AZURE_OPENAI_API_KEY=your_actual_api_key_here
AZURE_OPENAI_ENDPOINT=https://your-resource.openai.azure.com/
```

#### Step 4: Start the Application
```cmd
REM Start backend (in one Command Prompt window)
cd CFsrc\backend
venv\Scripts\activate.bat
python main.py

REM Start frontend (in another Command Prompt window)
cd CFsrc\frontend
npm run dev
```

### Method 2: PowerShell Setup

#### Step 1: Enable PowerShell Script Execution
```powershell
# Run PowerShell as Administrator
Set-ExecutionPolicy RemoteSigned -Scope CurrentUser
```

#### Step 2: Clone and Setup
```powershell
git clone https://github.com/yourusername/cfdemo.git
cd cfdemo
git checkout portable-setup

# Run PowerShell setup script
.\windows-setup.ps1
```

### Method 3: Docker Setup (Easiest)

#### Step 1: Prepare Environment
```cmd
git clone https://github.com/yourusername/cfdemo.git
cd cfdemo
git checkout portable-setup

copy .env.template .env
notepad .env
```

#### Step 2: Start with Docker
```cmd
docker-compose up --build

REM This will start:
REM - MongoDB on port 27017
REM - PostgreSQL on port 5432
REM - Backend API on port 8000
REM - Frontend on port 3000
```

## 📊 Sample Data Setup

### Load Sample Healthcare Contracts
```cmd
REM After the system is running, load sample data
python load_sample_data.py

REM This will create:
REM - 8 sample healthcare contracts
REM - 4 document types
REM - 4 sample payors
REM - 30 days of usage statistics
REM - Sample search embeddings
```

### Sample Data Includes:
- **Primary Care Services Agreement** - Metro Health
- **Cardiology Services Contract** - Heart Specialists  
- **Emergency Department Services** - City Hospital
- **Mental Health Services Agreement** - Wellness Center
- **Surgical Services Contract** - Regional Surgery Center
- **Pediatric Care Agreement** - Children's Health Network
- **Home Health Services Contract** - Care at Home
- **Pharmacy Benefits Agreement** - RxCare Network

## 🔧 Windows-Specific Configuration

### Environment Variables Setup
```cmd
REM Verify Python is in PATH
where python
REM Should show: C:\Python311\python.exe

REM Verify Node.js is in PATH  
where node
REM Should show: C:\Program Files\nodejs\node.exe

REM Verify npm is in PATH
where npm
REM Should show: C:\Program Files\nodejs\npm.cmd
```

### Firewall Configuration
```cmd
REM Allow applications through Windows Firewall
REM Go to Windows Security > Firewall & network protection
REM Allow these apps:
REM - Python (port 8001)
REM - Node.js (port 3000)
REM - Docker Desktop (if using Docker)
```

### Antivirus Exclusions
```cmd
REM Add these folders to Windows Defender exclusions:
REM - C:\cfdemo\CFsrc\backend\venv\
REM - C:\cfdemo\CFsrc\frontend\node_modules\
REM - C:\cfdemo\uploads\
```

## 🌐 Access the Application

### URLs
- **Frontend Dashboard**: http://localhost:3000
- **Backend API**: http://localhost:8001
- **API Documentation**: http://localhost:8001/docs
- **Health Check**: http://localhost:8001/api/health

### Test the Installation
1. Open http://localhost:3000 in your browser
2. You should see the Healthcare Contract Management dashboard
3. Sample contracts should be visible if you loaded sample data
4. Test uploading a PDF contract
5. Verify AI extraction works with your Azure OpenAI configuration

## 🐛 Windows Troubleshooting

### Common Issues

#### PowerShell Execution Policy Error
```powershell
# Error: "execution of scripts is disabled on this system"
# Solution: Run as Administrator
Set-ExecutionPolicy RemoteSigned -Scope CurrentUser
```

#### Python Not Found Error
```cmd
REM Error: "'python' is not recognized as an internal or external command"
REM Solution: Add Python to PATH or reinstall with PATH option
setx PATH "%PATH%;C:\Python311;C:\Python311\Scripts"
```

#### Node.js Permission Errors
```cmd
REM Error: Permission denied when installing packages
REM Solution: Clear npm cache and use npm prefix
npm cache clean --force
npm config set prefix %APPDATA%\npm
```

#### Docker Desktop Issues
```powershell
# Error: Docker daemon not running
# Solution: Start Docker Desktop and enable WSL2 integration
# 1. Open Docker Desktop
# 2. Go to Settings > General
# 3. Enable "Use the WSL 2 based engine"
# 4. Go to Settings > Resources > WSL Integration
# 5. Enable integration with additional distros
```

#### Port Already in Use
```cmd
REM Error: Port 3000 or 8001 already in use
REM Solution: Find and kill processes using the ports
netstat -ano | findstr :3000
netstat -ano | findstr :8001
taskkill /PID <process_id> /F
```

#### Virtual Environment Activation Issues
```cmd
REM Error: Cannot activate virtual environment
REM Solution: Use full path to activation script
C:\path\to\cfdemo\CFsrc\backend\venv\Scripts\activate.bat
```

### Debug Commands
```cmd
REM Check system information
systeminfo | findstr /B /C:"OS Name" /C:"OS Version"

REM Check installed Python packages
pip list

REM Check Node.js packages
npm list -g --depth=0

REM Check Docker status
docker version
docker-compose version

REM Check running processes
tasklist | findstr python
tasklist | findstr node
```

## 🔒 Security Configuration

### Windows Defender Settings
```cmd
REM Add folder exclusions for better performance:
REM 1. Open Windows Security
REM 2. Go to Virus & threat protection
REM 3. Manage settings under "Virus & threat protection settings"
REM 4. Add exclusions for:
REM    - C:\cfdemo\CFsrc\backend\venv\
REM    - C:\cfdemo\CFsrc\frontend\node_modules\
REM    - C:\cfdemo\uploads\
```

### User Account Control (UAC)
```cmd
REM If you encounter frequent UAC prompts:
REM 1. Type "UAC" in Start menu
REM 2. Open "Change User Account Control settings"
REM 3. Set to "Notify me only when apps try to make changes to my computer"
```

## 📈 Performance Optimization

### Windows-Specific Optimizations
```cmd
REM Disable Windows Search indexing for project folders
REM 1. Open Indexing Options from Control Panel
REM 2. Click "Modify"
REM 3. Uncheck the cfdemo project folder

REM Enable Windows performance mode
REM 1. Open Power Options
REM 2. Select "High performance" or "Ultimate Performance"

REM Increase virtual memory if needed
REM 1. System Properties > Advanced > Performance Settings
REM 2. Advanced tab > Change virtual memory
REM 3. Set custom size: Initial 4096 MB, Maximum 8192 MB
```

## 📱 Development Tools Integration

### VS Code Integration
```cmd
REM Install recommended VS Code extensions:
code --install-extension ms-python.python
code --install-extension ms-vscode.vscode-typescript-next
code --install-extension ms-vscode.vscode-json
code --install-extension ms-vscode.docker

REM Open project in VS Code
code .
```

### Windows Terminal Configuration
```json
// Add to Windows Terminal settings.json
{
    "profiles": {
        "list": [
            {
                "name": "Healthcare Contract System",
                "commandline": "cmd.exe /k \"cd /d C:\\cfdemo && echo Healthcare Contract Management System\"",
                "startingDirectory": "C:\\cfdemo",
                "icon": "🏥"
            }
        ]
    }
}
```

## ✅ Deployment Verification

### Health Check Commands
```cmd
REM Verify backend is running
curl http://localhost:8001/api/health
REM Or use PowerShell:
Invoke-WebRequest -Uri "http://localhost:8001/api/health"

REM Verify frontend is accessible  
curl http://localhost:3000
REM Or open in browser: http://localhost:3000

REM Check database connections
cd CFsrc\backend
venv\Scripts\activate.bat
python -c "import asyncio; from database.mongodb import init_mongodb; from database.postgresql import init_postgresql; asyncio.run(init_mongodb()); asyncio.run(init_postgresql()); print('✅ All databases connected')"
```

### Final Verification Steps
1. ✅ Backend API responds at http://localhost:8001/api/health
2. ✅ Frontend loads at http://localhost:3000  
3. ✅ Sample data is visible (8 contracts)
4. ✅ Can upload a PDF contract
5. ✅ AI extraction processes documents
6. ✅ Search functionality works
7. ✅ No errors in Windows Event Viewer
8. ✅ All services start automatically

---

## 🎉 Success!

Your Healthcare Contract Management System is now successfully deployed on Windows! The system includes:

- ✅ **8 Sample Contracts** with realistic healthcare data
- ✅ **AI-Powered Extraction** using Azure OpenAI
- ✅ **Semantic Search** with vector embeddings  
- ✅ **Document Management** with file upload/processing
- ✅ **Dashboard Analytics** with usage statistics
- ✅ **Multi-Database Architecture** (MongoDB + PostgreSQL)
- ✅ **Modern Web Interface** with React/TypeScript
- ✅ **RESTful API** with FastAPI and automatic documentation

The system is ready for development, testing, and production use on your Windows laptop!

## 📞 Support

For issues specific to Windows deployment:
- Check Windows Event Viewer for system errors
- Verify Windows Defender isn't blocking files
- Ensure all services have proper Windows Firewall permissions
- Run setup scripts as Administrator if permission issues occur

**Happy contract managing! 🏥📄✨**
