'use strict';
const fs = require('fs');
const { IpLimiter, clientIp } = require('./src/network/ipLimit');
const http = require('http');
const path = require('path');
const { execFileSync } = require('child_process');
const express = require('express');
const { WebSocketServer } = require('ws');
const C = require('./src/config');
const { RoomManager } = require('./src/rooms/roomManager');
const { handleConnection } = require('./src/network/connection');
const { audit } = require('./src/security/audit');
const { profileStore } = require('./src/services/profileStore');
const { getDiagnostics } = require('./src/services/telemetry');

function ensureClientBundle(clientRoot) {
  const bundlePath = path.join(clientRoot, 'dist', 'bundle.js');
  if (fs.existsSync(bundlePath)) return;
  const buildScript = path.join(clientRoot, 'build.js');
  if (!fs.existsSync(buildScript)) return;
  execFileSync(process.execPath, [buildScript], { cwd: path.resolve(clientRoot, '..'), stdio: 'inherit' });
}

// Nén gzip/brotli nếu đã cài gói `compression` (tuỳ chọn): bundle 3.7 MB còn ~1 MB, tải trang nhanh hơn nhiều trên Render.
let compression = null;
try { compression = require('compression'); } catch { /* không có thì phục vụ không nén */ }

// Tài nguyên lớn ít đổi (model, ảnh, âm thanh) được cache 1 giờ; JSON bản đồ và bundle luôn kiểm tra lại (ETag) để client và server không lệch phiên bản.
const CACHEABLE_ASSET = /\.(glb|gltf|png|jpe?g|webp|ktx2|ogg|mp3|woff2?)$/i;
function assetHeaders(res, filePath) {
  res.setHeader('Cache-Control', CACHEABLE_ASSET.test(filePath) ? 'public, max-age=3600' : 'no-cache');
}

function start(port = C.PORT, opts = {}) {
  const manager = new RoomManager();
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1); // Render đứng sau proxy HTTPS
  if (compression) app.use(compression({ threshold: 1024 }));
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'same-origin');
    next();
  });
  app.use(express.json({ limit: '64kb' }));

  app.get('/health', (_req, res) => {
    res.json({
      ok: true,
      rooms: manager.rooms.size,
      players: manager.playerCount(),
      uptime: Math.round(process.uptime()),
    });
  });

  app.get('/api/rooms', (_req, res) => {
    res.json({ ok: true, rooms: manager.listPublicRooms() });
  });

  app.get('/api/profile', (req, res) => {
    const key = typeof req.query.id === 'string' ? req.query.id : (typeof req.query.name === 'string' ? req.query.name : 'guest');
    const name = typeof req.query.name === 'string' ? req.query.name : undefined;
    res.json({ ok: true, profile: profileStore.getProfile(key, name) });
  });

  app.post('/api/profile', (req, res) => {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const key = typeof body.id === 'string' ? body.id : (typeof body.name === 'string' ? body.name : 'guest');
    res.json({ ok: true, profile: profileStore.updateProfile(key, body) });
  });

  app.post('/api/matches', (req, res) => {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const key = typeof body.id === 'string' ? body.id : (typeof body.name === 'string' ? body.name : 'guest');
    const result = profileStore.recordMatch(key, body);
    res.json({ ok: true, ...result });
  });

  app.get('/api/admin/stats', (_req, res) => {
    res.json(getDiagnostics(manager, audit));
  });

  app.get('/api/diagnostics', (_req, res) => {
    res.json(getDiagnostics(manager, audit));
  });

  if (typeof opts.mountStatic === 'function') {
    opts.mountStatic(app);
  } else {
    const clientRoot = path.resolve(__dirname, '..', 'client');
    ensureClientBundle(clientRoot);
    if (process.env.HACHIHI_COMMERCIAL === '1') {
      let blocked = [];
      try { blocked = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'tools', 'commercial-blocklist.json'), 'utf8')).maps || []; } catch { /* không có danh sách */ }
      app.use('/assets/maps', (req, res, next) => (blocked.some((id) => req.path === `/${id}.json`) ? res.status(404).end() : next()));
    }
    app.use('/dist', express.static(path.join(clientRoot, 'dist'), { setHeaders: (res) => res.setHeader('Cache-Control', 'no-cache') }));
    app.use('/assets', express.static(path.join(clientRoot, 'assets'), { setHeaders: assetHeaders }));
    app.get('/manifest.webmanifest', (_req, res) => { res.type('application/manifest+json'); res.sendFile(path.join(clientRoot, 'manifest.webmanifest')); });
    app.get('/style.css', (_req, res) => { res.setHeader('Cache-Control', 'no-cache'); res.sendFile(path.join(clientRoot, 'style.css')); });
    app.get('/', (_req, res) => { res.setHeader('Cache-Control', 'no-cache'); res.sendFile(path.join(clientRoot, 'index.html')); });
  }

  const server = http.createServer(app);

  const wss = new WebSocketServer({ server, maxPayload: 4096, perMessageDeflate: false });

  // Giới hạn theo IP (chống một máy chiếm hết chỗ); phía sau proxy Render lấy IP do proxy thêm vào.
  const trustProxy = !!process.env.RENDER || process.env.HACHIHI_TRUST_PROXY === '1';
  const limiter = new IpLimiter({
    maxConcurrent: Number(process.env.HACHIHI_MAX_PER_IP) > 0 ? Number(process.env.HACHIHI_MAX_PER_IP) : 24,
  });
  const sweepTimer = setInterval(() => limiter.sweep(), 60000);
  sweepTimer.unref();

  wss.on('connection', (ws, req) => {
    if (wss.clients.size > C.MAX_CONNECTIONS) {
      ws.close(1013, 'full');
      return;
    }
    const ip = clientIp(req, trustProxy);
    const gate = limiter.tryAcquire(ip);
    if (!gate.ok) {
      ws.close(1013, 'too-many-connections');
      return;
    }
    ws.once('close', () => limiter.release(ip));
    ws.isAlive = true;
    ws.on('pong', () => { ws.isAlive = true; });
    handleConnection(ws, manager);
  });

  const heartbeat = setInterval(() => {
    for (const ws of wss.clients) {
      if (!ws.isAlive) { ws.terminate(); continue; }
      ws.isAlive = false;
      try { ws.ping(); } catch { /* bỏ qua */ }
    }
  }, 15000);

  manager.startLoop();
  const host = opts.host || '0.0.0.0';
  let activePort = port;
  server.once('listening', () => {
    const port2 = server.address().port;
    console.log(`[AHIHI] Server lắng nghe cổng ${port2}`);
    if (!process.env.RENDER) {
      const ips = [];
      for (const list of Object.values(require('os').networkInterfaces())) {
        for (const a of list || []) if (a.family === 'IPv4' && !a.internal) ips.push(a.address);
      }
      if (ips.length) console.log(`[AHIHI] Chơi mạng nội bộ: chọn "Mạng nội bộ" rồi nhập IP: ${ips.join('  hoặc  ')}`);
    }
    if (typeof opts.onListening === 'function') opts.onListening(port2);
  });
  wss.on('error', (err) => {
    if (err && err.code === 'EADDRINUSE' && (opts.fallbackOnBusy || (!process.env.RENDER && activePort === 8080))) return;
    console.error('[AHIHI] WebSocketServer error:', err);
  });
  server.on('error', (err) => {
    if (err && err.code === 'EADDRINUSE') {
      if (opts.fallbackOnBusy && activePort !== 0) {
        activePort = 0;
        server.listen(0, host);
        return;
      }
      if (!process.env.RENDER && activePort === 8080) {
        activePort = 3000;
        server.listen(activePort, host);
        return;
      }
    }
    throw err;
  });
  server.listen(activePort, host);

  const stop = () => {
    clearInterval(heartbeat);
    manager.stopLoop();
    for (const ws of wss.clients) ws.terminate();
    wss.close();
    server.close();
  };

  return { server, wss, manager, stop };
}

if (require.main === module) {
  const app = start();
  process.on('SIGTERM', () => { app.stop(); process.exit(0); });
  process.on('SIGINT', () => { app.stop(); process.exit(0); });
}

module.exports = { start };
