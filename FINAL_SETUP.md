# 🚀 TRADEQUEST - FINAL SETUP GUIDE

## ⚡ QUICK START (5 Minutes)

### Step 1️⃣ - Open Command Prompt (NOT PowerShell!)

Press `Windows Key + R`, type `cmd` and press Enter.

Navigate to your project:
```cmd
cd c:\Users\AJxTECH\Desktop\fyp\quotexjournal
```

### Step 2️⃣ - Run Auto Setup

```cmd
node setup.js
```

You should see:
```
========================================
  🚀 TradeQuest Auto Setup
========================================

📁 Step 1: Setting up database directory...
   ✓ Created prisma directory

💾 Step 2: Creating database file...
   ✓ Created dev.db

... [more setup messages] ...

✅ Setup Complete!

🎉 Your TradeQuest app is ready!
```

### Step 3️⃣ - Start Development Server

```cmd
npm run dev
```

Wait for:
```
▲ Next.js 16.3.3
- Local:         http://localhost:3000
✓ Ready in 2.3s
```

### Step 4️⃣ - Open Your Browser

**http://localhost:3000**

---

## 🎉 Success!

You should see:
- ✅ "TRADE. TRACK. IMPROVE." hero section
- ✅ 4 navigation tabs: HOME, JOURNAL, ANALYTICS, UPLOAD
- ✅ No error messages
- ✅ Upload button ready for CSV

---

## 📤 Upload Your Quotex Trades

1. Click **"UPLOAD"** tab
2. Drag & drop your CSV file from Quotex (e.g., `qx_1788037152.csv`)
3. Click **"Upload Trades"** ✅
4. Navigate to:
   - **HOME** - Overview and statistics
   - **JOURNAL** - View all trades with filtering
   - **ANALYTICS** - Charts and performance analysis

---

## ⚙️ Alternative Setup Methods

### Method 2: Manual Command (If setup.js doesn't work)

```cmd
node init-db.js
npm run dev
```

### Method 3: Automatic Setup Batch File

Just double-click: **SETUP_DIRECT.bat**

---

## 🆘 Troubleshooting

### ❌ "PSSecurityException" Error
**Solution:** You're in PowerShell. Switch to Command Prompt (cmd.exe)

### ❌ "node: command not found"
**Solution:** Node.js not installed. Download from https://nodejs.org/

### ❌ "Cannot find module"
**Solution:** Run `npm install` first

### ❌ "Port 3000 already in use"
**Solution:** Use different port:
```cmd
npm run dev -- -p 3001
```
Then open http://localhost:3001

### ❌ Database errors
**Solution:** Delete the database and start fresh:
```cmd
del prisma\dev.db
node setup.js
npm run dev
```

---

## 📋 File Descriptions

| File | Purpose |
|------|---------|
| **setup.js** | Auto-setup script (recommended) |
| **init-db.js** | Direct database initialization |
| **SETUP_DIRECT.bat** | Batch file for auto-setup |
| **CMD_INSTRUCTIONS.md** | Detailed Command Prompt guide |
| **MANUAL_SETUP.md** | Step-by-step manual setup |

---

## ✅ Verification Checklist

After setup is complete:
- [ ] No error messages in terminal
- [ ] "Ready in" message from Next.js
- [ ] Browser opens to http://localhost:3000
- [ ] Can see TradeQuest UI
- [ ] All 4 tabs clickable
- [ ] UPLOAD tab shows file upload area

---

## 🎯 You're All Set!

Your professional trading journal is now running. 

**Start by uploading your Quotex CSV file and watch your trading stats come to life!**

📊 Happy Trading! 📈

---

**Questions?** Check:
- README.md - Full documentation
- MANUAL_SETUP.md - Detailed troubleshooting
- GET_STARTED.md - Complete overview
