@echo off
echo ========================================
echo   StudyPlannerPlus - Vercel Deployment
echo ========================================
echo.
echo Step 1: Login to Vercel
echo This will open your browser...
echo.
vercel login
echo.
echo.
echo Step 2: Deploy Project
echo.
cd /d E:\StudyPlannerPlus
vercel
echo.
echo ========================================
echo   Deployment Complete!
echo ========================================
echo.
echo Your app is now live on Vercel!
echo Check the URL above.
echo.
echo IMPORTANT: Don't forget to add environment variables!
echo See VERCEL_DEPLOY_STEPS.md for details.
echo.
pause
