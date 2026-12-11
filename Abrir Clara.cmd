@echo off
cd /d "%~dp0"
if not exist "node_modules\.bin\electron.cmd" (
  echo Corre npm ci nesta pasta antes de abrir a Clara a partir do codigo.
  pause
  exit /b 1
)
call npm start
if errorlevel 1 pause
