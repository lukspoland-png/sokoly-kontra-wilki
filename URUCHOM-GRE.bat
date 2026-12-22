@echo off
chcp 65001 >nul
cd /d "%~dp0"
where python >nul 2>nul
if errorlevel 1 (
  start "" "index.html"
  exit /b
)
echo Gra dziala pod adresem http://localhost:8123
echo Nie zamykaj tego okna podczas grania. Zamknij je, gdy skonczysz.
start "" "http://localhost:8123"
python -m http.server 8123 --bind 127.0.0.1
