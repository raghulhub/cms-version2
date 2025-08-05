# 🪟 Windows Setup Guide - Healthcare Contract Management System

## 🎯 Quick 5-Minute Setup

This guide will get the Healthcare Contract Management System running on your Windows laptop in 5-10 minutes.

## ✅ Step 1: Prerequisites Check

### Required Software (Auto-installed by setup script)
- **Python 3.11** (NOT 3.12 or 3.13 - compatibility issues)
- **Node.js 18+** with npm
- **Git for Windows**
- **Docker Desktop** (optional but recommended)

### System Requirements
- **OS**: Windows 10 or Windows 11 (64-bit)
- **RAM**: 8GB minimum (16GB recommended)
- **Storage**: 10GB free space
- **Network**: Internet connection for Azure OpenAI

## 🚀 Step 2: Automated Setup

### Download and Setup
```batch
REM 1. Clone or download this repository
git clone https://github.com/yourusername/healthcare-contracts-windows.git
cd healthcare-contracts-windows

REM 2. Run the automated Windows setup (Right-click "Run as Administrator")
setup-windows.bat
```

### What the setup script does:
- ✅ Checks all prerequisites
- ✅ Installs Python dependencies
- ✅ Sets up Node.js frontend
- ✅ Configures databases with Docker
- ✅ Loads sample healthcare contract data
- ✅ Tests the installation

## 🔧 Step 3: Configure Azure OpenAI

The setup script will open notepad to edit your `.env` file:

```env
# Update these values with your Azure OpenAI credentials:
AZURE_OPENAI_API_KEY=your_actual_api_key_here
AZURE_OPENAI_ENDPOINT=https://your-resource.openai.azure.com/
```

**Don't have Azure OpenAI?** Set `USE_MOCK_AI=true` for testing without Azure credits.

## 🌐 Step 4: Start the Application

### Option 1: Manual Start (Recommended for Development)
```batch
REM Start backend (in one Command Prompt)
cd backend
venv\Scripts\activate.bat
python main.py

REM Start frontend (in another Command Prompt)
cd frontend  
npm run dev
```

### Option 2: Docker Start (Easiest)
```batch
REM Start everything with Docker
docker-compose up --build
```

## 📊 Step 5: Access Your System

Open your browser and go to:
- **Dashboard**: http://localhost:3000
- **API Docs**: http://localhost:8001/docs
- **Health Check**: http://localhost:8001/api/health

You should see:
- ✅ 8 sample healthcare contracts loaded
- ✅ Search functionality working
- ✅ AI extraction ready (with Azure OpenAI configured)

## 🏥 Sample Data Included

Your system comes with realistic sample data:

### 8 Healthcare Contracts
1. **Primary Care** - Metro Health Insurance ($2.5M)
2. **Cardiology** - Blue Cross Blue Shield ($4.2M)  
3. **Emergency Dept** - Aetna Healthcare ($8.5M)
4. **Mental Health** - United Healthcare ($1.8M)
5. **Surgery** - Humana Health ($5.2M)
6. **Pediatric** - Medicaid Managed Care ($3.2M)
7. **Home Health** - Medicare Advantage ($2.8M)
8. **Pharmacy** - Express Scripts ($12.5M)

### Additional Data
- **4 Document Types** with AI extraction templates
- **8 Healthcare Payors** with contact information  
- **30 Days** of usage statistics for dashboard
- **Vector Embeddings** for semantic search

## 🔧 Troubleshooting

### Common Windows Issues

#### 1. Python Not Found
```batch
REM Add Python to PATH
setx PATH "%PATH%;C:\Python311;C:\Python311\Scripts"
```

#### 2. Permission Denied Errors  
```batch
REM Run Command Prompt as Administrator
REM Right-click Command Prompt > "Run as administrator"
```

#### 3. Node.js Module Errors
```batch
REM Clear npm cache and reinstall
npm cache clean --force
cd frontend
npm install --legacy-peer-deps
```

#### 4. Docker Issues
```batch
REM Ensure Docker Desktop is running
REM Enable WSL2 integration in Docker Desktop settings
```

#### 5. Port Already in Use
```batch
REM Kill processes using ports 3000 and 8001
netstat -ano | findstr :3000
netstat -ano | findstr :8001
taskkill /PID <process_id> /F
```

### Health Check Commands
```batch
REM Test backend health
curl http://localhost:8001/api/health

REM Test frontend (should load in browser)
start http://localhost:3000

REM Check if databases are running
docker-compose ps
```

## 🎯 Verification Steps

Your setup is successful when:

1. ✅ **Backend responds**: http://localhost:8001/api/health returns "healthy"
2. ✅ **Frontend loads**: http://localhost:3000 shows the dashboard
3. ✅ **Sample data visible**: 8 contracts appear in the dashboard
4. ✅ **Search works**: Try searching for "primary care" or "cardiology"
5. ✅ **AI ready**: Upload a PDF contract to test AI extraction

## 📱 Next Steps

### Test the System
1. **Upload a Contract**: Drag and drop a PDF in the upload area
2. **Search Contracts**: Try "primary care high satisfaction" in search
3. **View Analytics**: Check the dashboard for contract statistics
4. **API Testing**: Visit http://localhost:8001/docs for interactive API

### Customize for Your Needs
1. **Add Real Contracts**: Replace sample data with your contracts
2. **Configure Users**: Set up authentication and user management
3. **Modify Extraction**: Customize AI extraction fields for your contract types
4. **Deploy Production**: Follow production deployment guide

## 🆘 Getting Help

### If Setup Fails
1. **Check logs**: Look in `backend/logs/app.log` for errors
2. **Verify requirements**: Ensure Python 3.11, Node.js 18+, and Git are installed
3. **Run as Administrator**: Many Windows issues are permission-related
4. **Check Windows Defender**: Add project folder to exclusions

### Support Resources
- **Detailed Setup**: See [docs/SETUP_INSTRUCTIONS.md](SETUP_INSTRUCTIONS.md)
- **API Reference**: See [docs/API.md](API.md)  
- **Deployment**: See [docs/DEPLOYMENT_CHECKLIST.md](DEPLOYMENT_CHECKLIST.md)
- **Troubleshooting**: See [docs/TROUBLESHOOTING.md](TROUBLESHOOTING.md)

---

## 🎉 Success!

**Congratulations!** Your Healthcare Contract Management System is now running on Windows with:

- ✅ **AI-Powered Document Processing** 
- ✅ **8 Sample Healthcare Contracts**
- ✅ **Semantic Search with Vector Embeddings**
- ✅ **Modern Web Dashboard** 
- ✅ **RESTful API with Documentation**
- ✅ **Dual Database Architecture**

**Total Setup Time**: 5-10 minutes  
**Ready for**: Development, Testing, and Production Use

🏥📄✨ **Happy Contract Managing!** ✨📄🏥
