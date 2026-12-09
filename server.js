// Ghost of Halverport: tiny local server for two-device play on the same Wi-Fi.
// No installs needed. Run:  node server.js   then open the printed address on both devices.
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const PORT = Number(process.env.PORT || 8787);
const rooms = new Map(); // code -> Set of open event streams

http.createServer((req, res) => {
  const u = new URL(req.url, 'http://local');
  const room = (u.searchParams.get('room') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  if (u.pathname === '/ping') return res.end('ghostcity');
  if (u.pathname === '/ev' && room) {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
    res.write(':ok\n\n');
    if (!rooms.has(room)) rooms.set(room, new Set());
    const set = rooms.get(room); set.add(res);
    const ka = setInterval(() => res.write(':ka\n\n'), 15000);
    req.on('close', () => { clearInterval(ka); set.delete(res); if (!set.size) rooms.delete(room); });
    return;
  }
  if (u.pathname === '/tx' && req.method === 'POST' && room) {
    let body = '';
    req.on('data', c => { body += c; if (body.length > 20000) req.destroy(); });
    req.on('end', () => {
      try { JSON.parse(body); } catch { res.writeHead(400); return res.end(); }
      for (const r of rooms.get(room) || []) r.write('data: ' + body.replace(/\n/g, ' ') + '\n\n');
      res.end('ok');
    });
    return;
  }
  if (u.pathname === '/' || u.pathname === '/index.html') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' });
    return fs.createReadStream(path.join(__dirname, 'index.html')).pipe(res);
  }
  res.writeHead(404); res.end('not found');
}).listen(PORT, '0.0.0.0', () => {
  console.log('\nGhost of Halverport is running.\n');
  console.log(`  On this computer:  http://localhost:${PORT}`);
  for (const list of Object.values(os.networkInterfaces()))
    for (const a of list || []) if (a.family === 'IPv4' && !a.internal) console.log(`  On your Wi-Fi:     http://${a.address}:${PORT}`);
  console.log('\nOpen the Wi-Fi address on both devices (same network). One taps Host, the other taps Join.\nPress Ctrl+C to stop.\n');
});
