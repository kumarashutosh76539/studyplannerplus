@echo off
cd /d E:\StudyPlannerPlus
set PATH=%CD%\node_modules\.bin;%PATH%
echo Starting Vite development server...
node node_modules\vite\bin\vite.js --host 0.0.0.0 --port 3000
pause
