# 🎯 QUICK FIX - Database Setup

The SETUP.bat script failed because Prisma needs to be updated. Here's the quick fix:

## Copy and paste these 4 commands in Command Prompt:

```cmd
npm install prisma@latest @prisma/client@latest
npx prisma generate
npx prisma db push
npm run dev
```

**Then open: http://localhost:3000**

---

## What to expect:

**Step 1 & 2:** Should take 10-15 seconds

**Step 3:** Will ask:
```
Prisma will create the SQLite database file if it doesn't exist: prisma/dev.db

? Do you want to continue? (Y/n)
```
→ Type: `Y` and press Enter

**Step 4:** Next.js starts with:
```
▲ Next.js 16.3.3
- Local:         http://localhost:3000
✓ Ready in 2.3s
```

---

## ✅ Done!

Your app is now running. Open http://localhost:3000 and:

1. Click **UPLOAD** tab
2. Select your CSV file
3. Upload it
4. View your trading analysis! 🚀

---

**Still stuck?** See `MANUAL_SETUP.md` for detailed troubleshooting.
