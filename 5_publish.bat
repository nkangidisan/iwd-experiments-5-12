@echo off
rem C: is full on this PC, so temp files and package caches go to D:
set "TEMP=D:\IWD\.tmp"
set "TMP=D:\IWD\.tmp"
set "PIP_CACHE_DIR=D:\IWD\.tmp\pip"
set "npm_config_cache=D:\IWD\.tmp\npm"
if not exist "D:\IWD\.tmp" mkdir "D:\IWD\.tmp"
rem Publishes InsightLab for Nkangi Disan:
rem   1. GitHub repo nkangidisan/iwd-experiments-5-12 (gh CLI, browser sign-in)
rem   2. Flask API and React site on Vercel (Vercel CLI, browser sign-in)
rem Run 0_set_mongo_uri.bat first so backend\.env exists.
setlocal EnableDelayedExpansion
cd /d "%~dp0"
set "APP=%~dp0"
set "LOG=%~dp0publish_log.txt"
rem find the GitHub CLI, or download a portable copy to D:\IWD\.tmp\gh
set "GH="
for /f "delims=" %%p in ('where gh 2^>nul') do if not defined GH set "GH=%%p"
if defined GH goto have_gh
if exist "D:\IWD\.tmp\gh\bin\gh.exe" goto set_gh
echo Downloading the GitHub CLI (about 12 MB)...
curl -L -s -o "D:\IWD\.tmp\gh.zip" https://github.com/cli/cli/releases/download/v2.63.0/gh_2.63.0_windows_amd64.zip
if not exist "D:\IWD\.tmp\gh" mkdir "D:\IWD\.tmp\gh"
tar -xf "D:\IWD\.tmp\gh.zip" -C "D:\IWD\.tmp\gh"
:set_gh
for /r "D:\IWD\.tmp\gh" %%f in (gh.exe) do if exist "%%f" set "GH=%%f"
:have_gh
for %%a in ("%GH%") do set "GH=%%~sa"
set "GH_CONFIG_DIR=%~dp0.ghconfig"
set "GIT_TERMINAL_PROMPT=0"
set "W=%TEMP%\insightlab"
set "CFG=%W%\vercelcfg"
set "REPO=nkangidisan/iwd-experiments-5-12"
set "API_ALIAS=insightlab-api-nkangi.vercel.app"
set "WEB_ALIAS=insightlab-nkangi.vercel.app"
echo Publish started %DATE% %TIME% > "%LOG%"
echo gh: %GH% >> "%LOG%"
if not exist "%GH%" (echo Could not get the GitHub CLI. & echo NO_GH >> "%LOG%" & goto fail)

if not exist "backend\.env" (echo backend\.env is missing. Run 0_set_mongo_uri.bat first. & echo NO_ENV >> "%LOG%" & goto fail)

echo.
echo ================= STEP 1 of 3: GitHub =================
echo A code will be shown. Press Enter, a browser opens on github.com/login/device.
echo Make sure the browser is signed in as nkangidisan, type the code, then Authorize.
echo.
%GH% auth status >nul 2>&1 || %GH% auth login --hostname github.com --git-protocol https --web
for /f "delims=" %%u in ('%GH% api user --jq .login') do set "GHUSER=%%u"
echo GitHub user: !GHUSER! >> "%LOG%"
if /i not "!GHUSER!"=="nkangidisan" (
  echo Signed in as !GHUSER!, expected nkangidisan.
  %GH% auth logout --hostname github.com >nul 2>&1
  goto fail
)

if not exist ".git" git init -b main >> "%LOG%" 2>&1
git config user.name "Nkangi Disan"
git config user.email "nkangidisan@users.noreply.github.com"
git add -A >> "%LOG%" 2>&1
git commit -m "InsightLab: IWD experiments 5 to 12 (React, Flask, MongoDB)" >> "%LOG%" 2>&1
%GH% repo view %REPO% >nul 2>&1 || %GH% repo create %REPO% --public --description "InsightLab - IWD experiments 5 to 12: React, Flask, MongoDB, Docker, Vercel" >> "%LOG%" 2>&1
git remote remove origin >nul 2>&1
git remote add origin https://github.com/%REPO%.git
for /f "delims=" %%t in ('%GH% auth token') do set "TOKEN=%%t"
git push "https://nkangidisan:!TOKEN!@github.com/%REPO%.git" main >> "%LOG%" 2>&1 || (echo GIT_PUSH_FAILED >> "%LOG%" & goto fail)
set "TOKEN="
git log -1 --format="COMMIT %%H %%an <%%ae>" >> "%LOG%" 2>&1
echo GITHUB_DONE >> "%LOG%"
echo GitHub done: https://github.com/%REPO%

echo.
echo ================= STEP 2 of 3: Vercel sign-in =================
echo A browser opens. Confirm the sign-in with Nkangi's Vercel account.
echo.
if exist "%W%\api" rmdir /s /q "%W%\api"
if exist "%W%\web" rmdir /s /q "%W%\web"
robocopy "%APP%backend" "%W%\api" /E /XD .venv __pycache__ /XF .env >nul
robocopy "%APP%frontend" "%W%\web" /E /XD node_modules dist /XF .env >nul
cd /d "%W%"
call npx --yes vercel@latest whoami --global-config %CFG% >nul 2>&1 || call npx --yes vercel@latest login --global-config %CFG%
for /f "delims=" %%u in ('npx --yes vercel@latest whoami --global-config %CFG% 2^>nul') do set "VUSER=%%u"
echo Vercel user: !VUSER! >> "%LOG%"
if "!VUSER!"=="" goto fail

echo.
echo ================= STEP 3 of 3: deploy API and website =================
cd /d "%W%\api"
call npx --yes vercel@latest link --yes --project insightlab-api --global-config %CFG% >> "%LOG%" 2>&1
for /f "tokens=1,* delims==" %%a in ('findstr /b "MONGO_URI=" "%APP%backend\.env"') do set "MURI=%%b"
for %%k in (MONGO_URI DB_NAME FRONTEND_ORIGIN) do call npx --yes vercel@latest env rm %%k production --yes --global-config %CFG% >nul 2>&1
<nul set /p "=!MURI!" > "%W%\m.txt"
call npx --yes vercel@latest env add MONGO_URI production --global-config %CFG% < "%W%\m.txt" >> "%LOG%" 2>&1
del "%W%\m.txt"
set "MURI="
<nul set /p "=insightlab" > "%W%\d.txt"
call npx --yes vercel@latest env add DB_NAME production --global-config %CFG% < "%W%\d.txt" >> "%LOG%" 2>&1
<nul set /p "=https://%WEB_ALIAS%,http://localhost:5174" > "%W%\o.txt"
call npx --yes vercel@latest env add FRONTEND_ORIGIN production --global-config %CFG% < "%W%\o.txt" >> "%LOG%" 2>&1
del "%W%\d.txt" "%W%\o.txt"
set "APIURL="
for /f "delims=" %%u in ('npx --yes vercel@latest deploy --prod --yes --global-config %CFG% 2^>^>"%LOG%"') do set "APIURL=%%u"
echo API deployment: !APIURL! >> "%LOG%"
if "!APIURL!"=="" goto fail
call npx --yes vercel@latest alias set !APIURL! %API_ALIAS% --global-config %CFG% >> "%LOG%" 2>&1

cd /d "%W%\web"
call npx --yes vercel@latest link --yes --project insightlab-web --global-config %CFG% >> "%LOG%" 2>&1
set "WEBURL="
for /f "delims=" %%u in ('npx --yes vercel@latest deploy --prod --yes --build-env VITE_API_URL=https://%API_ALIAS%/api --global-config %CFG% 2^>^>"%LOG%"') do set "WEBURL=%%u"
echo Web deployment: !WEBURL! >> "%LOG%"
if "!WEBURL!"=="" goto fail
call npx --yes vercel@latest alias set !WEBURL! %WEB_ALIAS% --global-config %CFG% >> "%LOG%" 2>&1

echo PUBLISH_DONE >> "%LOG%"
echo.
echo All done.
echo   Code    : https://github.com/%REPO%
echo   API     : https://%API_ALIAS%/api/health
echo   Website : https://%WEB_ALIAS%
pause
exit /b 0

:fail
echo FAILED >> "%LOG%"
echo.
echo Something failed. Details are in publish_log.txt
pause
exit /b 1
