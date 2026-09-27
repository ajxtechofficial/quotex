@echo off
setlocal

echo Generating Prisma Client...
call npx prisma generate
if errorlevel 1 exit /b 1

echo Applying PostgreSQL Prisma migrations...
call npx prisma migrate deploy
if errorlevel 1 exit /b 1

echo Database setup complete.
