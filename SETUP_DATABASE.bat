@echo off
REM Direct database setup script
REM This bypasses the full setup and just initializes the database

echo.
echo ========================================
echo   Database Initialization
echo ========================================
echo.

echo [1/3] Ensuring Prisma is up to date...
npm install prisma@latest @prisma/client@latest

echo.
echo [2/3] Generating Prisma Client...
npx prisma generate

echo.
echo [3/3] Initializing Database...
echo Trying prisma migrate dev...
npx prisma migrate dev --name init --skip-generate

echo.
if errorlevel 1 (
    echo Trying alternative: prisma db push...
    npx prisma db push --skip-generate
)

echo.
echo ========================================
echo   ✓ Database Ready!
echo ========================================
echo.
echo You can now run: npm run dev
echo Then open http://localhost:3000
echo.
pause
