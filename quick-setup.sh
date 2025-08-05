#!/bin/bash

# Healthcare Contract Management System - Quick Setup Script
# This script automates the setup process for a new laptop/environment

set -e  # Exit on any error

echo "🏥 Healthcare Contract Management System - Quick Setup"
echo "======================================================"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

print_info() {
    echo -e "${BLUE}ℹ️  $1${NC}"
}

# Function to check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Function to check Python version
check_python_version() {
    if command_exists python3.11; then
        PYTHON_CMD="python3.11"
        print_status "Python 3.11 found"
    elif command_exists python3; then
        PYTHON_VERSION=$(python3 --version 2>&1 | cut -d' ' -f2 | cut -d'.' -f1,2)
        if [[ "$PYTHON_VERSION" == "3.11" ]]; then
            PYTHON_CMD="python3"
            print_status "Python 3.11 found"
        else
            print_error "Python 3.11 required, found $PYTHON_VERSION"
            print_info "Please install Python 3.11 and run this script again"
            exit 1
        fi
    else
        print_error "Python 3.11 not found"
        print_info "Please install Python 3.11 and run this script again"
        exit 1
    fi
}

# Function to setup environment variables
setup_environment() {
    if [[ ! -f ".env" ]]; then
        if [[ -f ".env.template" ]]; then
            cp .env.template .env
            print_status "Created .env file from template"
        else
            print_error ".env.template not found"
            exit 1
        fi
    else
        print_info ".env file already exists"
    fi
    
    # Check if Azure OpenAI credentials are configured
    if grep -q "your_azure_openai_key_here" .env 2>/dev/null; then
        print_warning "Please update .env file with your Azure OpenAI credentials"
        print_info "Edit .env file and replace placeholder values with your actual credentials"
        echo ""
        echo "Required values:"
        echo "  - AZURE_OPENAI_API_KEY"
        echo "  - AZURE_OPENAI_ENDPOINT"
        echo ""
        read -p "Press Enter after updating .env file..."
    fi
}

# Function to setup backend
setup_backend() {
    print_info "Setting up backend..."
    
    cd CFsrc/backend
    
    # Create virtual environment
    if [[ ! -d "venv" ]]; then
        print_info "Creating Python virtual environment..."
        $PYTHON_CMD -m venv venv
        print_status "Virtual environment created"
    else
        print_info "Virtual environment already exists"
    fi
    
    # Activate virtual environment
    source venv/bin/activate
    
    # Upgrade pip
    pip install --upgrade pip
    
    # Install dependencies
    print_info "Installing Python dependencies..."
    if pip install -r requirements.txt; then
        print_status "Backend dependencies installed successfully"
    else
        print_warning "Some dependencies failed to install, trying alternative approach..."
        
        # Install core dependencies individually with specific versions
        pip install fastapi==0.104.1
        pip install uvicorn[standard]==0.24.0
        pip install motor==3.3.2
        pip install "psycopg[binary]==3.1.13"
        pip install asyncpg==0.29.0
        pip install openai==1.3.0
        pip install python-dotenv==1.0.0
        pip install pydantic==2.5.0
        pip install python-multipart==0.0.6
        
        print_status "Core dependencies installed"
    fi
    
    # Test imports
    print_info "Testing critical imports..."
    if python -c "import fastapi, uvicorn, motor, psycopg, openai; print('All imports successful')"; then
        print_status "All critical dependencies working"
    else
        print_error "Some imports failed - check error messages above"
    fi
    
    # Create necessary directories
    mkdir -p uploads/contracts uploads/temp logs
    
    cd ../..
}

# Function to setup frontend
setup_frontend() {
    print_info "Setting up frontend..."
    
    cd CFsrc/frontend
    
    # Install Node.js dependencies
    if npm install; then
        print_status "Frontend dependencies installed successfully"
    else
        print_warning "npm install failed, trying with legacy peer deps..."
        npm install --legacy-peer-deps
    fi
    
    # Create frontend environment
    cat > .env.local << EOF
NEXT_PUBLIC_API_URL=http://localhost:8001
NODE_ENV=development
EOF
    
    print_status "Frontend environment configured"
    
    cd ../..
}

# Function to setup Docker (if available)
setup_docker() {
    if command_exists docker && command_exists docker-compose; then
        print_info "Docker found - setting up containerized databases..."
        
        # Start only database services
        if docker-compose up -d mongodb postgresql; then
            print_status "Database containers started"
            print_info "Waiting for databases to initialize..."
            sleep 30
            
            # Check if databases are ready
            if docker-compose exec -T mongodb mongosh --eval "db.adminCommand('ping')" > /dev/null 2>&1; then
                print_status "MongoDB is ready"
            else
                print_warning "MongoDB may still be initializing"
            fi
            
            if docker-compose exec -T postgresql pg_isready -U postgres > /dev/null 2>&1; then
                print_status "PostgreSQL is ready"
            else
                print_warning "PostgreSQL may still be initializing"
            fi
        else
            print_warning "Failed to start database containers"
            print_info "You'll need to set up databases manually"
        fi
    else
        print_warning "Docker not found - you'll need to install databases manually"
        print_info "See SETUP_INSTRUCTIONS.md for manual database setup"
    fi
}

# Function to test the setup
test_setup() {
    print_info "Testing the setup..."
    
    # Test backend
    cd CFsrc/backend
    source venv/bin/activate
    
    # Start backend in background for testing
    python main.py &
    BACKEND_PID=$!
    
    # Wait for backend to start
    sleep 10
    
    # Test health endpoint
    if curl -f http://localhost:8001/api/health > /dev/null 2>&1; then
        print_status "Backend is responding"
    else
        print_warning "Backend health check failed"
    fi
    
    # Stop backend
    kill $BACKEND_PID 2>/dev/null || true
    
    cd ../..
    
    # Test frontend build
    cd CFsrc/frontend
    if npm run build > /dev/null 2>&1; then
        print_status "Frontend builds successfully"
    else
        print_warning "Frontend build failed"
    fi
    cd ../..
}

# Function to display next steps
show_next_steps() {
    echo ""
    echo "🎉 Setup Complete!"
    echo "=================="
    echo ""
    echo "Next steps:"
    echo ""
    echo "1. 🔧 Update your .env file with Azure OpenAI credentials:"
    echo "   nano .env"
    echo ""
    echo "2. 🚀 Start the backend server:"
    echo "   cd CFsrc/backend"
    echo "   source venv/bin/activate"
    echo "   python main.py"
    echo ""
    echo "3. 🎨 Start the frontend server (in a new terminal):"
    echo "   cd CFsrc/frontend"
    echo "   npm run dev"
    echo ""
    echo "4. 🌐 Access the application:"
    echo "   Frontend: http://localhost:3000"
    echo "   Backend API: http://localhost:8001"
    echo "   API Docs: http://localhost:8001/docs"
    echo ""
    echo "🐳 Alternative - Use Docker for everything:"
    echo "   docker-compose up --build"
    echo ""
    echo "📚 For detailed instructions, see SETUP_INSTRUCTIONS.md"
    echo ""
}

# Main execution
main() {
    # Check prerequisites
    print_info "Checking prerequisites..."
    
    check_python_version
    
    if ! command_exists node; then
        print_error "Node.js not found. Please install Node.js 18+ and run this script again"
        exit 1
    else
        print_status "Node.js found: $(node --version)"
    fi
    
    if ! command_exists npm; then
        print_error "npm not found. Please install npm and run this script again"
        exit 1
    else
        print_status "npm found: $(npm --version)"
    fi
    
    if ! command_exists git; then
        print_error "Git not found. Please install Git and run this script again"
        exit 1
    else
        print_status "Git found: $(git --version)"
    fi
    
    # Setup environment
    setup_environment
    
    # Setup backend
    setup_backend
    
    # Setup frontend
    setup_frontend
    
    # Setup Docker if available
    setup_docker
    
    # Test setup
    test_setup
    
    # Show next steps
    show_next_steps
}

# Check if we're in the right directory
if [[ ! -f "SETUP_INSTRUCTIONS.md" ]]; then
    print_error "Please run this script from the project root directory"
    print_info "cd /path/to/cfdemo && ./quick-setup.sh"
    exit 1
fi

# Run main function
main

print_status "Quick setup script completed!"
