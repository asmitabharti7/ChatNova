import { useEffect, useRef, useState } from 'react';
import {
  EMOJIS, MAX_FILE_SIZE, fileToDataURL, blobToDataURL,
  formatBytes, formatDuration, attachmentTypeFromMime, fileIconFor,
} from '../utils';

export default function InputBar({ replyTo, onCancelReply, onSend, onTyping, onNotify }) {
  const [text, setText] = useState('');
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [attachMenuOpen, setAttachMenuOpen] = useState(false);
  const [attachment, setAttachment] = useState(null); // { type, dataUrl, name, size, mime }

  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);

  const textareaRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const mediaImageInputRef = useRef(null);
  const mediaVideoInputRef = useRef(null);
  const docInputRef = useRef(null);

  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const streamRef = useRef(null);
  const timerRef = useRef(null);
  const keepOnStopRef = useRef(true);

  useEffect(() => {
    const ta = textareaRef.current;
    if (ta) {
      ta.style.height = 'auto';
      ta.style.height = Math.min(ta.scrollHeight, 120) + 'px';
    }
  }, [text]);

  useEffect(() => {
    function handleOutsideClick(e) {
      if (!e.target.closest('.emoji-btn') && !e.target.closest('.emoji-panel')) {
        setEmojiOpen(false);
      }
      if (!e.target.closest('.attach-btn') && !e.target.closest('.attach-menu')) {
        setAttachMenuOpen(false);
      }
    }
    document.addEventListener('click', handleOutsideClick);
    return () => document.removeEventListener('click', handleOutsideClick);
  }, []);

  useEffect(() => () => {
    clearInterval(timerRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
  }, []);

  function notify(msg) {
    if (onNotify) onNotify(msg);
    else alert(msg);
  }

  function handleSend() {
    const trimmed = text.trim();
    if (!trimmed && !attachment) return;
    onSend({ text: trimmed, attachment });
    setText('');
    setAttachment(null);
    onTyping(false);
    clearTimeout(typingTimeoutRef.current);
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  function handleChange(e) {
    setText(e.target.value);
    onTyping(true);
    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => onTyping(false), 1500);
  }

  function insertEmoji(e) {
    setText((t) => t + e);
    setEmojiOpen(false);
    textareaRef.current?.focus();
  }

  // ── file attachments ──────────────────────────────
  async function handleFilePicked(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > MAX_FILE_SIZE) {
      notify(`File too large. Max size is ${formatBytes(MAX_FILE_SIZE)}.`);
      return;
    }
    try {
      const dataUrl = await fileToDataURL(file);
      setAttachment({
        type: attachmentTypeFromMime(file.type),
        dataUrl,
        name: file.name,
        size: file.size,
        mime: file.type,
      });
    } catch {
      notify('Could not read that file. Please try again.');
    }
    setAttachMenuOpen(false);
  }

  function removeAttachment() {
    setAttachment(null);
  }

  // ── voice recording ───────────────────────────────
  async function startRecording() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      keepOnStopRef.current = true;
      const mr = new MediaRecorder(stream);
      mediaRecorderRef.current = mr;

      mr.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      mr.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        clearInterval(timerRef.current);
        if (keepOnStopRef.current && chunksRef.current.length) {
          const blob = new Blob(chunksRef.current, { type: mr.mimeType || 'audio/webm' });
          if (blob.size > MAX_FILE_SIZE) {
            notify(`Recording too large. Max size is ${formatBytes(MAX_FILE_SIZE)}.`);
          } else {
            const dataUrl = await blobToDataURL(blob);
            setAttachment({
              type: 'audio',
              dataUrl,
              name: 'Voice message',
              size: blob.size,
              mime: blob.type,
              duration: recordSeconds,
            });
          }
        }
        setIsRecording(false);
        setRecordSeconds(0);
      };

      mr.start();
      setIsRecording(true);
      setRecordSeconds(0);
      timerRef.current = setInterval(() => setRecordSeconds((s) => s + 1), 1000);
    } catch {
      notify('Microphone access denied or unavailable.');
    }
  }

  function stopRecording(keep) {
    keepOnStopRef.current = keep;
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  }

  const hasContent = !!(text.trim() || attachment);

  return (
    <>
      {replyTo && (
        <div className="visible" id="reply-bar">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="9 14 4 9 9 4" />
            <path d="M20 20v-7a4 4 0 0 0-4-4H4" />
          </svg>
          <span id="reply-bar-text">
            <strong>{replyTo.name}</strong>: {replyTo.text}
          </span>
          <button id="cancel-reply" onClick={onCancelReply}>✕</button>
        </div>
      )}

      {attachment && (
        <div className="attachment-preview">
          {attachment.type === 'image' && (
            <img className="attachment-preview-thumb" src={attachment.dataUrl} alt={attachment.name} />
          )}
          {attachment.type === 'video' && (
            <video className="attachment-preview-thumb" src={attachment.dataUrl} muted />
          )}
          {attachment.type === 'audio' && (
            <div className="attachment-preview-icon">🎤</div>
          )}
          {attachment.type === 'document' && (
            <div className="attachment-preview-icon">{fileIconFor(attachment.name)}</div>
          )}
          <div className="attachment-preview-info">
            <div className="attachment-preview-name">
              {attachment.type === 'audio' ? `Voice message · ${formatDuration(attachment.duration || 0)}` : attachment.name}
            </div>
            <div className="attachment-preview-size">{formatBytes(attachment.size)}</div>
          </div>
          <button className="attachment-preview-remove" onClick={removeAttachment}>✕</button>
        </div>
      )}

      <div className="input-bar" style={{ position: 'relative' }}>
        <div className={`emoji-panel ${emojiOpen ? 'open' : ''}`}>
          {EMOJIS.map((e) => (
            <button key={e} onClick={() => insertEmoji(e)}>{e}</button>
          ))}
        </div>

        <div className={`attach-menu ${attachMenuOpen ? 'open' : ''}`}>
          <button className="attach-menu-item" onClick={() => mediaImageInputRef.current?.click()}>
            <span className="attach-menu-icon" style={{ background: 'linear-gradient(135deg,#0d9488,#059669)' }}>🖼️</span>
            Photos &amp; Videos
          </button>
          <button className="attach-menu-item" onClick={() => docInputRef.current?.click()}>
            <span className="attach-menu-icon" style={{ background: 'linear-gradient(135deg,#4338ca,#6366f1)' }}>📄</span>
            Document
          </button>
        </div>

        <input
          type="file"
          ref={mediaImageInputRef}
          accept="image/*,video/*"
          style={{ display: 'none' }}
          onChange={handleFilePicked}
        />
        <input
          type="file"
          ref={docInputRef}
          accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.zip,.rar,.json,.rtf"
          style={{ display: 'none' }}
          onChange={handleFilePicked}
        />

        {isRecording ? (
          <div className="composer-pill recording-row">
            <div className="rec-dot"></div>
            <span className="rec-time">Recording… {formatDuration(recordSeconds)}</span>
            <button className="rec-cancel" onClick={() => stopRecording(false)} title="Cancel">🗑️</button>
          </div>
        ) : (
          <div className="composer-pill">
            <button className="emoji-btn" onClick={() => setEmojiOpen((o) => !o)}>😊</button>
            <textarea
              ref={textareaRef}
              rows={1}
              placeholder="Type a message…"
              value={text}
              onChange={handleChange}
              onKeyDown={handleKeyDown}
            />
            <button className="attach-btn" onClick={() => setAttachMenuOpen((o) => !o)} title="Attach">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
              </svg>
            </button>
          </div>
        )}

        {isRecording ? (
          <button className="fab-btn fab-send" onClick={() => stopRecording(true)} title="Send voice message">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          </button>
        ) : hasContent ? (
          <button className="fab-btn fab-send" onClick={handleSend} title="Send">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" />
            </svg>
          </button>
        ) : (
          <button className="fab-btn fab-mic" onClick={startRecording} title="Record voice message">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
              <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
              <line x1="12" y1="19" x2="12" y2="23" /><line x1="8" y1="23" x2="16" y2="23" />
            </svg>
          </button>
        )}
      </div>
    </>
  );
}
