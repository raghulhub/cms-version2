# Healthcare Contract Management System - Windows Setup Script
# Run this script in PowerShell as Administrator

Write-Host "🏥 Healthcare Contract Management System - Windows Setup" -ForegroundColor Green
Write-Host "============================================================" -ForegroundColor Green

# Function to check if running as administrator
function Test-Administrator {
    $currentUser = [Security.Principal.WindowsIdentity]::GetCurrent()
    $principal = New-Object Security.Principal.WindowsPrincipal($currentUser)
    return $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
}

# Function to check if command exists
function Test-Command($Command) {
    try {
        Get-Command $Command -ErrorAction Stop | Out-Null
        return $true
    }
    catch {
        return $false
    }
}

# Function to print colored output
function Write-Status($Message) {
    Write-Host "✅ $Message" -ForegroundColor Green
}

function Write-Warning($Message) {
    Write-Host "⚠️  $Message" -ForegroundColor Yellow
}

function Write-Error($Message) {
    Write-Host "❌ $Message" -ForegroundColor Red
}

function Write-Info($Message) {
    Write-Host "ℹ️  $Message" -ForegroundColor Blue
}

# Check if running as administrator
if (-not (Test-Administrator)) {
    Write-Error "This script must be run as Administrator"
    Write-Info "Right-click PowerShell and select 'Run as Administrator'"
    Read-Host "Press Enter to exit"
    exit 1
}

Write-Status "Running as Administrator"

# Check prerequisites
Write-Info "Checking prerequisites..."

# Check Python
if (Test-Command "python") {
    $pythonVersion = python --version 2>&1
    if ($pythonVersion -match "3\.11\.") {
        Write-Status "Python 3.11 found: $pythonVersion"
        $PYTHON_CMD = "python"
    } else {
        Write-Warning "Python found but not version 3.11: $pythonVersion"
        Write-Info "Please install Python 3.11 from https://www.python.org/downloads/release/python-3119/"
        Read-Host "Press Enter after installing Python 3.11"
    }
} else {
    Write-Error "Python not found"
    Write-Info "Please install Python 3.11 from https://www.python.org/downloads/release/python-3119/"
    Write-Info "Make sure to check 'Add Python to PATH' during installation"
    Read-Host "Press Enter after installing Python"
    exit 1
}

# Check Node.js
if (Test-Command "node") {
    $nodeVersion = node --version
    Write-Status "Node.js found: $nodeVersion"
} else {
    Write-Error "Node.js not found"
    Write-Info "Please install Node.js LTS from https://nodejs.org/"
    Read-Host "Press Enter after installing Node.js"
    exit 1
}

# Check npm
if (Test-Command "npm") {
    $npmVersion = npm --version
    Write-Status "npm found: $npmVersion"
} else {
    Write-Error "npm not found"
    Write-Info "npm should come with Node.js installation"
    Read-Host "Press Enter to continue"
    exit 1
}

# Check Git
if (Test-Command "git") {
    $gitVersion = git --version
    Write-Status "Git found: $gitVersion"
} else {
    Write-Error "Git not found"
    Write-Info "Please install Git from https://git-scm.com/"
    Read-Host "Press Enter after installing Git"
    exit 1
}

# Check Docker (optional)
if (Test-Command "docker") {
    Write-Status "Docker found"
    $dockerAvailable = $true
} else {
    Write-Warning "Docker not found - you'll need to install databases manually"
    Write-Info "Consider installing Docker Desktop from https://www.docker.com/products/docker-desktop"
    $dockerAvailable = $false
}

# Setup environment
Write-Info "Setting up environment..."

if (-not (Test-Path ".env")) {
    if (Test-Path ".env.template") {
        Copy-Item ".env.template" ".env"
        Write-Status "Created .env file from template"
    } else {
        Write-Error ".env.template not found"
        Read-Host "Press Enter to exit"
        exit 1
    }
} else {
    Write-Info ".env file already exists"
}

# Check if Azure OpenAI credentials are configured
$envContent = Get-Content ".env" -Raw
if ($envContent -match "your_azure_openai_key_here") {
    Write-Warning "Please update .env file with your Azure OpenAI credentials"
    Write-Info "Edit .env file and replace placeholder values with your actual credentials"
    Write-Host ""
    Write-Host "Required values:"
    Write-Host "  - AZURE_OPENAI_API_KEY"
    Write-Host "  - AZURE_OPENAI_ENDPOINT"
    Write-Host ""
    notepad .env
    Read-Host "Press Enter after updating .env file"
}

# Setup backend
Write-Info "Setting up backend..."

Set-Location "CFsrc\backend"

# Create virtual environment
if (-not (Test-Path "venv")) {
    Write-Info "Creating Python virtual environment..."
    & $PYTHON_CMD -m venv venv
    Write-Status "Virtual environment created"
} else {
    Write-Info "Virtual environment already exists"
}

# Activate virtual environment
Write-Info "Activating virtual environment..."
& "venv\Scripts\Activate.ps1"

# Upgrade pip
Write-Info "Upgrading pip..."
& python -m pip install --upgrade pip

# Install dependencies
Write-Info "Installing Python dependencies..."
try {
    & pip install -r requirements.txt
    Write-Status "Backend dependencies installed successfully"
} catch {
    Write-Warning "Some dependencies failed to install, trying alternative approach..."
    
    # Install core dependencies individually
    & pip install fastapi==0.104.1
    & pip install "uvicorn[standard]==0.24.0"
    & pip install motor==3.3.2
    & pip install "psycopg[binary]==3.1.13"
    & pip install asyncpg==0.29.0
    & pip install openai==1.3.0
    & pip install python-dotenv==1.0.0
    & pip install pydantic==2.5.0
    & pip install python-multipart==0.0.6
    
    Write-Status "Core dependencies installed"
}

# Test imports
Write-Info "Testing critical imports..."
try {
    & python -c "import fastapi, uvicorn, motor, psycopg, openai; print('All imports successful')"
    Write-Status "All critical dependencies working"
} catch {
    Write-Error "Some imports failed - check error messages above"
}

# Create necessary directories
Write-Info "Creating upload directories..."
New-Item -ItemType Directory -Force -Path "uploads\contracts" | Out-Null
New-Item -ItemType Directory -Force -Path "uploads\temp" | Out-Null
New-Item -ItemType Directory -Force -Path "logs" | Out-Null
Write-Status "Upload directories created"

Set-Location "..\..\"

# Setup frontend
Write-Info "Setting up frontend..."
Set-Location "CFsrc\frontend"

# Install Node.js dependencies
Write-Info "Installing Node.js dependencies..."
try {
    & npm install
    Write-Status "Frontend dependencies installed successfully"
} catch {
    Write-Warning "npm install failed, trying with legacy peer deps..."
    & npm install --legacy-peer-deps
}

# Create frontend environment
@"
NEXT_PUBLIC_API_URL=http://localhost:8001
NODE_ENV=development
"@ | Out-File -FilePath ".env.local" -Encoding UTF8

Write-Status "Frontend environment configured"

Set-Location "..\..\"

# Setup Docker (if available)
if ($dockerAvailable) {
    Write-Info "Docker found - setting up containerized databases..."
    
    try {
        & docker-compose up -d mongodb postgresql
        Write-Status "Database containers started"
        Write-Info "Waiting for databases to initialize..."
        Start-Sleep -Seconds 30
        
        # Check if databases are ready
        try {
            & docker-compose exec -T mongodb mongosh --eval "db.adminCommand('ping')" | Out-Null
            Write-Status "MongoDB is ready"
        } catch {
            Write-Warning "MongoDB may still be initializing"
        }
        
        try {
            & docker-compose exec -T postgresql pg_isready -U postgres | Out-Null
            Write-Status "PostgreSQL is ready"
        } catch {
            Write-Warning "PostgreSQL may still be initializing"
        }
    } catch {
        Write-Warning "Failed to start database containers"
        Write-Info "You'll need to set up databases manually"
    }
} else {
    Write-Warning "Docker not found - you'll need to install databases manually"
    Write-Info "See SETUP_INSTRUCTIONS.md for manual database setup"
}

# Display next steps
Write-Host ""
Write-Host "🎉 Windows Setup Complete!" -ForegroundColor Green
Write-Host "=========================" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:"
Write-Host ""
Write-Host "1. 🔧 Update your .env file with Azure OpenAI credentials (if not done):"
Write-Host "   notepad .env"
Write-Host ""
Write-Host "2. 🚀 Start the backend server:"
Write-Host "   cd CFsrc\backend"
Write-Host "   venv\Scripts\Activate.ps1"
Write-Host "   python main.py"
Write-Host ""
Write-Host "3. 🎨 Start the frontend server (in a new PowerShell window):"
Write-Host "   cd CFsrc\frontend"
Write-Host "   npm run dev"
Write-Host ""
Write-Host "4. 🌐 Access the application:"
Write-Host "   Frontend: http://localhost:3000"
Write-Host "   Backend API: http://localhost:8001"
Write-Host "   API Docs: http://localhost:8001/docs"
Write-Host ""
Write-Host "🐳 Alternative - Use Docker for everything:"
Write-Host "   docker-compose up --build"
Write-Host ""
Write-Host "📚 For detailed instructions, see SETUP_INSTRUCTIONS.md"
Write-Host ""

Write-Status "Windows setup script completed!"
Read-Host "Press Enter to exit"
