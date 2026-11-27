@echo off
rem C: is full on this PC, so temp files and package caches go to D:
set "TEMP=D:\IWD\.tmp"
set "TMP=D:\IWD\.tmp"
set "PIP_CACHE_DIR=D:\IWD\.tmp\pip"
set "npm_config_cache=D:\IWD\.tmp\npm"
if not exist "D:\IWD\.tmp" mkdir "D:\IWD\.tmp"
title InsightLab web (port 5174)
cd /d "%~dp0frontend"
rem node is run directly because npm scripts fail when the path contains "&"
node node_modules\vite\bin\vite.js --port 5174
pause
