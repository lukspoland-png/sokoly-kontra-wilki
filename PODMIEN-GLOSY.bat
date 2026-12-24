@echo off
title Podmiana glosow w grze
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0narzedzia\pakuj-dzwieki.ps1"
echo.
echo Teraz otworz gre od nowa (index.html). Mozesz zamknac to okno.
pause >nul
