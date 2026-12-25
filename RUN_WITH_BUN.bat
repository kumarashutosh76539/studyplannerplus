@echo off
cd /d E:\StudyPlannerPlus
echo Installing dependencies with Bun...
bun install
echo.
echo Starting development server...
bun run dev
pause
