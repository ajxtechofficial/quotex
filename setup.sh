#!/bin/bash

echo ""
echo "========================================"
echo "  TradeQuest Setup Script"
echo "========================================"
echo ""

echo "[1/4] Installing dependencies..."
npm install
if [ $? -ne 0 ]; then
    echo "ERROR: Failed to install dependencies"
    exit 1
fi

echo ""
echo "[2/4] Generating Prisma Client..."
npx prisma generate
if [ $? -ne 0 ]; then
    echo "ERROR: Failed to generate Prisma Client"
    exit 1
fi

echo ""
echo "[3/4] Applying PostgreSQL migrations..."
npx prisma migrate deploy
if [ $? -ne 0 ]; then
    echo "ERROR: Failed to apply PostgreSQL migrations"
    exit 1
fi

echo ""
echo "[4/4] Cleaning build cache..."
rm -rf .next .turbo

echo ""
echo "========================================"
echo "  ✓ Setup Complete!"
echo "========================================"
echo ""
echo "To start the development server, run:"
echo "  npm run dev"
echo ""
echo "Then open http://localhost:3000 in your browser"
echo ""
