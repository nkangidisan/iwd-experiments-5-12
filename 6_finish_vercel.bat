@echo off
rem Deploys the React site to Vercel and points the API's CORS setting at it.
rem Run after 5_publish.bat has signed in to Vercel and deployed the API.
setlocal EnableDelayedExpansion
set "TEMP=D:\IWD\.tmp"
set "TMP=D:\IWD\.tmp"
set "npm_config_cache=D:\IWD\.tmp\npm"
set "APP=%~dp0"
set "LOG=%~dp0publish_log.txt"
set "W=%TEMP%\insightlab"
set "CFG=%W%\vercelcfg"
set "API=https://insightlab-api.vercel.app"
echo. >> "%LOG%"
echo ==== 6_finish_vercel %DATE% %TIME% ==== >> "%LOG%"

echo ================= Pushing the latest code to GitHub =================
cd /d "%APP%"
set "GH_CONFIG_DIR=%APP%.ghconfig"
set "GH="
for /r "D:\IWD\.tmp\gh" %%f in (gh.exe) do if exist "%%f" set "GH=%%f"
for %%a in ("!GH!") do set "GH=%%~sa"
git add -A >> "%LOG%" 2>&1
git commit -m "Register Chart.js controllers for the production build, add Vercel finish script" >> "%LOG%" 2>&1
for /f "delims=" %%t in ('!GH! auth token') do set "TOKEN=%%t"
git push "https://nkangidisan:!TOKEN!@github.com/nkangidisan/iwd-experiments-5-12.git" main >> "%LOG%" 2>&1
set "TOKEN="

echo ================= Deploying the website =================
if exist "%W%\web" rmdir /s /q "%W%\web"
robocopy "%APP%frontend" "%W%\web" /E /XD node_modules dist /XF .env >nul
cd /d "%W%\web"
call npx --yes vercel@latest link --yes --project insightlab-web --global-config %CFG% >> "%LOG%" 2>&1
call npx --yes vercel@latest deploy --prod --yes --build-env VITE_API_URL=%API%/api --global-config %CFG% > "%W%\web_deploy.txt" 2>&1
type "%W%\web_deploy.txt" >> "%LOG%"
set "WEB="
for /f "tokens=3" %%a in ('findstr /c:"Aliased" "%W%\web_deploy.txt"') do set "WEB=%%a"
echo Website: !WEB! >> "%LOG%"
if "!WEB!"=="" (echo Website deploy did not finish. & goto fail)

echo ================= Allowing the website in the API =================
cd /d "%W%\api"
call npx --yes vercel@latest env rm FRONTEND_ORIGIN production --yes --global-config %CFG% >> "%LOG%" 2>&1
<nul set /p "=!WEB!,http://localhost:5174" > "%W%\o.txt"
call npx --yes vercel@latest env add FRONTEND_ORIGIN production --global-config %CFG% < "%W%\o.txt" >> "%LOG%" 2>&1
del "%W%\o.txt"
call npx --yes vercel@latest deploy --prod --yes --global-config %CFG% >> "%LOG%" 2>&1

echo FINISH_DONE !WEB! >> "%LOG%"
echo.
echo All done.
echo   Website : !WEB!
echo   API     : %API%/api/health
echo   Code    : https://github.com/nkangidisan/iwd-experiments-5-12
pause
exit /b 0

:fail
echo FINISH_FAILED >> "%LOG%"
echo Something failed. Details are in publish_log.txt
pause
exit /b 1
