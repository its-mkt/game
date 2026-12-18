@echo off
cd /d "%~dp0"
echo http://localhost:8000/  (close this window to stop)
if not exist node_modules call yarn install
call yarn dev --open
pause
