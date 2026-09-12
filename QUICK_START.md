# 🚀 QUICK START GUIDE

## Step 1: Install Missing Dependencies
Open Command Prompt in the project folder and run:
```cmd
npm install react-is
```

Wait for it to complete. You should see:
```
added 1 package, and audited 761 packages
```

## Step 2: Setup Database
After npm install finishes, run:
```cmd
npx prisma db push
```

You'll be asked to confirm:
```
Prisma will create the SQLite database file if it doesn't exist: prisma/dev.db

? Do you want to continue? (Y/n)
```

**Type: Y and press Enter**

## Step 3: Clear Cache & Restart Dev Server
Press Ctrl+C to stop the dev server, then run:
```cmd
npm run dev
```

## Step 4: Upload Your Trades
1. Open http://localhost:3000 in your browser
2. Click the "UPLOAD" tab in the navigation
3. Select your `qx_1788037152.csv` file and upload it
4. View your trades in JOURNAL, ANALYTICS, or HOME

---

## 🔧 Troubleshooting

### Issue: "react-is module not found"
**Solution:**
```cmd
npm install react-is
```

### Issue: "Database not found" or "dev.db doesn't exist"
**Solution:**
```cmd
npx prisma db push
```

### Issue: Port 3000 already in use
**Solution:**
```cmd
npm run dev -- -p 3001
```
Then open http://localhost:3001

### Issue: Corrupted database
**Solution:**
```cmd
npx prisma migrate reset
```

### Issue: "EACCES" or permission errors
**Solution:**
```cmd
npm cache clean --force
npm install
```

---

## ✅ Checklist

- [ ] Ran `npm install react-is`
- [ ] Ran `npx prisma db push` and chose "Y"
- [ ] Restarted dev server with `npm run dev`
- [ ] Opened http://localhost:3000
- [ ] Uploaded CSV file
- [ ] Viewed trades in dashboard

---

## 📋 Project Commands

| Command | Purpose |
|---------|---------|
| `npm run dev` | Start development server |
| `npm run build` | Build for production |
| `npm start` | Start production server |
| `npm run lint` | Run linter |
| `npx prisma db push` | Initialize/update database |
| `npx prisma studio` | Open Prisma database viewer |

---

## 📞 Need Help?

If you encounter issues:
1. Check the console error message carefully
2. Try running the command from the troubleshooting section
3. Delete `node_modules` and `.next` folders, then run `npm install` again
4. Make sure you're in the correct directory: `c:\Users\AJxTECH\Desktop\fyp\quotexjournal`

---

**Happy Trading! 📊**
