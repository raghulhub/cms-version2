@echo off
REM Healthcare Contract Management System - Windows Quick Setup
REM Run this batch file as Administrator

echo.
echo ========================================================
echo 🏥 Healthcare Contract Management System - Windows Setup
echo ========================================================
echo.

REM Check if running as administrator
net session >nul 2>&1
if %errorLevel% neq 0 (
    echo ❌ This script must be run as Administrator
    echo Right-click this file and select "Run as administrator"
    pause
    exit /b 1
)

echo ✅ Running as Administrator

REM Check Python
echo.
echo Checking Python installation...
python --version >nul 2>&1
if %errorLevel% neq 0 (
    echo ❌ Python not found
    echo Please install Python 3.11 from https://www.python.org/downloads/release/python-3119/
    echo Make sure to check "Add Python to PATH" during installation
    pause
    exit /b 1
)

for /f "tokens=2" %%i in ('python --version 2^>^&1') do set PYTHON_VERSION=%%i
echo ✅ Python found: %PYTHON_VERSION%

REM Check if it's Python 3.11
echo %PYTHON_VERSION% | findstr /C:"3.11" >nul
if %errorLevel% neq 0 (
    echo ⚠️  Warning: Python 3.11 is recommended, found %PYTHON_VERSION%
    echo You may encounter compatibility issues with other versions
)

REM Check Node.js
echo.
echo Checking Node.js installation...
node --version >nul 2>&1
if %errorLevel% neq 0 (
    echo ❌ Node.js not found
    echo Please install Node.js LTS from https://nodejs.org/
    pause
    exit /b 1
)

for /f %%i in ('node --version') do set NODE_VERSION=%%i
echo ✅ Node.js found: %NODE_VERSION%

REM Check npm
npm --version >nul 2>&1
if %errorLevel% neq 0 (
    echo ❌ npm not found
    echo npm should come with Node.js installation
    pause
    exit /b 1
)

for /f %%i in ('npm --version') do set NPM_VERSION=%%i
echo ✅ npm found: %NPM_VERSION%

REM Check Git
echo.
echo Checking Git installation...
git --version >nul 2>&1
if %errorLevel% neq 0 (
    echo ❌ Git not found
    echo Please install Git from https://git-scm.com/
    pause
    exit /b 1
)

echo ✅ Git found

REM Check Docker
echo.
echo Checking Docker installation...
docker --version >nul 2>&1
if %errorLevel% neq 0 (
    echo ⚠️  Docker not found - manual database setup will be required
    echo Consider installing Docker Desktop from https://www.docker.com/products/docker-desktop
    set DOCKER_AVAILABLE=false
) else (
    echo ✅ Docker found
    set DOCKER_AVAILABLE=true
)

REM Setup environment
echo.
echo Setting up environment...

if not exist ".env" (
    if exist ".env.template" (
        copy ".env.template" ".env" >nul
        echo ✅ Created .env file from template
    ) else (
        echo ❌ .env.template not found
        pause
        exit /b 1
    )
) else (
    echo ℹ️  .env file already exists
)

REM Check Azure OpenAI configuration
findstr /C:"your_azure_openai_key_here" .env >nul 2>&1
if %errorLevel% equ 0 (
    echo.
    echo ⚠️  Please update .env file with your Azure OpenAI credentials
    echo Edit .env file and replace placeholder values with your actual credentials
    echo.
    echo Required values:
    echo   - AZURE_OPENAI_API_KEY
    echo   - AZURE_OPENAI_ENDPOINT
    echo.
    notepad .env
    echo.
    pause
)

REM Setup backend
echo.
echo Setting up backend...
cd backend

if not exist "venv" (
    echo Creating Python virtual environment...
    python -m venv venv
    if %errorLevel% neq 0 (
        echo ❌ Failed to create virtual environment
        pause
        exit /b 1
    )
    echo ✅ Virtual environment created
) else (
    echo ℹ️  Virtual environment already exists
)

REM Activate virtual environment and install dependencies
echo Activating virtual environment and installing dependencies...
call venv\Scripts\activate.bat

python -m pip install --upgrade pip

echo Installing Python dependencies...
pip install -r ..\requirements.txt
if %errorLevel% neq 0 (
    echo ⚠️  Some dependencies failed, trying individual installation...
    pip install fastapi==0.104.1
    pip install "uvicorn[standard]==0.24.0"
    pip install motor==3.3.2
    pip install "psycopg[binary]==3.1.13"
    pip install asyncpg==0.29.0
    pip install openai==1.3.0
    pip install python-dotenv==1.0.0
    pip install pydantic==2.5.0
    pip install python-multipart==0.0.6
)

echo Testing critical imports...
python -c "import fastapi, uvicorn, motor, psycopg, openai; print('All imports successful')" 2>nul
if %errorLevel% equ 0 (
    echo ✅ All critical dependencies working
) else (
    echo ❌ Some imports failed - check error messages above
)

REM Create directories
echo Creating upload directories...
if not exist "uploads\contracts" mkdir uploads\contracts
if not exist "uploads\temp" mkdir uploads\temp
if not exist "logs" mkdir logs
echo ✅ Upload directories created

cd ..\..

REM Setup frontend
echo.
echo Setting up frontend...
cd frontend

echo Installing Node.js dependencies...
npm install
if %errorLevel% neq 0 (
    echo ⚠️  npm install failed, trying with legacy peer deps...
    npm install --legacy-peer-deps
)

REM Create frontend environment
echo NEXT_PUBLIC_API_URL=http://localhost:8001> .env.local
echo NODE_ENV=development>> .env.local
echo ✅ Frontend environment configured

cd ..\..

REM Setup Docker databases if available
if "%DOCKER_AVAILABLE%"=="true" (
    echo.
    echo Setting up Docker databases...
    docker-compose up -d mongodb postgresql
    if %errorLevel% equ 0 (
        echo ✅ Database containers started
        echo ℹ️  Waiting for databases to initialize...
        timeout /t 30 /nobreak >nul
    ) else (
        echo ⚠️  Failed to start database containers
    )
)

REM Load sample data
echo.
echo Loading sample data...
python load_sample_data.py
if %errorLevel% equ 0 (
    echo ✅ Sample data loaded successfully
) else (
    echo ⚠️  Sample data loading failed - you can load it manually later
)

REM Display completion message
echo.
echo ========================================================
echo 🎉 Windows Setup Complete!
echo ========================================================
echo.
echo Next steps:
echo.
echo 1. 🔧 Update your .env file with Azure OpenAI credentials (if not done):
echo    notepad .env
echo.
echo 2. 🚀 Start the backend server:
echo    cd backend
echo    venv\Scripts\activate.bat
echo    python main.py
echo.
echo 3. 🎨 Start the frontend server (in a new Command Prompt):
echo    cd frontend
echo    npm run dev
echo.
echo 4. 🌐 Access the application:
echo    Frontend: http://localhost:3000
echo    Backend API: http://localhost:8001
echo    API Docs: http://localhost:8001/docs
echo.
echo 🐳 Alternative - Use Docker for everything:
echo    docker-compose up --build
echo.
echo 📚 For detailed instructions, see SETUP_INSTRUCTIONS.md
echo.
echo ✅ Windows setup completed successfully!
echo.
pause
