'use strict';

// Giới hạn kết nối theo IP để một máy không chiếm hết chỗ của server công khai (Render miễn phí chỉ có 0,1 CPU).
//  - maxConcurrent: số kết nối đồng thời tối đa mỗi IP (mặc định 24: đủ cho một quán net/ký túc xá dùng chung IP).
//  - maxPerWindow trong windowMs: số lần mở kết nối mới tối đa (chặn vòng lặp nối-ngắt liên tục).
// Địa chỉ nội bộ (127.x, ::1, 10.x, 192.168.x, 172.16-31.x) không bị giới hạn (chơi LAN và kiểm thử).

function isPrivate(ip) {
  return /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip) || ip === '::1' || ip.startsWith('::ffff:127.') || ip === 'unknown';
}

// Phía sau proxy (Render) lấy phần tử CUỐI của X-Forwarded-For (do proxy tin cậy thêm vào); phần tử đầu có thể bị người dùng giả mạo.
function clientIp(req, trustProxy) {
  const xff = req.headers && req.headers['x-forwarded-for'];
  if (trustProxy && xff) {
    const parts = String(xff).split(',').map((s) => s.trim()).filter(Boolean);
    if (parts.length) return parts[parts.length - 1].replace(/^::ffff:/, '');
  }
  return String((req.socket && req.socket.remoteAddress) || 'unknown').replace(/^::ffff:/, '');
}

class IpLimiter {
  constructor({ maxConcurrent = 24, maxPerWindow = 30, windowMs = 10000, now = Date.now } = {}) {
    this.maxConcurrent = maxConcurrent;
    this.maxPerWindow = maxPerWindow;
    this.windowMs = windowMs;
    this.now = now;
    this.open = new Map(); // ip -> số kết nối đang mở
    this.recent = new Map(); // ip -> [thời điểm mở gần đây]
  }

  tryAcquire(ip) {
    if (isPrivate(ip)) return { ok: true };
    const t = this.now();
    const list = (this.recent.get(ip) || []).filter((x) => t - x < this.windowMs);
    if ((this.open.get(ip) || 0) >= this.maxConcurrent) { this.recent.set(ip, list); return { ok: false, reason: 'concurrent' }; }
    if (list.length >= this.maxPerWindow) { this.recent.set(ip, list); return { ok: false, reason: 'rate' }; }
    list.push(t);
    this.recent.set(ip, list);
    this.open.set(ip, (this.open.get(ip) || 0) + 1);
    return { ok: true };
  }

  release(ip) {
    if (isPrivate(ip)) return;
    const n = (this.open.get(ip) || 0) - 1;
    if (n > 0) this.open.set(ip, n); else this.open.delete(ip);
  }

  // Dọn bộ nhớ: bỏ IP không còn hoạt động
  sweep() {
    const t = this.now();
    for (const [ip, list] of this.recent) {
      const live = list.filter((x) => t - x < this.windowMs);
      if (live.length) this.recent.set(ip, live); else this.recent.delete(ip);
    }
  }
}

module.exports = { IpLimiter, clientIp, isPrivate };
