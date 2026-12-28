@echo off
title Dragon AI - Web Edition
cd /d "%~dp0"
if not exist "index.html" (
  echo index.html not found. Keep this file in the same folder as Dragon AI.
  pause
  exit /b 1
)
echo Opening Dragon AI in your default browser...
start "" "index.html"
