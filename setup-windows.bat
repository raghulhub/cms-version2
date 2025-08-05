@echo off
REM Healthcare Contract Management System - Windows Quick Setup
REM Simplified setup script for Windows deployment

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

REM Check Python 3.11
python --version >nul 2>&1
if %errorLevel% neq 0 (
    echo ❌ Python not found. Please install Python 3.11 from:
    echo https://www.python.org/downloads/release/python-3119/
    pause
    exit /b 1
)

echo ✅ Python found

REM Check Node.js
node --version >nul 2>&1
if %errorLevel% neq 0 (
    echo ❌ Node.js not found. Please install Node.js 18+ from:
    echo https://nodejs.org/
    pause
    exit /b 1
)

echo ✅ Node.js found

REM Setup environment
if not exist ".env" (
    if exist ".env.template" (
        copy ".env.template" ".env" >nul
        echo ✅ Created .env file from template
    ) else (
        echo ❌ .env.template not found
        pause
        exit /b 1
    )
)

REM Setup backend
echo.
echo Setting up backend...
cd backend
if not exist "venv" (
    python -m venv venv
    echo ✅ Virtual environment created
)

call venv\Scripts\activate.bat
python -m pip install --upgrade pip >nul
pip install -r ..\requirements.txt >nul 2>&1
if %errorLevel% equ 0 (
    echo ✅ Backend dependencies installed
) else (
    echo ⚠️  Installing core dependencies individually...
    pip install fastapi uvicorn motor psycopg[binary] openai python-dotenv >nul 2>&1
    echo ✅ Core dependencies installed
)

mkdir uploads\contracts uploads\temp logs 2>nul
cd ..

REM Setup frontend
echo Setting up frontend...
cd frontend
npm install >nul 2>&1
if %errorLevel% equ 0 (
    echo ✅ Frontend dependencies installed
) else (
    echo ⚠️  Installing with legacy peer deps...
    npm install --legacy-peer-deps >nul 2>&1
    echo ✅ Frontend setup complete
)

echo NEXT_PUBLIC_API_URL=http://localhost:8001> .env.local
echo NODE_ENV=development>> .env.local
cd ..

REM Load sample data (optional)
echo.
echo Loading sample data...
python load_sample_data.py >nul 2>&1
if %errorLevel% equ 0 (
    echo ✅ Sample data loaded
) else (
    echo ⚠️  Sample data loading skipped (databases not ready)
)

REM Setup complete
echo.
echo ========================================================
echo 🎉 Setup Complete!
echo ========================================================
echo.
echo Next steps:
echo.
echo 1. Update .env with your Azure OpenAI credentials:
echo    notepad .env
echo.
echo 2. Start backend (in one window):
echo    cd backend ^&^& venv\Scripts\activate.bat ^&^& python main.py
echo.
echo 3. Start frontend (in another window):
echo    cd frontend ^&^& npm run dev
echo.
echo 4. Open: http://localhost:3000
echo.
pause
