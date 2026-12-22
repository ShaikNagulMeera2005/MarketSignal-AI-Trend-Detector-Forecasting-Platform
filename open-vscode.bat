@echo off
echo ===================================================
echo Opening MarketSignal AI in Visual Studio Code
echo ===================================================

if exist "%LOCALAPPDATA%\Programs\Microsoft VS Code\Code.exe" (
    start "" "%LOCALAPPDATA%\Programs\Microsoft VS Code\Code.exe" "%~dp0"
    goto end
)

where code >nul 2>nul
if %ERRORLEVEL% equ 0 (
    code "%~dp0"
    goto end
)

echo Visual Studio Code executable not found automatically in standard path.
echo Please open VS Code and select 'File -> Open Folder' and choose:
echo %~dp0
pause

:end
