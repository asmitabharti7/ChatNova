// Escape HTML special characters (same behaviour as original esc() function)
export function esc(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export const EMOJIS = [
  '😊','😂','❤️','🔥','👍','🎉','😍','🤔','😢','👏',
  '🙌','💯','✨','🚀','💬','🌸','😎','🤣','😭','💪',
  '🙏','👋','😅','🥳','💗',
];

// ── File / attachment helpers ──────────────────────────────
export const MAX_FILE_SIZE = 8 * 1024 * 1024; // 8 MB per file

export function fileToDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function blobToDataURL(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

export function formatBytes(bytes = 0) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

export function formatDuration(totalSeconds = 0) {
  const m = Math.floor(totalSeconds / 60);
  const s = Math.floor(totalSeconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function attachmentTypeFromMime(mime = '') {
  if (mime.startsWith('image/')) return 'image';
  if (mime.startsWith('video/')) return 'video';
  if (mime.startsWith('audio/')) return 'audio';
  return 'document';
}

const DOC_ICONS = {
  pdf: '📕', doc: '📘', docx: '📘', xls: '📗', xlsx: '📗', csv: '📊',
  ppt: '📙', pptx: '📙', zip: '📦', rar: '📦', '7z': '📦',
  txt: '📄', rtf: '📄', json: '🗂️',
};
export function fileIconFor(name = '') {
  const ext = name.split('.').pop().toLowerCase();
  return DOC_ICONS[ext] || '📄';
}

export function attachmentLabel(att) {
  if (!att) return '';
  switch (att.type) {
    case 'image': return '📷 Photo';
    case 'video': return '🎥 Video';
    case 'audio': return '🎤 Voice message';
    default: return `📄 ${att.name}`;
  }
}
