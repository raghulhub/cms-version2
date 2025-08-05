# 🪟 Healthcare Contract Management System - Windows Edition

## 🎯 Quick Start for Windows

This is a Windows-optimized version of the Healthcare Contract Management System. Everything has been restructured and simplified for seamless Windows deployment.

## 📁 Project Structure

```
healthcare-contracts-windows/
├── 📄 README.md                    # This file
├── 📄 WINDOWS_SETUP.md            # Windows-specific setup guide
├── 📄 .env.template               # Environment configuration template
├── 📄 docker-compose.yml          # Complete Docker setup
├── 📄 setup-windows.bat           # One-click Windows setup
├── 📄 setup-windows.ps1           # PowerShell setup script
├── 📄 load-sample-data.py         # Sample data loader
├── 📄 requirements.txt            # Python dependencies
├── 📄 package.json                # Node.js dependencies
├── 📂 backend/                    # FastAPI backend
│   ├── 📄 main.py                 # Main application entry
│   ├── 📄 Dockerfile              # Backend Docker configuration
│   ├── 📂 api/                    # API routes
│   ├── 📂 database/               # Database connections
│   ├── 📂 models/                 # Data models
│   ├── 📂 services/               # Business logic
│   └── 📂 utils/                  # Utility functions
├── 📂 frontend/                   # React/Next.js frontend
│   ├── 📄 package.json            # Frontend dependencies
│   ├── 📄 Dockerfile              # Frontend Docker configuration
│   ├── 📂 src/                    # Source code
│   ├── 📂 public/                 # Static assets
│   └── 📂 components/             # React components
├── 📂 database/                   # Database initialization
│   ├── 📄 mongo-init.js           # MongoDB setup
│   └── 📄 postgres-init.sql       # PostgreSQL setup
├── 📂 sample-data/                # Sample contracts and data
│   ├── 📂 contracts/              # Sample PDF contracts
│   ├── 📂 json/                   # Sample JSON data
│   └── 📂 images/                 # Screenshots and assets
└── 📂 docs/                       # Documentation
    ├── 📄 API.md                  # API documentation
    ├── 📄 DEPLOYMENT.md           # Deployment guide
    └── 📄 TROUBLESHOOTING.md      # Common issues and solutions
```

## 🚀 Quick Setup (5 minutes)

### Option 1: Automated Setup (Recommended)
```batch
REM 1. Download or clone this repository
git clone <your-repo-url>
cd healthcare-contracts-windows

REM 2. Run Windows setup (as Administrator)
setup-windows.bat

REM 3. Access the application
REM    Frontend: http://localhost:3000
REM    Backend: http://localhost:8001
REM    API Docs: http://localhost:8001/docs
```

### Option 2: Docker Setup (Easiest)
```batch
REM 1. Ensure Docker Desktop is running
REM 2. Copy and configure environment
copy .env.template .env
notepad .env

REM 3. Start everything
docker-compose up --build
```

## 🏥 What You Get

- ✅ **Complete Healthcare Contract Management System**
- ✅ **8 Sample Healthcare Contracts** ready for testing
- ✅ **AI-Powered Document Processing** with Azure OpenAI
- ✅ **Semantic Search** with vector embeddings
- ✅ **Modern Web Interface** with React/TypeScript
- ✅ **RESTful API** with automatic documentation
- ✅ **Dual Database Architecture** (MongoDB + PostgreSQL)
- ✅ **Windows-Optimized Setup** with automated scripts

## 📊 Sample Data Included

The system comes pre-loaded with realistic sample data:

### Sample Contracts (8 contracts)
1. **Primary Care Services** - Metro Health Insurance
2. **Cardiology Services** - Blue Cross Blue Shield  
3. **Emergency Department** - Aetna Healthcare
4. **Mental Health Services** - United Healthcare
5. **Surgical Services** - Humana Health
6. **Pediatric Care** - Medicaid Managed Care
7. **Home Health Services** - Medicare Advantage
8. **Pharmacy Benefits** - Express Scripts

### Sample Data Features
- **Realistic metadata** (contract values, rates, terms)
- **Quality metrics** and performance indicators
- **Geographic coverage** and member volumes
- **Financial terms** (copays, deductibles, reimbursement rates)
- **Search embeddings** for AI-powered search

## 🛠 Windows Requirements

- **OS**: Windows 10 or Windows 11 (64-bit)
- **RAM**: 8GB minimum (16GB recommended)
- **Storage**: 10GB free space
- **Python**: 3.11 (included in setup)
- **Node.js**: 18+ LTS (included in setup)
- **Docker**: Desktop (optional but recommended)

## 🔧 Manual Setup (if automated setup fails)

See [WINDOWS_SETUP.md](WINDOWS_SETUP.md) for detailed step-by-step instructions.

## 📞 Support

- **Setup Issues**: Check [TROUBLESHOOTING.md](docs/TROUBLESHOOTING.md)
- **API Reference**: Check [API.md](docs/API.md)
- **Deployment Guide**: Check [DEPLOYMENT.md](docs/DEPLOYMENT.md)

## 🎉 Features

### Document Management
- Upload PDF contracts with drag-and-drop
- Automatic AI metadata extraction (25+ fields)
- Document versioning and history
- Bulk upload and processing

### AI-Powered Search
- Semantic search using vector embeddings
- Natural language queries
- Advanced filtering and sorting
- Search result highlighting

### Analytics Dashboard
- Contract portfolio overview
- Financial metrics and trends
- Usage statistics and analytics
- Performance monitoring

### Contract Processing
- Automated field extraction
- Contract type classification
- Payor and provider identification
- Financial terms analysis

---

**🏥 Healthcare Contract Management System - Windows Edition**  
*Optimized for Windows deployment with comprehensive sample data*

**Setup Time**: 5-10 minutes | **Sample Data**: 8 contracts | **AI-Powered**: Azure OpenAI Integration

2. **Update Configuration**
   - 

3. **Apply Database Migrations** (if applicable)
  

5. **Run the Application**
   - Create network in docker for access each container hosted service with other using command 'docker network create cfnw' once for setup.
   - Navigate to folder CFsrc/dockercontainers and run command 'docker-compose up -d' for making the databases and backend up and running
   - Navigate to folder CFsrc/frontend and run command 'npm install' and then 'npm run dev' for making client application running in local.
   

6. **Access the Application**
   - Open your browser and navigate to `http://localhost:3000` (or the port specified in your configuration).

## Running Tests


## Project Structure

- `/backend` - For backend Fast API
- `/frontend` - For UI in react
- `/dockercontainers` - For application specific docker containers

## Contributing

Pull requests are welcome. For major changes, please open an issue first to discuss what you would like to change.

## License

[MIT](LICENSE)

---

*Replace placeholders (e.g., repository URL, project purpose) with your actual