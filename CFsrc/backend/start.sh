#!/bin/bash

# Start the FastAPI backend
echo "Starting Contract Management API..."

# Check if Python virtual environment exists
if [ ! -d ".venv" ]; then
    echo "Creating Python virtual environment..."
    python -m venv .venv
fi

# Activate virtual environment
source .venv/bin/activate

# Install requirements
echo "Installing Python dependencies..."
pip install -r requirements.txt

# Create .env file if it doesn't exist
if [ ! -f ".env" ]; then
    echo "Creating .env file..."
    cp .env.example .env
    echo "Please update the .env file with your database credentials"
fi

read -p "Press Enter to continue..."

# Start the server
echo "Starting FastAPI server on http://localhost:8001"
uvicorn main:app --host 0.0.0.0 --port 8001 --reload
