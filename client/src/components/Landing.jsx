import { useState } from 'react';

export default function Landing({ onCreate, onJoin }) {
  const [tab, setTab] = useState('create');

  // create form state
  const [cName, setCName] = useState('');
  const [cRoom, setCRoom] = useState('');
  const [cPass, setCPass] = useState('');
  const [cErr, setCErr] = useState('');

  // join form state
  const [jName, setJName] = useState('');
  const [jRoom, setJRoom] = useState('');
  const [jPass, setJPass] = useState('');
  const [jErr, setJErr] = useState('');

  function flashErr(setter, msg) {
    setter(msg);
    setTimeout(() => setter(''), 3000);
  }

  function handleCreate() {
    const name = cName.trim();
    if (!name) return flashErr(setCErr, 'Enter your name');
    onCreate({ name, room: cRoom.trim() || 'My Room', pass: cPass }, (err) => flashErr(setCErr, err));
  }

  function handleJoin() {
    const name = jName.trim();
    const rid = jRoom.trim().toUpperCase();
    if (!name) return flashErr(setJErr, 'Enter your name');
    if (!rid) return flashErr(setJErr, 'Enter Room ID');
    onJoin({ name, roomId: rid, pass: jPass }, (err) => flashErr(setJErr, err));
  }

  function onKeyDownCreate(e) {
    if (e.key === 'Enter') handleCreate();
  }
  function onKeyDownJoin(e) {
    if (e.key === 'Enter') handleJoin();
  }

  return (
    <div id="landing">
      <div className="landing-card">
        <div className="logo">
          <div className="logo-icon">💬</div>
          <div className="logo-text">Chat<span>Nova</span></div>
        </div>

        <div className="tab-row">
          <button className={`tab ${tab === 'create' ? 'active' : ''}`} onClick={() => setTab('create')}>
            Create Room
          </button>
          <button className={`tab ${tab === 'join' ? 'active' : ''}`} onClick={() => setTab('join')}>
            Join Room
          </button>
        </div>

        {/* Create */}
        <div className={`form-panel ${tab === 'create' ? 'active' : ''}`}>
          <div className="field">
            <label>Your Name</label>
            <input
              value={cName}
              onChange={(e) => setCName(e.target.value)}
              onKeyDown={onKeyDownCreate}
              placeholder="Enter your name"
              maxLength={20}
            />
          </div>
          <div className="field">
            <label>Room Name</label>
            <input
              value={cRoom}
              onChange={(e) => setCRoom(e.target.value)}
              onKeyDown={onKeyDownCreate}
              placeholder="My Awesome Room"
              maxLength={30}
            />
          </div>
          <div className="field">
            <label>Password (optional)</label>
            <input
              type="password"
              value={cPass}
              onChange={(e) => setCPass(e.target.value)}
              onKeyDown={onKeyDownCreate}
              placeholder="Leave blank for public"
            />
          </div>
          <button className="btn-main" onClick={handleCreate}>✨ Create Room</button>
          <div className="err-msg">{cErr}</div>
        </div>

        {/* Join */}
        <div className={`form-panel ${tab === 'join' ? 'active' : ''}`}>
          <div className="field">
            <label>Your Name</label>
            <input
              value={jName}
              onChange={(e) => setJName(e.target.value)}
              onKeyDown={onKeyDownJoin}
              placeholder="Enter your name"
              maxLength={20}
            />
          </div>
          <div className="field">
            <label>Room ID</label>
            <input
              value={jRoom}
              onChange={(e) => setJRoom(e.target.value)}
              onKeyDown={onKeyDownJoin}
              placeholder="6-character room code"
              maxLength={10}
              style={{ textTransform: 'uppercase' }}
            />
          </div>
          <div className="field">
            <label>Password (if required)</label>
            <input
              type="password"
              value={jPass}
              onChange={(e) => setJPass(e.target.value)}
              onKeyDown={onKeyDownJoin}
              placeholder="Enter room password"
            />
          </div>
          <button className="btn-main" onClick={handleJoin}>🚀 Join Room</button>
          <div className="err-msg">{jErr}</div>
        </div>
      </div>
    </div>
  );
}
