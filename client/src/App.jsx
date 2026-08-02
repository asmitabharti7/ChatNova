import { useCallback, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import Landing from './components/Landing.jsx';
import ChatRoom from './components/ChatRoom.jsx';
import Toast from './components/Toast.jsx';

let toastIdCounter = 0;

const SESSION_KEY = 'chatnova_session';
const CLIENT_ID_KEY = 'chatnova_client_id';
const msgsKey = (roomId) => `chatnova_msgs_${roomId}`;

function getClientId() {
  let id = sessionStorage.getItem(CLIENT_ID_KEY);
  if (!id) {
    id = (crypto.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`);
    sessionStorage.setItem(CLIENT_ID_KEY, id);
  }
  return id;
}

function readSession() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function readCachedMsgs(roomId) {
  try {
    const raw = sessionStorage.getItem(msgsKey(roomId));
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export default function App() {
  const socketRef = useRef(null);
  const typingTimerRef = useRef(null);

  // Lazy-init from any saved session so a refresh/tab-switch restores
  // the chat instantly, with no flash back to the landing screen.
  const initialSessionRef = useRef(readSession());
  const initialSession = initialSessionRef.current;

  const [screen, setScreen] = useState(initialSession ? 'app' : 'landing');
  const [myName, setMyName] = useState(initialSession?.name || '');
  const [myRoom, setMyRoom] = useState(initialSession?.roomId || '');
  const [roomName, setRoomName] = useState(initialSession?.roomName || '');
  const [mySocketId, setMySocketId] = useState('');

  const [items, setItems] = useState(() =>
    initialSession ? readCachedMsgs(initialSession.roomId) : []
  );
  const [members, setMembers] = useState([]);
  const [typingText, setTypingText] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const [toasts, setToasts] = useState([]);

  const showToast = useCallback((message) => {
    const id = ++toastIdCounter;
    setToasts((t) => [...t, { id, message }]);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((t) => t.filter((x) => x.id !== id));
  }, []);

  // ── Dynamic viewport height fix (mobile address bar / keyboard) ──
  useEffect(() => {
    function setAppHeight() {
      const h = window.visualViewport ? window.visualViewport.height : window.innerHeight;
      document.documentElement.style.setProperty('--app-height', `${h}px`);
    }
    setAppHeight();
    window.addEventListener('resize', setAppHeight);
    window.addEventListener('orientationchange', setAppHeight);
    window.visualViewport?.addEventListener('resize', setAppHeight);
    return () => {
      window.removeEventListener('resize', setAppHeight);
      window.removeEventListener('orientationchange', setAppHeight);
      window.visualViewport?.removeEventListener('resize', setAppHeight);
    };
  }, []);

  // ── Persist chat history for this room locally, so a refresh or a
  // dropped/backgrounded tab never loses what's on screen. This is
  // separate from server history, which we intentionally do NOT send
  // to fresh joiners (see server.js) — only the browser tab that was
  // actually part of the conversation keeps its own copy. ──
  useEffect(() => {
    if (!myRoom) return;
    try {
      sessionStorage.setItem(msgsKey(myRoom), JSON.stringify(items.slice(-150)));
    } catch {
      // storage full (large attachments) — safe to ignore, current
      // session still works, only cross-refresh cache is skipped
    }
  }, [items, myRoom]);

  function saveSession(session) {
    try {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    } catch {
      /* ignore */
    }
  }

  function clearSession(roomId) {
    sessionStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(CLIENT_ID_KEY);
    if (roomId) sessionStorage.removeItem(msgsKey(roomId));
  }

  function attachSocketListeners(socket) {
    socket.on('connect', () => {
      setMySocketId(socket.id);

      // Reconnect scenario (network drop, tab backgrounded then
      // resumed, etc). The server has no memory of this new socket
      // being in any room, so silently rejoin using the saved
      // session — no landing screen, no visible reset.
      const saved = readSession();
      if (saved) {
        socket.emit('join_room', { roomId: saved.roomId, password: saved.password || '', userName: saved.name, clientId: getClientId() }, (r) => {
          if (r.ok) {
            setRoomName(r.roomName);
          } else {
            clearSession(saved.roomId);
            setScreen('landing');
          }
        });
      }
    });

    socket.on('message', (msg) => {
      setItems((prev) => [...prev, msg]);
    });

    socket.on('system_msg', (text) => {
      setItems((prev) => [...prev, { type: 'system', id: `sys-${Date.now()}-${Math.random()}`, text }]);
    });

    socket.on('user_list', (list) => {
      setMembers(list);
    });

    socket.on('typing', ({ name, isTyping }) => {
      clearTimeout(typingTimerRef.current);
      if (isTyping) {
        setTypingText(name);
        typingTimerRef.current = setTimeout(() => setTypingText(''), 3000);
      } else {
        setTypingText('');
      }
    });
  }

  function initSocket() {
    // Always ensure only ONE live socket exists at a time — if this is
    // called again for any reason, close the old one first. Two live
    // sockets for the same tab means every message arrives twice.
    if (socketRef.current) {
      socketRef.current.removeAllListeners();
      socketRef.current.disconnect();
      socketRef.current = null;
    }
    const socket = io({ transports: ['websocket', 'polling'] });
    socketRef.current = socket;
    attachSocketListeners(socket);
    return socket;
  }

  // On mount, if a saved session exists, reconnect the socket so the
  // already-restored UI becomes live again.
  useEffect(() => {
    if (initialSession) {
      initSocket();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleCreate({ name, room, pass }, onError) {
    const socket = initSocket();
    socket.emit('create_room', { roomName: room, password: pass, userName: name, clientId: getClientId() }, (r) => {
      if (!r.ok) return onError(r.error);
      setMyName(name);
      setMyRoom(r.roomId);
      setRoomName(r.roomName);
      setMySocketId(socket.id);
      setItems([]);
      saveSession({ name, roomId: r.roomId, roomName: r.roomName, password: pass });
      setScreen('app');
    });
  }

  function handleJoin({ name, roomId, pass }, onError) {
    const socket = initSocket();
    socket.emit('join_room', { roomId, password: pass, userName: name, clientId: getClientId() }, (r) => {
      if (!r.ok) {
        socket.disconnect();
        return onError(r.error);
      }
      setMyName(name);
      setMyRoom(roomId);
      setRoomName(r.roomName);
      setMySocketId(socket.id);
      // Fresh join: never show messages that were sent before this
      // person joined the room.
      setItems([]);
      saveSession({ name, roomId, roomName: r.roomName, password: pass });
      setScreen('app');
    });
  }

  function handleSend({ text, attachment }) {
    socketRef.current?.emit('message', { text, attachment: attachment || null, replyTo });
    setReplyTo(null);
  }

  function handleTyping(isTyping) {
    socketRef.current?.emit('typing', isTyping);
  }

  function handleCopyId() {
    navigator.clipboard.writeText(myRoom).then(() => showToast('Room ID copied! 🎉'));
  }

  function handleLeave() {
    if (confirm('Leave this room?')) {
      clearSession(myRoom);
      socketRef.current?.disconnect();
      window.location.reload();
    }
  }

  return (
    <>
      {screen === 'landing' && <Landing onCreate={handleCreate} onJoin={handleJoin} />}

      {screen === 'app' && (
        <ChatRoom
          roomName={roomName}
          roomId={myRoom}
          members={members}
          myName={myName}
          mySocketId={mySocketId}
          items={items}
          typingText={typingText}
          replyTo={replyTo}
          onCancelReply={() => setReplyTo(null)}
          onReply={(r) => setReplyTo(r)}
          onSend={handleSend}
          onTyping={handleTyping}
          onCopyId={handleCopyId}
          onLeave={handleLeave}
          onNotify={showToast}
        />
      )}

      {toasts.map((t) => (
        <Toast key={t.id} id={t.id} message={t.message} onDone={removeToast} />
      ))}
    </>
  );
}