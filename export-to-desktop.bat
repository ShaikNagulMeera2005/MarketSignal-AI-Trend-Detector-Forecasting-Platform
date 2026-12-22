@echo off
echo ========================================================
echo Exporting MarketSignal AI to your Desktop
echo ========================================================

set "DEST=%USERPROFILE%\Desktop\marketsignal-ai"

echo Copying project files to: %DEST%
echo Please wait a moment...

if not exist "%DEST%" mkdir "%DEST%"

xcopy "%~dp0*" "%DEST%\" /E /I /H /Y /Q /EXCLUDE:%~dp0exclude.txt 2>nul
if %ERRORLEVEL% neq 0 (
    powershell -Command "Copy-Item -Path '%~dp0*' -Destination '%DEST%' -Recurse -Force -Exclude 'node_modules','.venv'"
)

echo.
echo ========================================================
echo SUCCESS! Project copied to: %DEST%
echo You can now open VS Code, go to File -> Open Folder,
echo and select the 'marketsignal-ai' folder on your Desktop!
echo ========================================================
echo.
pause
