# ✅ TRADEQUEST - CRITICAL: Database Setup Fix

## 🔴 Problem Identified

Your PowerShell has an execution policy that's blocking npm/Node commands in the terminal.

## ✅ Solution: Use Command Prompt (CMD) Instead of PowerShell

**Follow these steps:**

### Step 1: Close your current terminal
Close the PowerShell window.

### Step 2: Open Command Prompt (NOT PowerShell)
Press `Windows Key + R`, type `cmd` and press Enter.

### Step 3: Navigate to your project
```cmd
cd c:\Users\AJxTECH\Desktop\fyp\quotexjournal
```

### Step 4: Run this command
```cmd
node init-db.js
```

You should see:
```
========================================
  TradeQuest Database Initialization
========================================

📁 Database path: ...prisma/dev.db
✓ Database file created
```

### Step 5: Start your dev server
```cmd
npm run dev
```

### Step 6: Open your browser
Go to: http://localhost:3000

---

## ✅ Alternative: Use SETUP_DIRECT.bat

Just double-click: **SETUP_DIRECT.bat**

This will run the database setup automatically without PowerShell issues.

---

## 📋 Verify It Worked

After running the commands, you should see:
- ✅ No error messages
- ✅ "Ready in Xs" message from Next.js
- ✅ Browser shows TradeQuest UI with 4 tabs
- ✅ UPLOAD tab is clickable and ready

---

## 🎯 Quick Checklist

- [ ] Closed PowerShell
- [ ] Opened Command Prompt (cmd.exe)
- [ ] Ran: `node init-db.js`
- [ ] Ran: `npm run dev`
- [ ] Opened http://localhost:3000
- [ ] See TradeQuest UI

---

**That's it! Your app is now ready to use.**

If you still have issues, see the detailed troubleshooting in **MANUAL_SETUP.md**
