# 🕹️ Mamz Arcade

A real-time multiplayer party game hub — play games together instantly in the browser.

**Creator:** Mamz  
**Telegram:** [t.me/Mamad_shirali](https://t.me/Mamad_shirali)

---

## 🎮 Games

| Game | Status | Players |
|------|--------|---------|
| 🎨 Scribble (Draw & Guess) | ✅ Available | 2–8 |
| 🃏 UNO | 🔜 Coming Soon | — |
| 🕵️ Mafia / Werewolf | 🔜 Coming Soon | — |
| 🐍 Snake Battle | 🔜 Coming Soon | — |
| 🎲 Ludo Mini | 🔜 Coming Soon | — |

---

## 🚀 Quick Start

### 1. Clone & Install

```bash
git clone <repo>

# Server
cd server
npm install

# Client
cd ../client
npm install
```

### 2. Configure Environment

```bash
# server/.env
PORT=3001
CLIENT_URL=http://localhost:3000

# client/.env.local
NEXT_PUBLIC_SERVER_URL=http://localhost:3001
```

### 3. Run

```bash
# Terminal 1 — Server
cd server
npm run dev

# Terminal 2 — Client
cd client
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## 📁 Project Structure

```
mamz-arcade/
├── server/                  # Node.js + Socket.IO backend
│   └── src/
│       ├── index.js         # Main server + socket events
│       ├── games/
│       │   └── ScribbleGame.js   # Scribble game logic
│       └── utils/
│           └── RoomManager.js    # Room state management
│
├── client/                  # Next.js 14 frontend
│   └── src/
│       ├── app/
│       │   ├── page.tsx         # Landing / lobby
│       │   ├── room/[roomId]/   # Room waiting area
│       │   └── game/            # Game view (Scribble)
│       ├── hooks/
│       │   └── useSocket.ts     # Socket.IO hook
│       ├── lib/
│       │   └── socket.ts        # Socket singleton
│       └── store/
│           └── gameStore.ts     # Zustand global state
│
└── games/                   # Game stub folders (future)
    ├── uno/
    ├── mafia/
    ├── snake/
    └── ludo/
```

---

## ☁️ Deployment

### Frontend → Vercel

```bash
cd client
vercel deploy
# Set env: NEXT_PUBLIC_SERVER_URL=https://your-backend.up.railway.app
```

### Backend → Railway / Render / Fly.io

```bash
cd server
# Railway: railway up
# Render: connect GitHub repo, set start command: node src/index.js
# Set env: CLIENT_URL=https://your-frontend.vercel.app
```

---

## 🛠 Tech Stack

- **Frontend:** Next.js 14, TailwindCSS, Framer Motion, Zustand
- **Backend:** Node.js, Express, Socket.IO
- **Real-time:** Socket.IO (WebSockets)

---

## ✨ Features

- 🔴 Real-time multiplayer (Socket.IO)
- 🏠 Room creation & joining via shareable link/code
- 👑 Host system with game controls
- 💬 Live chat with emoji support
- 🎨 Full Scribble game (draw, guess, rounds, scoring, timer)
- 🔄 Dynamic game switching
- 📱 Responsive arcade UI (dark neon theme)
- ♻️ Auto-reconnection support

---

*Mamz Arcade — Built by Mamz | [t.me/Mamad_shirali](https://t.me/Mamad_shirali)*
# Mamz-arcade
# Mamz-arcade
# Mamz-arcade
