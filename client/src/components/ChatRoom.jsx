import { useState } from 'react';
import Sidebar from './Sidebar.jsx';
import MessageList from './MessageList.jsx';
import InputBar from './InputBar.jsx';

export default function ChatRoom({
  roomName,
  roomId,
  members,
  myName,
  mySocketId,
  items,
  typingText,
  replyTo,
  onCancelReply,
  onReply,
  onSend,
  onTyping,
  onCopyId,
  onLeave,
  onNotify,
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  function toggleSidebar() {
    setSidebarOpen((o) => !o);
  }

  return (
    <div id="app">
      <div
        className={`mob-overlay ${sidebarOpen ? 'active' : ''}`}
        onClick={toggleSidebar}
      ></div>

      <Sidebar
        roomName={roomName}
        roomId={roomId}
        members={members}
        myName={myName}
        sidebarOpen={sidebarOpen}
        onCopyId={onCopyId}
        onLeave={onLeave}
      />

      <main className="chat-area">
        <div className="chat-header">
          <div className="chat-header-left">
            <button className="mob-sidebar-btn" onClick={toggleSidebar}>☰</button>
            <div className="room-circle">{roomName ? roomName[0].toUpperCase() : '?'}</div>
            <div>
              <div className="chat-room-name">{roomName || '—'}</div>
              <div className="chat-room-sub">Real-time · End-to-end fun</div>
            </div>
          </div>
          <div className="header-status">
            <div className="online-dot" style={{ width: 7, height: 7 }}></div>
            Live
          </div>
        </div>

        <MessageList items={items} myName={myName} mySocketId={mySocketId} onReply={onReply} />

        <div id="typing-indicator">
          {typingText && (
            <>
              <div className="typing-dots"><span></span><span></span><span></span></div>
              <span>{typingText} is typing…</span>
            </>
          )}
        </div>

        <InputBar
          replyTo={replyTo}
          onCancelReply={onCancelReply}
          onSend={onSend}
          onTyping={onTyping}
          onNotify={onNotify}
        />
      </main>
    </div>
  );
}
