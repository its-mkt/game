@echo off
cd /d "%~dp0"
echo http://localhost:8000/  (close this window to stop)
npx -y http-server . -p 8000 -c-1 -o /index.html
pause
