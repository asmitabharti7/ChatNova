import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';

// NOTE: intentionally NOT using <React.StrictMode> here.
// This app opens a real-time Socket.IO connection on mount; StrictMode's
// dev-only double-invoke of effects would open two live sockets and cause
// every incoming message to be received (and shown) twice.
ReactDOM.createRoot(document.getElementById('root')).render(
  <App />
);