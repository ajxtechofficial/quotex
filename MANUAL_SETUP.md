# 🔧 Manual Database Setup Guide

If the automated setup didn't work, follow these steps manually:

## Step 1: Open Command Prompt

Navigate to your project folder:
```cmd
cd c:\Users\AJxTECH\Desktop\fyp\quotexjournal
```

---

## Step 2: Update Prisma (If Needed)

Run this to ensure you have the latest Prisma:
```cmd
npm install prisma@latest @prisma/client@latest
```

Wait for it to complete.

---

## Step 3: Generate Prisma Client

```cmd
npx prisma generate
```

---

## Step 4: Initialize the Database

Try this command first:
```cmd
npx prisma migrate dev --name init --skip-generate
```

If that doesn't work, try this alternative:
```cmd
npx prisma db push --skip-generate
```

**When prompted, choose "Y" to continue.**

You should see:
```
✓ Database created at ./prisma/dev.db
✓ Migrations applied
```

---

## Step 5: Start the Development Server

```cmd
npm run dev
```

You should see:
```
▲ Next.js 16.3.3
- Local:         http://localhost:3000
✓ Ready in 2.3s
```

---

## Step 6: Open Your Browser

Navigate to: **http://localhost:3000**

---

## ✅ Success Signs

You should see:
- ✅ TradeQuest logo and navigation
- ✅ "TRADE. TRACK. IMPROVE." hero section
- ✅ Four navigation tabs: HOME, JOURNAL, ANALYTICS, UPLOAD
- ✅ No error messages in the browser console

---

## 🆘 If You Get Errors

### Error: "No command registered for `migrate`"
Try this instead:
```cmd
npx prisma db push
```

### Error: "Cannot find module"
Run this:
```cmd
npm install
```

### Error: "EACCES: permission denied"
Try with administrator rights (right-click Command Prompt → Run as administrator)

### Error: "Database is locked"
Delete `prisma/dev.db` and try again:
```cmd
del prisma\dev.db
npx prisma db push
```

---

## 📝 TL;DR - Copy & Paste These Commands

```cmd
cd c:\Users\AJxTECH\Desktop\fyp\quotexjournal
npm install prisma@latest @prisma/client@latest
npx prisma generate
npx prisma migrate dev --name init --skip-generate
npm run dev
```

Then open http://localhost:3000

---

**Need more help? See GET_STARTED.md or QUICK_START.md**
