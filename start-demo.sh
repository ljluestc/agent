#!/bin/bash

echo ""
echo "========================================"
echo "  YOLO Agent Chess AI Demo Launcher"
echo "========================================"
echo ""

# Check if Python is available
if ! command -v python3 &> /dev/null; then
    if ! command -v python &> /dev/null; then
        echo "❌ Python is not installed or not in PATH"
        echo "Please install Python 3.6+ and try again"
        exit 1
    else
        PYTHON_CMD="python"
    fi
else
    PYTHON_CMD="python3"
fi

echo "✅ Python found: $($PYTHON_CMD --version)"
echo "🚀 Starting demo server..."
echo ""

# Make the server script executable
chmod +x server.py

# Start the server
$PYTHON_CMD server.py
