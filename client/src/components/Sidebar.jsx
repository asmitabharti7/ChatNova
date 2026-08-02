export default function Sidebar({ roomName, roomId, members, myName, sidebarOpen, onCopyId, onLeave }) {
  return (
    <aside className={`sidebar ${sidebarOpen ? 'mob-open' : ''}`} id="sidebar">
      <div className="sidebar-header">
        <div className="sb-logo-icon">💬</div>
        <div className="sb-title">ChatNova</div>
      </div>

      <div className="room-info">
        <div className="room-badge">
          <span className="room-badge-icon">🏠</span>
          <div className="room-badge-text">
            <div className="room-badge-name">{roomName || '—'}</div>
            <div className="room-badge-id">Room ID: <span>{roomId || '—'}</span></div>
          </div>
          <button className="copy-id-btn" onClick={onCopyId}>Copy</button>
        </div>
        <div className="online-count">
          <div className="online-dot"></div>
          <span>{members.length} online</span>
        </div>
      </div>

      <div className="members-label">Members</div>
      <div className="members-list">
        {members.map((u, i) => (
          <div className="member-item" key={i}>
            <div className="member-avatar" style={{ background: u.color }}>
              {u.name[0].toUpperCase()}
            </div>
            <div className="member-name">
              {u.name}
              {u.name === myName && <span className="member-you">(you)</span>}
            </div>
          </div>
        ))}
      </div>

      <div className="sidebar-footer">
        <button className="sb-footer-btn" onClick={onCopyId}>📋 Share ID</button>
        <button className="sb-footer-btn" onClick={onLeave}>🚪 Leave</button>
      </div>
    </aside>
  );
}
