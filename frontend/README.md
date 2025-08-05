# Contract Management Solution

A comprehensive contract management platform with intelligent insights and streamlined workflows.

## Architecture

This application uses a modern full-stack architecture:

- **Frontend**: React.js with Next.js 14 (TypeScript)
- **Backend**: Python FastAPI
- **Database**: MongoDB for contract data
- **Vector DB**: PostgreSQL for embeddings and AI features
- **Styling**: Tailwind CSS

## Features

This platform provides comprehensive contract management capabilities:

### 1. 📤 Upload Your Contracts
- Drag & drop interface for easy contract uploads
- OCR text extraction from scanned documents
- Automated metadata tagging
- Bulk upload capabilities
- Support for PDF, Word, and other document formats

### 2. ⚙️ Admin & Configuration Management
- User role and permission management
- Security & compliance settings
- Automated workflow triggers
- Alert & notification setup
- System-wide configuration controls

### 3. 🔍 Search Contracts & Insights
- Natural language search capabilities
- Clause-level filtering and analysis
- AI-powered contract insights
- Risk assessment alerts
- Intelligent recommendations for optimization

### 4. 📊 Contract Renewal Tracking
- Upcoming contract renewals dashboard
- Critical deadline alerts (≤30 days)
- Warning notifications (31-90 days)
- Advanced filtering and search
- Export capabilities

## Tech Stack

### Frontend
- **Framework**: Next.js 14 with App Router
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Icons**: Lucide React
- **Font**: Inter (Google Fonts)

### Backend
- **Framework**: FastAPI (Python)
- **Database**: MongoDB with Motor (async driver)
- **Vector DB**: PostgreSQL with pgvector
- **Validation**: Pydantic
- **API Documentation**: Auto-generated with Swagger/OpenAPI

## Getting Started

### Prerequisites
- Node.js 18+ 
- Python 3.8+
- MongoDB
- PostgreSQL
- npm or yarn

### Installation

#### Option 1: Development Setup

**Frontend (Next.js)**
1. Clone the repository:
```bash
git clone <repository-url>
cd cmc-poc
```

2. Install frontend dependencies:
```bash
npm install
```

3. Start the frontend development server:
```bash
npm run dev
```

**Backend (FastAPI)**
4. Navigate to backend directory:
```bash
cd backend
```

5. Create and activate virtual environment:
```bash
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

6. Install backend dependencies:
```bash
pip install -r requirements.txt
```

7. Set up environment variables:
```bash
cp .env.example .env
# Edit .env with your database credentials
```

8. Start the backend server:
```bash
./start.sh
# Or manually: uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

#### Option 2: Docker Setup

```bash
# Start all services with Docker Compose
cd backend
docker-compose up -d
```

### Access the Application

- **Frontend**: [http://localhost:3000](http://localhost:3000)
- **Backend API**: [http://localhost:8001](http://localhost:8001)
- **API Documentation**: [http://localhost:8001/docs](http://localhost:8001/docs)
- **MongoDB Admin** (if using Docker): [http://localhost:8081](http://localhost:8081)

## Available Scripts

### Frontend
- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint

### Backend
- `./start.sh` - Start FastAPI server
- `python test_api.py` - Test API endpoints
- `uvicorn main:app --reload` - Manual development server

## Project Structure

```
├── app/                     # Next.js frontend
│   ├── upcoming-contracts/  # Contract renewal dashboard
│   ├── upload/              # File upload interface
│   ├── dashboard/           # Main dashboard
│   ├── api/                 # Legacy API routes (migrated to FastAPI)
│   ├── globals.css          # Global styles with Tailwind
│   ├── layout.tsx           # Root layout component
│   └── page.tsx             # Main landing page
├── backend/                 # Python FastAPI backend
│   ├── main.py              # FastAPI application
│   ├── database/            # Database connections
│   ├── models/              # Pydantic models
│   ├── routes/              # API route handlers
│   ├── requirements.txt     # Python dependencies
│   └── uploads/             # File storage
├── components/              # Reusable React components
├── lib/                     # Utilities and services
│   ├── api.ts              # API configuration
│   └── services.ts         # API service classes
├── public/                  # Static assets
└── uploads/                 # Contract file storage
```

## API Migration

The project has been migrated from Next.js API routes to FastAPI:

### Migrated Endpoints
- `POST /api/upload` → `POST /api/files/upload`
- `GET /api/files` → `GET /api/files/`

### New Endpoints
- `GET /api/contracts/` - List contracts with filtering
- `POST /api/contracts/` - Create new contracts
- `GET /api/contracts/{id}` - Get specific contract
- `PUT /api/contracts/{id}` - Update contract
- `DELETE /api/contracts/{id}` - Delete contract
- `GET /api/contracts/upcoming/renewals` - Get upcoming renewals
- `POST /api/contracts/seed` - Seed sample data

## Database Schema

### MongoDB Collections
- **contracts** - Contract data with renewal tracking
- **file_metadata** - Uploaded file metadata

### PostgreSQL Tables
- **vector_embeddings** - Document embeddings for AI features

## Features Implemented

- ✅ Contract file upload with metadata
- ✅ Contract renewal tracking dashboard
- ✅ FastAPI backend with MongoDB
- ✅ Comprehensive filtering and search
- ✅ Real-time status indicators
- ✅ Pagination and sorting
- ✅ API documentation with Swagger
- ✅ Docker deployment setup

## Next Steps

1. **AI Integration**: Implement document processing with vector embeddings
2. **Authentication**: Add user authentication and authorization
3. **Real-time Updates**: WebSocket support for live contract updates
4. **Advanced Analytics**: Contract performance insights
5. **Notifications**: Email/SMS alerts for critical deadlines

## Design Features

- **Responsive Design**: Fully responsive layout that works on all devices
- **Modern UI**: Clean, professional design with intuitive navigation
- **Interactive Components**: Hover effects and smooth transitions
- **Accessibility**: Semantic HTML and proper contrast ratios
- **Performance**: Optimized with Next.js App Router and FastAPI async operations

## Future Enhancements

- Authentication and user management
- Real-time contract processing
- Advanced analytics dashboard
- Integration with external APIs
- Mobile app development
- AI-powered contract analysis

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## License

This project is licensed under the MIT License.
