# ChatNova (React Version)

Original ChatNova app (plain HTML/CSS/JS + Express + Socket.IO) ko **same design aur same functionality** ke saath **React (Vite)** frontend me convert kiya gaya hai. Backend (Express + Socket.IO) wahi ka wahi hai — sirf frontend React components me tod diya gaya hai.

## Project Structure
```
chatnova-react/
├── server.js              # Express + Socket.IO backend (same logic as original)
├── tunnel.js               # ngrok tunnel script (optional, public URL ke liye)
├── package.json            # backend dependencies
└── client/                 # React (Vite) frontend
    ├── index.html
    ├── vite.config.js
    ├── package.json
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── index.css
        ├── utils.js
        └── components/
            ├── Landing.jsx      # Create/Join room screen
            ├── ChatRoom.jsx     # Main chat layout
            ├── Sidebar.jsx      # Room info + members list
            ├── MessageList.jsx  # Chat messages + date dividers
            ├── InputBar.jsx     # Message input + emoji picker
            └── Toast.jsx        # Toast notifications
```

## Setup Commands

### 1. Backend dependencies install karein
```bash
npm install
```

### 2. Frontend (client) dependencies install karein
```bash
cd client
npm install
cd ..
```

Ya dono ek saath:
```bash
npm run install:all
```

## Development mode (2 terminals)

**Terminal 1 — Backend (Express + Socket.IO) start karein:**
```bash
npm run dev
```
Yeh `http://localhost:3000` par chalega.

**Terminal 2 — React dev server start karein:**
```bash
npm run client:dev
```
Yeh `http://localhost:5173` par chalega aur `/socket.io` requests automatically backend (port 3000) ko proxy ho jayengi (vite.config.js me configured hai).

Browser me **http://localhost:5173** kholein.

## Production mode (single command / single server)

**1. React app build karein:**
```bash
npm run build
```
Isse `client/dist` folder ban jayega.

**2. Server start karein:**
```bash
npm start
```

Ab poora app **http://localhost:3000** par milega — backend hi React ka build serve karega (koi alag frontend server nahi chahiye).

## Public URL ke liye (ngrok tunnel)
```bash
npm run tunnel
```
(Optional: `NGROK_AUTHTOKEN=<your_token>` env variable set karke authenticated tunnel bhi use kar sakte hain — dashboard.ngrok.com se free token milta hai.)

## Kya same rakha gaya hai
- Same UI/UX, same colors, same animations, same layout (CSS hoobahoo copy kiya gaya hai)
- Create Room / Join Room (with password)
- Real-time messaging via Socket.IO
- Typing indicator
- Reply to message
- Emoji picker
- Online members list + copy Room ID
- Mobile responsive sidebar toggle
- Toast notifications

## Kya change hua hai (sirf architecture, functionality same)
- Frontend ab single `index.html` + inline `<script>` ki jagah proper **React components** (JSX) me organized hai
- State management ab React `useState`/`useEffect` hooks se ho raha hai (pehle raw DOM manipulation + global variables the)
- Socket.IO client ab `socket.io-client` npm package se import hota hai
