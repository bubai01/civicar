# 🏙️ CivicAR — Complete Deployment Guide
### Step-by-step for complete beginners — no coding knowledge needed!

---

## 📁 YOUR PROJECT FILES

After following this guide, your folder will look like this:
```
civicAR/
  ├── public/
  │     └── index.html        ← Your app's front-end (the website people see)
  ├── uploads/                ← Where photos get stored
  ├── server.js               ← The backend brain of your app
  ├── package.json            ← List of tools the app needs
  ├── .env.example            ← Template for your secret keys
  ├── .env                    ← Your actual secret keys (you create this)
  └── civicAR.db              ← Your database (auto-created when you run the app)
```

---

## STEP 1 — Install Node.js on your computer

Node.js is the engine that runs your backend. Think of it like installing a new program.

1. Open your browser and go to: **https://nodejs.org**
2. Click the big green button that says **"LTS"** (the stable version)
3. Download and run the installer
4. Click **Next → Next → Install → Finish**
5. To check it worked, open **Terminal** (Mac/Linux) or **Command Prompt** (Windows):
   - Mac: Press `Cmd + Space`, type `Terminal`, press Enter
   - Windows: Press `Windows key`, type `cmd`, press Enter
6. Type this and press Enter:
   ```
   node --version
   ```
   You should see something like `v20.11.0` — that means it worked! ✅

---

## STEP 2 — Get your Anthropic API Key (for the chatbot)

The chatbot uses Claude AI. You need a key to use it.

1. Go to: **https://console.anthropic.com**
2. Create a free account or log in
3. Click **"API Keys"** in the left sidebar
4. Click **"Create Key"**
5. Give it a name like `CivicAR`
6. **COPY the key** — it looks like `sk-ant-api03-...`
   ⚠️ Important: You only see this key ONCE! Copy it now and save it somewhere safe.

---

## STEP 3 — Set up your project folder

1. Create a new folder on your computer called `civicAR`
   - You can put it anywhere, like your Desktop or Documents

2. Copy these files into that folder:
   - `server.js`
   - `package.json`
   - `.env.example`
   - `.gitignore`
   - The `public/` folder (which contains `index.html`)
   - The `uploads/` folder (keep it empty for now)

3. Create a new file called `.env` inside the `civicAR` folder
   - Open Notepad (Windows) or TextEdit (Mac)
   - Type exactly this:
     ```
     ANTHROPIC_API_KEY=sk-ant-YOUR_ACTUAL_KEY_HERE
     PORT=3000
     ```
   - Replace `sk-ant-YOUR_ACTUAL_KEY_HERE` with the key you copied in Step 2
   - Save the file as `.env` (not `.env.txt` — make sure no `.txt` extension!)

---

## STEP 4 — Install the app's dependencies

Your app needs some helper packages (like multer for file uploads, express for the server, etc.)

1. Open Terminal / Command Prompt
2. Navigate to your civicAR folder:
   ```
   cd Desktop/civicAR
   ```
   (If your folder is elsewhere, adjust the path. Example: `cd Documents/civicAR`)

3. Run this command to install everything:
   ```
   npm install
   ```
4. Wait for it to finish (might take 30-60 seconds). You'll see a `node_modules` folder appear.
   ✅ Done when you see no red error messages!

---

## STEP 5 — Run the app locally (test on your own computer)

1. In Terminal, inside the `civicAR` folder, run:
   ```
   node server.js
   ```
2. You should see:
   ```
   ╔═══════════════════════════════════════╗
   ║  🏙️  CivicAR Server Running!           ║
   ║  http://localhost:3000                ║
   ╚═══════════════════════════════════════╝
   ```
3. Open your browser and go to: **http://localhost:3000**
4. Your CivicAR app should be running! 🎉

To stop the server: Press `Ctrl + C` in the terminal.

---

## STEP 6 — Deploy to the Internet (using Render — FREE)

Render is a free hosting service. Your app will get a public URL anyone can visit.

### 6a — Put your code on GitHub

1. Go to **https://github.com** and create a free account
2. Click the **"+"** button (top right) → **"New repository"**
3. Name it `civicAR`, make it **Private**, click **Create repository**
4. Now upload your files:
   - Click **"uploading an existing file"** link on the page
   - Drag and drop ALL your files (server.js, package.json, public/ folder, etc.)
   - ⚠️ Do NOT upload: `.env` file, `node_modules/` folder, `civicAR.db`
   - Click **"Commit changes"**

### 6b — Deploy on Render

1. Go to **https://render.com** and sign up (free)
2. Click **"New +"** → **"Web Service"**
3. Click **"Connect a repository"** → connect your GitHub account
4. Choose your `civicAR` repository
5. Fill in the settings:
   - **Name:** `civicAR` (or anything you like)
   - **Region:** Choose closest to India (e.g., Singapore)
   - **Branch:** `main`
   - **Build Command:** `npm install`
   - **Start Command:** `node server.js`
   - **Plan:** Free
6. Scroll down to **"Environment Variables"**
   - Click **"Add Environment Variable"**
   - Key: `ANTHROPIC_API_KEY` → Value: your API key (from Step 2)
   - Click Add another:
   - Key: `PORT` → Value: `3000`
7. Click **"Create Web Service"**
8. Wait 2-3 minutes while it deploys
9. You'll get a URL like: `https://civicAR.onrender.com` 🎉

---

## STEP 7 — What the app does (features overview)

| Tab | What it does |
|-----|-------------|
| 🏠 Dashboard | Live stats, map, recent complaints feed |
| 📋 Report | Submit a new civic complaint with photos |
| 📍 My Issues | Track your submitted complaints by status |
| 🏗️ Projects | View ongoing city improvement projects |
| 🚨 Helplines | Emergency numbers with one-tap calling |
| 🤖 Chatbot | AI assistant powered by Claude |

---

## STEP 8 — Database (SQLite)

Your app uses **SQLite** — a simple database stored as a single file `civicAR.db`.
- It is created **automatically** the first time you run the server
- It stores all complaints, chat logs, and stats
- No separate database setup needed! 

**Tables created automatically:**
- `complaints` — all reported civic issues
- `chat_logs` — chatbot conversation history
- `stats` — dashboard statistics

---

## STEP 9 — API Endpoints (for reference)

If you want to extend the app later, here are the backend routes:

| Method | URL | What it does |
|--------|-----|-------------|
| GET | `/api/stats` | Get dashboard numbers |
| POST | `/api/complaints` | Submit new complaint |
| GET | `/api/complaints` | List all complaints |
| GET | `/api/complaints/:ticket` | Get one complaint by ticket number |
| PATCH | `/api/complaints/:ticket/status` | Update complaint status |
| POST | `/api/upload` | Upload photos |
| POST | `/api/chat` | Send message to chatbot |
| GET | `/api/feed` | Get live feed data |

---

## ❓ Troubleshooting

**Problem:** `node: command not found`
→ Node.js didn't install correctly. Redo Step 1.

**Problem:** `Cannot find module 'express'`
→ Run `npm install` again from inside the civicAR folder.

**Problem:** Chatbot says "having trouble connecting"
→ Check your `.env` file. Make sure `ANTHROPIC_API_KEY=` has your real key.

**Problem:** Port 3000 already in use
→ Change `PORT=3001` in your `.env` file.

**Problem:** App works locally but not on Render
→ Make sure you added `ANTHROPIC_API_KEY` in Render's Environment Variables.

---

## 💡 Tips

- **Always keep your `.env` file secret** — never share it or upload it to GitHub
- **Free Render apps** spin down after 15 mins of inactivity — first load may be slow
- **Upgrade to Render paid** (~$7/month) for always-on performance
- **Backup your database** regularly by downloading `civicAR.db`

---

*CivicAR — Empowering citizens to build better cities 🏙️*
