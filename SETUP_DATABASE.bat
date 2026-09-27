@echo off
setlocal

echo Applying PostgreSQL Prisma migrations...
call node init-db.js
if errorlevel 1 (
    echo ERROR: PostgreSQL migration deployment failed.
    exit /b 1
)

echo Database setup complete.
