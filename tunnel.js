/**
 * tunnel.js  —  starts the server + opens an ngrok tunnel
 *
 * Usage:
 *   node tunnel.js
 *
 * Optional env vars:
 *   NGROK_AUTHTOKEN=<your_token>   (from https://dashboard.ngrok.com)
 *   PORT=3000
 */

const ngrok  = require('ngrok');
const { spawn } = require('child_process');
const PORT   = process.env.PORT || 3000;

// ── 1. Start the chat server as a child process ───
const server = spawn('node', ['server.js'], {
  stdio: 'inherit',
  env: { ...process.env, PORT },
});

server.on('error', (err) => {
  console.error('❌  Server failed to start:', err.message);
  process.exit(1);
});

// ── 2. Wait a moment then open ngrok tunnel ───────
setTimeout(async () => {
  try {
    const connectOpts = { addr: PORT };

    // If you have an authtoken set it here or via env
    if (process.env.NGROK_AUTHTOKEN) {
      connectOpts.authtoken = process.env.NGROK_AUTHTOKEN;
    }

    const url = await ngrok.connect(connectOpts);

    console.log('\n╔══════════════════════════════════════════╗');
    console.log('║  🌐  ChatNova is LIVE on the internet!   ║');
    console.log('╠══════════════════════════════════════════╣');
    console.log(`║  URL: ${url.padEnd(35)}║`);
    console.log('║  Share this link with anyone anywhere!   ║');
    console.log('╚══════════════════════════════════════════╝\n');

  } catch (err) {
    console.error('\n❌  ngrok error:', err.message);
    console.log('💡  If you see "authtoken" errors:');
    console.log('    1. Sign up free at https://dashboard.ngrok.com');
    console.log('    2. Copy your token');
    console.log('    3. Run:  NGROK_AUTHTOKEN=<token> node tunnel.js\n');
  }
}, 1500);

// ── 3. Graceful shutdown ──────────────────────────
process.on('SIGINT', async () => {
  console.log('\n🛑  Shutting down...');
  await ngrok.kill();
  server.kill();
  process.exit(0);
});
