import { useEffect } from 'react';

export default function Toast({ id, message, duration = 2500, onDone }) {
  useEffect(() => {
    const t = setTimeout(() => onDone(id), duration);
    return () => clearTimeout(t);
  }, [id, duration, onDone]);

  return <div className="toast">{message}</div>;
}
