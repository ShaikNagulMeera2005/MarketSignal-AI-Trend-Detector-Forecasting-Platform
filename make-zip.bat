@echo off
echo ========================================================
echo Packing MarketSignal AI into ZIP Archive
echo ========================================================

set "ZIPFILE=%~dp0MarketSignal-AI-SourceCode.zip"

echo Creating fresh ZIP file: %ZIPFILE%
echo Excluding heavy node_modules and cache folders...

powershell -Command "$ProgressPreference = 'SilentlyContinue'; $dest = '%ZIPFILE%'; if (Test-Path $dest) { Remove-Item $dest -Force }; $tempDir = Join-Path $env:TEMP 'marketsignal-pack'; if (Test-Path $tempDir) { Remove-Item $tempDir -Recurse -Force }; New-Item -ItemType Directory -Path $tempDir | Out-Null; $source = '%~dp0'.TrimEnd('\'); Get-ChildItem -Path $source -Recurse | Where-Object { $_.FullName -notmatch 'node_modules|\\.venv|client\\dist|\.git|MarketSignal-AI-SourceCode\.zip' } | ForEach-Object { $targetPath = $_.FullName.Replace($source, $tempDir); if ($_.PSIsContainer) { if (!(Test-Path $targetPath)) { New-Item -ItemType Directory -Path $targetPath | Out-Null } } else { $parent = Split-Path $targetPath; if (!(Test-Path $parent)) { New-Item -ItemType Directory -Path $parent | Out-Null }; Copy-Item -Path $_.FullName -Destination $targetPath -Force } }; Compress-Archive -Path \"$tempDir\*\" -DestinationPath $dest -Force; Remove-Item $tempDir -Recurse -Force; Write-Host 'ZIP file created successfully!' -ForegroundColor Green"

echo.
echo ========================================================
echo Done! Your ZIP file is ready at:
echo %ZIPFILE%
echo ========================================================
echo.
pause
