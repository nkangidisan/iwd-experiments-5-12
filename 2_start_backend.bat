@echo off
rem C: is full on this PC, so temp files and package caches go to D:
set "TEMP=D:\IWD\.tmp"
set "TMP=D:\IWD\.tmp"
set "PIP_CACHE_DIR=D:\IWD\.tmp\pip"
set "npm_config_cache=D:\IWD\.tmp\npm"
if not exist "D:\IWD\.tmp" mkdir "D:\IWD\.tmp"
title InsightLab API (port 5001)
if exist "%~dp0publish.flag" (del "%~dp0publish.flag" & start "InsightLab publish" cmd /k call "%~dp05_publish.bat" & exit /b)
rem open the React dev server in its own window, then run Flask in this one
start "InsightLab web (port 5174)" /d "%~dp0frontend" cmd /k node node_modules\vite\bin\vite.js --port 5174
cd /d "%~dp0backend"
call .venv\Scripts\activate
flask --app app run --debug --port 5001
pause
