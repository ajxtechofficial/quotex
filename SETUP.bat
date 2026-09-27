@echo off
setlocal enabledelayedexpansion

echo.
echo ========================================
echo   TradeQuest Full Setup
echo ========================================
echo.

REM Check if npm is available
where npm >nul 2>nul
if %errorlevel% neq 0 (
    echo ERROR: npm is not installed or not in PATH
    echo Please install Node.js from https://nodejs.org/
    pause
    exit /b 1
)

echo [1/4] Installing dependencies...
call npm install
if !errorlevel! neq 0 (
    echo.
    echo ERROR: Failed to install dependencies
    pause
    exit /b 1
)

echo.
echo [2/4] Generating Prisma Client...
call npx prisma generate
if !errorlevel! neq 0 (
    echo.
    echo ERROR: Prisma Client generation failed.
    echo Close any running dev server, then run:
    echo   npm install
    echo   npx prisma generate
    pause
    exit /b 1
)

echo.
echo [3/4] Applying PostgreSQL migrations...
call npx prisma migrate deploy
if !errorlevel! neq 0 (
    echo.
    echo ERROR: Failed to apply PostgreSQL migrations
    pause
    exit /b 1
)

echo.
echo [4/4] Clearing cache...
if exist ".next" rmdir /s /q ".next" 2>nul
if exist ".turbo" rmdir /s /q ".turbo" 2>nul

echo.
echo ========================================
echo   ✓ Setup Complete!
echo ========================================
echo.
echo Next steps:
echo   1. Press Enter to start the dev server
echo   2. Open http://localhost:3000 in your browser
echo   3. Upload your Quotex CSV file
echo.
pause

echo.
echo Starting dev server...
call npm run dev

pause
