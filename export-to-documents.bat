@echo off
echo ========================================================
echo Exporting MarketSignal AI to your Documents Folder
echo ========================================================

set "DEST=%USERPROFILE%\Documents\marketsignal-ai"

echo Copying project files to: %DEST%
echo Please wait a moment...

if not exist "%DEST%" mkdir "%DEST%"

powershell -Command "$ProgressPreference = 'SilentlyContinue'; Copy-Item -Path '%~dp0*' -Destination '%DEST%' -Recurse -Force -Exclude 'node_modules','.venv'"

echo.
echo ========================================================
echo SUCCESS! Project copied to: %DEST%
echo You can now open VS Code, go to File -> Open Folder,
echo and select the 'marketsignal-ai' folder in your Documents!
echo ========================================================
echo.
pause
