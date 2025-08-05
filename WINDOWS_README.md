# 🏥 Healthcare Contract Management System - Windows Setup

## 🚀 Quick Start (Recommended)

### Prerequisites
- Windows 10/11 with Administrator privileges
- Python 3.11+ ([Download](https://www.python.org/downloads/))
- Node.js 18+ ([Download](https://nodejs.org/))
- Git ([Download](https://git-scm.com/))

### One-Click Setup
```batch
# Right-click and "Run as Administrator"
setup-windows.bat
```

## 📁 Project Structure
```
healthcare-contracts/
├── backend/               # FastAPI backend
├── frontend/             # React frontend
├── database/             # Database schemas
├── sample-data/          # Sample contracts & payors
├── docs/                 # Documentation
├── .env                  # Configuration
└── requirements.txt      # Python dependencies
```

## 🔧 Manual Setup (If needed)

### 1. Environment Setup
```batch
copy .env.template .env
notepad .env
```

### 2. Backend Setup
```batch
cd backend
python -m venv venv
venv\Scripts\activate.bat
pip install -r ..\requirements.txt
```

### 3. Frontend Setup
```batch
cd frontend
npm install
echo NEXT_PUBLIC_API_URL=http://localhost:8001> .env.local
```

### 4. Start Services
**Terminal 1 (Backend):**
```batch
cd backend
venv\Scripts\activate.bat
python main.py
```

**Terminal 2 (Frontend):**
```batch
cd frontend
npm run dev
```

## 🌐 Access Points
- **Frontend:** http://localhost:3000
- **Backend API:** http://localhost:8001
- **API Docs:** http://localhost:8001/docs

## 📊 Sample Data
The system includes 8 realistic healthcare contracts:
- Medicare Advantage Plans
- Medicaid Managed Care
- Commercial Insurance
- Provider Service Agreements

## 🗄️ Databases Supported
- **PostgreSQL:** Main data storage with vector search
- **MongoDB:** Document storage and metadata

## 🔍 Key Features
- ✅ AI-powered contract analysis
- ✅ Vector similarity search
- ✅ Multi-database support
- ✅ Document upload & processing
- ✅ Real-time search & filtering
- ✅ Cost tracking & monitoring

## 🛠️ Troubleshooting

### Common Issues
1. **"Permission denied"** → Run as Administrator
2. **"Python not found"** → Install Python 3.11+
3. **"Node not found"** → Install Node.js 18+
4. **Port conflicts** → Change ports in .env file

### Environment Variables
```env
# Required
AZURE_OPENAI_ENDPOINT=your-endpoint
AZURE_OPENAI_API_KEY=your-key
AZURE_OPENAI_DEPLOYMENT_NAME=your-deployment

# Optional
POSTGRES_URL=postgresql://user:pass@localhost:5432/contracts
MONGODB_URL=mongodb://localhost:27017/healthcare_contracts
```

## 🆘 Support
- Check `docs/API.md` for API documentation
- Review `backend/README.md` for technical details
- Check `frontend/README.md` for frontend setup

## 🎯 Quick Commands
```batch
# Full restart
taskkill /f /im python.exe
taskkill /f /im node.exe
setup-windows.bat

# Update dependencies
cd backend && pip install -r ..\requirements.txt
cd frontend && npm install

# Load fresh sample data
python load_sample_data.py
```

---
**Ready to deploy on Windows laptops! 🚀**
