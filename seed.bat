@echo off
echo ===================================================
echo Seeding MarketSignal AI Intelligence Baseline Data
echo ===================================================

set "PATH=C:\Users\HP\.gemini\antigravity\scratch\tools\node-v20.18.0-win-x64;%PATH%"

cd /d "%~dp0\server"
node src\seed\seedData.js
pause
