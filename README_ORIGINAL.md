# 💬 ChatNova — Real-time Chat App

Real-time multi-room chat using **Socket.IO + Express + Node.js + ngrok**
Beautiful dark UI — share with anyone anywhere via a public URL.

---

## 📁 Project Structure

```
chatapp/
├── server.js        ← Express + Socket.IO server
├── tunnel.js        ← ngrok tunnel script
├── package.json
└── public/
    └── index.html   ← Full chat UI (no build step needed!)
```

---

## 🚀 Setup (One Time)

### Step 1 — Install Node.js
Download from https://nodejs.org (LTS version)

### Step 2 — Install dependencies
```bash
cd chatapp
npm install
```

### Step 3 — Get free ngrok account
1. Go to → https://dashboard.ngrok.com/signup
2. Sign up (free)
3. Copy your **Authtoken** from the dashboard

---

## ▶️ Run Locally

```bash
npm start
```
Open → http://localhost:3000

---

## 🌐 Run with Public URL (ngrok)

```bash
# With your authtoken:
NGROK_AUTHTOKEN=your_token_here node tunnel.js

# On Windows CMD:
set NGROK_AUTHTOKEN=your_token_here && node tunnel.js

# On Windows PowerShell:
$env:NGROK_AUTHTOKEN="your_token_here"; node tunnel.js
```

You'll see:
```
╔══════════════════════════════════════════╗
║  🌐  ChatNova is LIVE on the internet!   ║
║  URL: https://xxxx.ngrok-free.app        ║
║  Share this link with anyone anywhere!   ║
╚══════════════════════════════════════════╝
```

Share that URL with friends — they can chat with you from anywhere! 🎉

---

## 💡 Features

- 🏠 **Create rooms** with optional password protection
- 🔑 **Join rooms** by 6-character room code
- 💬 **Real-time messaging** via WebSocket
- ↩️ **Reply to messages**
- ⌨️ **Typing indicators**
- 😊 **Emoji picker**
- 👥 **Live member list**
- 📋 **Copy & share room ID**
- 📜 **Message history** (last 60 messages on join)
- 📱 **Mobile responsive**
- 🌐 **Public URL** via ngrok

---

## 🔧 Customize

| Thing | Where |
|-------|-------|
| Port  | Change `PORT` in server.js or set env var `PORT=4000` |
| Colors| Edit CSS variables in index.html `:root` |
| Max messages | Change `200` in server.js |
| App name | Search "ChatNova" in both files |

---

## 📦 Dependencies

| Package | Purpose |
|---------|---------|
| `express` | HTTP server + static files |
| `socket.io` | Real-time WebSocket communication |
| `ngrok` | Public HTTPS tunnel |
| `nodemon` | Auto-restart on file change (dev) |
