@echo off
echo Installing Bun package manager...
echo Bun is faster and more reliable than npm on Windows.
echo.
powershell -c "irm bun.sh/install.ps1|iex"
echo.
echo Bun installed! Close this window and open a NEW terminal.
echo Then run: bun install
pause
