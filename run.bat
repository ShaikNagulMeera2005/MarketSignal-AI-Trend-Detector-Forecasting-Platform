@echo off
echo ===================================================
echo Starting MarketSignal AI - Emerging Trend Detector
echo ===================================================

set "PATH=C:\Users\HP\.gemini\antigravity\scratch\tools\node-v20.18.0-win-x64;%PATH%"

cd /d "%~dp0\server"
node src\index.js
pause
