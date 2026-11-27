@echo off
rem C: is full on this PC, so temp files and package caches go to D:
set "TEMP=D:\IWD\.tmp"
set "TMP=D:\IWD\.tmp"
set "PIP_CACHE_DIR=D:\IWD\.tmp\pip"
set "npm_config_cache=D:\IWD\.tmp\npm"
if not exist "D:\IWD\.tmp" mkdir "D:\IWD\.tmp"
echo === Setting up the Flask backend ===
cd /d "%~dp0backend"
if not exist .env copy .env.example .env
py -3.13 -m venv .venv || python -m venv .venv
call .venv\Scripts\activate
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
echo.
echo === Setting up the React frontend ===
cd /d "%~dp0frontend"
if not exist .env copy .env.example .env
call npm install
echo.
echo Setup finished. Now run 2_start_backend.bat and 3_start_frontend.bat
pause
