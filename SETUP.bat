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

echo [1/5] Installing compatible Prisma version...
call npm install prisma@6.19.0 @prisma/client@6.19.0
if !errorlevel! neq 0 (
    echo WARNING: Prisma update failed, continuing anyway...
)

echo.
echo [2/5] Installing missing dependencies...
call npm install react-is --save
if !errorlevel! neq 0 (
    echo.
    echo ERROR: Failed to install react-is
    echo Please try running this command manually:
    echo   npm install react-is
    echo.
    pause
    exit /b 1
)

echo.
echo [3/5] Generating Prisma Client...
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
echo [4/5] Setting up database...
call npx prisma migrate dev --name init --skip-generate
if !errorlevel! neq 0 (
    echo.
    echo WARNING: Database migration had issues. Trying db push...
    call npx prisma db push --skip-generate
    if !errorlevel! neq 0 (
        echo ERROR: Failed to setup database
        echo Please try running this command manually:
        echo   npx prisma migrate dev --name init
        echo Or:
        echo   npx prisma db push
        echo.
        pause
        exit /b 1
    )
)

echo.
echo [5/5] Clearing cache...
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

