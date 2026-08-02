import { useEffect, useRef } from 'react';
import { attachmentLabel, fileIconFor, formatBytes, formatDuration } from '../utils';

function Attachment({ att }) {
  if (!att) return null;

  if (att.type === 'image') {
    return (
      <img
        className="msg-image"
        src={att.dataUrl}
        alt={att.name}
        onClick={() => window.open(att.dataUrl, '_blank')}
      />
    );
  }

  if (att.type === 'video') {
    return <video className="msg-video" src={att.dataUrl} controls />;
  }

  if (att.type === 'audio') {
    return (
      <div className="audio-msg">
        <span className="audio-msg-icon">🎤</span>
        <audio src={att.dataUrl} controls />
        {att.duration ? <span className="audio-msg-duration">{formatDuration(att.duration)}</span> : null}
      </div>
    );
  }

  // document
  return (
    <a className="doc-msg" href={att.dataUrl} download={att.name}>
      <div className="doc-icon">{fileIconFor(att.name)}</div>
      <div className="doc-info">
        <div className="doc-name">{att.name}</div>
        <div className="doc-size">{formatBytes(att.size)}</div>
      </div>
      <div className="doc-download">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" />
        </svg>
      </div>
    </a>
  );
}

export default function MessageList({ items, myName, mySocketId, onReply }) {
  const containerRef = useRef(null);

  useEffect(() => {
    const el = containerRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [items]);

  let lastDate = '';

  return (
    <div id="messages" ref={containerRef}>
      {items.map((item, idx) => {
        if (item.type === 'system') {
          return (
            <div className="sys-msg" key={item.id || idx}>
              <span>{item.text}</span>
            </div>
          );
        }

        // regular chat message
        const msg = item;
        const day = new Date(msg.ts).toLocaleDateString('en-IN', {
          weekday: 'short',
          day: 'numeric',
          month: 'short',
        });
        const showDivider = day !== lastDate;
        lastDate = day;

        const isOwn = msg.userId === mySocketId || msg.name === myName;
        const hasMedia = msg.attachment && (msg.attachment.type === 'image' || msg.attachment.type === 'video');

        return (
          <div key={msg.id}>
            {showDivider && <div className="date-divider">{day}</div>}
            <div className={`msg-wrap ${isOwn ? 'own' : ''}`}>
              <div className="msg-avatar" style={{ background: msg.color }}>
                {msg.name[0].toUpperCase()}
              </div>
              <div className="msg-body">
                <div className="msg-meta">
                  <span className="msg-author" style={{ color: msg.color }}>
                    {isOwn ? 'You' : msg.name}
                  </span>
                  <span>{msg.time}</span>
                </div>
                <div>
                  {msg.replyTo && (
                    <div className="reply-preview">
                      <strong>↩ {msg.replyTo.name}</strong>
                      {msg.replyTo.text.slice(0, 60)}…
                    </div>
                  )}
                  <div className={`bubble ${hasMedia ? 'bubble-media' : ''}`}>
                    {msg.attachment && <Attachment att={msg.attachment} />}
                    {msg.text && <div className={hasMedia ? 'bubble-caption' : ''}>{msg.text}</div>}
                    <button
                      className="reply-btn"
                      onClick={() =>
                        onReply({
                          id: msg.id,
                          name: msg.name,
                          text: msg.text ? msg.text.slice(0, 60) : attachmentLabel(msg.attachment),
                        })
                      }
                    >
                      ↩ Reply
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
