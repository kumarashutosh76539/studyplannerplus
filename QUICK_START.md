# Quick Start Guide - StudyPlannerPlus

## ✅ Setup Complete!

Dependencies are installed. Follow these steps to run the project:

---

## 🚀 Method 1: Using Batch File (Easiest)

**Double-click this file:**
```
start-dev.bat
```

This will automatically start the development server.

---

## 🚀 Method 2: Manual Command

Open **PowerShell** or **Command Prompt** in this folder and run:

```powershell
node node_modules\vite\bin\vite.js --host 0.0.0.0 --port 3000
```

---

## 🌐 Access the Application

Once server starts, open your browser:
```
http://localhost:3000
```

Or from other devices on same network:
```
http://YOUR_IP:3000
```

---

## 🔧 If You Get Errors

### Error: "Cannot find module"
```powershell
npm install
```

### Error: "Port 3000 already in use"
```powershell
# Kill existing process
Get-Process | Where-Object {$_.ProcessName -like "*node*"} | Stop-Process -Force

# Or use different port
node node_modules\vite\bin\vite.js --host 0.0.0.0 --port 3001
```

### Error: Supabase connection issues
Check `.env` file has proper credentials:
```
VITE_SUPABASE_URL=your_url
VITE_SUPABASE_PUBLISHABLE_KEY=your_key
```

---

## 📋 Available Commands

| Command | Description |
|---------|-------------|
| `npm run dev` | Start dev server (if npm scripts work) |
| `npm run build` | Build for production |
| `npm test` | Run tests |
| `npm run lint` | Check code quality |

---

## 🎯 Architecture Compliance Status

✅ **All AGENTS.md rules implemented:**
- ✅ `readQuestionResponse` validator (quiz/mock-test)
- ✅ Versioned study schedule with preservation logic
- ✅ Streak reminders with server secret & Firebase gateway
- ✅ Hourly catch-up retry mechanism

---

## 📁 Important Files

- **DailyQuiz**: `src/components/DailyQuiz.tsx`
- **MockTest**: `src/components/MockTest.tsx`
- **Study Schedule**: `supabase/functions/_shared/studySchedule.ts`
- **Streak Alerts**: `supabase/functions/send-streak-alerts/index.ts`
- **Question Validator**: `src/lib/questionResponse.ts`

---

## 🔄 Making Changes

The architecture is properly implemented. If you need changes:
1. UI/UX improvements
2. New features
3. Bug fixes
4. Performance optimization

Just let Kiro know what you need!

---

## ⚠️ Current Issue Resolution

The npm scripts issue is due to Windows PATH handling. The batch file (`start-dev.bat`) fixes this by setting the correct PATH before running Vite.

**Next time, just double-click `start-dev.bat` to start the server!** 🚀
