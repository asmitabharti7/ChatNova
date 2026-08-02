const express = require('express');
const http    = require('http');
const { Server } = require('socket.io');
const path    = require('path');

const app    = express();
const server = http.createServer(app);
const io     = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] },
  maxHttpBufferSize: 12 * 1024 * 1024, // allow image/video/audio/document attachments (~12MB)
});

const PORT = process.env.PORT || 3000;

// ── Static files (React production build) ─────────
app.use(express.static(path.join(__dirname, 'client', 'dist')));

// ── In-memory store ───────────────────────────────
// rooms[roomId] = { name, password, messages[], users{ socketId: {name,color,clientId} },
//                    pending{ clientId: { name, color, timeout } } }
const rooms   = {};
const users   = {};   // { socketId: { name, room, color, clientId } }

const COLORS = [
  '#f472b6','#a78bfa','#34d399','#60a5fa',
  '#fb923c','#f87171','#4ade80','#38bdf8',
];
let colorIdx = 0;
function nextColor() { return COLORS[colorIdx++ % COLORS.length]; }

// How long we hold a seat for someone who disconnects (network blip,
// backgrounded mobile tab, etc) before really announcing they left.
// Reconnecting within this window is silent — no "joined"/"left" spam,
// no member-list flicker.
const RECONNECT_GRACE_MS = 20000; // pehle 15000 tha
// ── Socket events ─────────────────────────────────
io.on('connection', (socket) => {
  console.log('🔌 connected:', socket.id);

  // ── create room ──
  socket.on('create_room', ({ roomName, password, userName, clientId }, cb) => {
    const roomId = Math.random().toString(36).slice(2, 8).toUpperCase();
    rooms[roomId] = {
      name: roomName || `Room ${roomId}`,
      password: password || '',
      messages: [],
      users: {},
      pending: {},
      createdAt: Date.now(),
    };
    const color = nextColor();
    rooms[roomId].users[socket.id] = { name: userName, color, clientId };
    users[socket.id] = { name: userName, room: roomId, color, clientId };
    socket.join(roomId);
    cb({ ok: true, roomId, roomName: rooms[roomId].name });
    io.to(roomId).emit('user_list', Object.values(rooms[roomId].users));
    socket.to(roomId).emit('system_msg', `${userName} created the room`);
    console.log(`Room ${roomId} created by ${userName}`);
  });

  // ── join room (also used silently for reconnects) ──
  socket.on('join_room', ({ roomId, password, userName, clientId }, cb) => {
    const r = rooms[roomId];
    if (!r)                         return cb({ ok: false, error: 'Room not found' });
    if (r.password && r.password !== password)
                                    return cb({ ok: false, error: 'Wrong password' });

    // Reconnect: same browser tab (clientId) rejoining within the
    // grace window — restore silently, keep their color, no system
    // message, and (this is the point) NEVER re-send chat history.
    const pending = clientId && r.pending[clientId];
    if (pending) {
      clearTimeout(pending.timeout);
      delete r.pending[clientId];
      r.users[socket.id] = { name: userName, color: pending.color, clientId };
      users[socket.id]   = { name: userName, room: roomId, color: pending.color, clientId };
      socket.join(roomId);
      cb({ ok: true, roomName: r.name });
      io.to(roomId).emit('user_list', Object.values(r.users));
      console.log(`${userName} reconnected to room ${roomId}`);
      return;
    }

    // Genuine fresh join — brand-new participant. They only ever see
    // messages sent from this point onward; no history is sent.
    const color = nextColor();
    r.users[socket.id] = { name: userName, color, clientId };
    users[socket.id]   = { name: userName, room: roomId, color, clientId };
    socket.join(roomId);
    cb({ ok: true, roomName: r.name });
    io.to(roomId).emit('user_list', Object.values(r.users));
    socket.to(roomId).emit('system_msg', `${userName} joined`);
    console.log(`${userName} joined room ${roomId}`);
  });

  // ── send message ──
  socket.on('message', ({ text, replyTo, attachment }) => {
    const u = users[socket.id];
    if (!u) return;
    if (!text && !attachment) return;
    const msg = {
      id:         Date.now() + '-' + socket.id,
      userId:     socket.id,
      name:       u.name,
      color:      u.color,
      text:       (text || '').slice(0, 1000),
      replyTo:    replyTo || null,
      attachment: attachment || null,
      time:       new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      ts:         Date.now(),
    };
    rooms[u.room]?.messages.push(msg);
    if (rooms[u.room]?.messages.length > 200)
      rooms[u.room].messages = rooms[u.room].messages.slice(-200);
    io.to(u.room).emit('message', msg);
  });

  // ── typing ──
  socket.on('typing', (isTyping) => {
    const u = users[socket.id];
    if (!u) return;
    socket.to(u.room).emit('typing', { name: u.name, isTyping });
  });

  // ── disconnect ──
  socket.on('disconnect', () => {
    const u = users[socket.id];
    if (!u) return;
    const r = rooms[u.room];
    if (r) {
      delete r.users[socket.id];
      io.to(u.room).emit('user_list', Object.values(r.users));

      if (u.clientId) {
        // Hold their seat quietly — if they reconnect (refresh, tab
        // switch, brief network drop) within the grace window, join_room
        // above restores them with no "left"/"joined" messages at all.
        r.pending[u.clientId] = {
          name: u.name,
          color: u.color,
          timeout: setTimeout(() => {
            delete r.pending[u.clientId];
            io.to(u.room).emit('system_msg', `${u.name} left`);
          }, RECONNECT_GRACE_MS),
        };
      } else {
        socket.to(u.room).emit('system_msg', `${u.name} left`);
      }

      // clean empty rooms after 30 min
      if (Object.keys(r.users).length === 0) {
        setTimeout(() => {
          if (rooms[u.room] && Object.keys(rooms[u.room].users).length === 0)
            delete rooms[u.room];
        }, 30 * 60 * 1000);
      }
    }
    delete users[socket.id];
    console.log('❌ disconnected:', u.name);
  });
});

// ── SPA fallback (React Router-less, single page) ──
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'client', 'dist', 'index.html'));
});

// ── Start ─────────────────────────────────────────
server.listen(PORT, () => {
  console.log(`\n✅  ChatNova (React) running → http://localhost:${PORT}`);
  console.log('💡  To expose publicly, run:  node tunnel.js\n');
});