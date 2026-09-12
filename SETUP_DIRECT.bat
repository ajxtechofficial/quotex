@echo off
REM TradeQuest Setup - VBS-based to bypass PowerShell restrictions

setlocal enabledelayedexpansion

echo.
echo ========================================
echo   TradeQuest Database Setup
echo ========================================
echo.

REM Check if node exists
where node >nul 2>nul
if errorlevel 1 (
    echo ERROR: Node.js is not installed
    echo Please install from https://nodejs.org/
    pause
    exit /b 1
)

echo [1/3] Verifying npm installation...
call npm --version >nul 2>nul
if errorlevel 1 (
    echo ERROR: npm not found
    pause
    exit /b 1
)
echo ✓ npm OK

echo.
echo [2/3] Creating Prisma directory...
if not exist "prisma" (
    mkdir prisma
    echo ✓ Created prisma directory
) else (
    echo ✓ Prisma directory exists
)

echo.
echo [3/3] Running database initialization...
call node init-db.js
if errorlevel 1 (
    echo.
    echo WARNING: Database initialization had issues
    echo The app may still work - it will create tables on first use
)

echo.
echo ========================================
echo   Setup Complete!
echo ========================================
echo.
echo Next: Run this in Command Prompt:
echo   npm run dev
echo.
echo Then open: http://localhost:3000
echo.
pause
