# Vercel Login and Deploy Script
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  StudyPlannerPlus - Vercel Deployment" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

Write-Host "Step 1: Opening Vercel Login..." -ForegroundColor Yellow
Write-Host "A browser window will open for authentication." -ForegroundColor Yellow
Write-Host ""

# Start Vercel login
Start-Process "vercel" -ArgumentList "login" -NoNewWindow -Wait

Write-Host ""
Write-Host "Step 2: Deploying Project..." -ForegroundColor Yellow
Write-Host ""

# Change to project directory and deploy
Set-Location "E:\StudyPlannerPlus"
vercel

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "  Deployment Complete!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "IMPORTANT: Add environment variables on Vercel dashboard!" -ForegroundColor Red
Write-Host "See VERCEL_DEPLOY_STEPS.md for details." -ForegroundColor Yellow
Write-Host ""
