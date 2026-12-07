// Cảm giác di chuyển của camera người chơi (chỉ hình ảnh, KHÔNG ảnh hưởng hướng bắn/hitbox/mạng):
//  - nhún đầu theo nhịp bước (dọc + ngang), biên độ theo tốc độ, tắt gần hết khi ngắm ống kính;
//  - nghiêng nhẹ khi đi ngang (strafe roll);
//  - "hụt" khi tiếp đất sau cú rơi/nhảy cao, lò xo giảm chấn về 0 trong ~0.4 giây;
//  - ngẩng nhẹ khi bật nhảy; FOV giãn nhẹ khi chạy hết tốc độ.
// Hàm thuần (không phụ thuộc Three.js) nên kiểm thử được; intensity 0..1 để người chơi giảm/tắt (chống chóng mặt).
export const FEEL = {
  runSpeed: 5.6,
  strideLen: 2.2, // mét mỗi chu kỳ nhún (một bước trái + một bước phải)
  bobY: 0.028, // m ở tốc độ chạy
  bobX: 0.016,
  bobRoll: 0.0035, // rad
  strafeRoll: 0.022, // rad ở tốc độ chạy ngang
  landMin: 3.2, // m/s: dưới ngưỡng này tiếp đất không hụt
  landGain: 0.011, // m hụt mỗi (m/s) vượt ngưỡng
  landMax: 0.13,
  fovRun: 1.8, // độ thêm vào ở tốc độ chạy
};

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export class CameraFeel {
  constructor(intensity = 1) {
    this.intensity = clamp(intensity, 0, 1);
    this.phase = 0;
    this.amp = 0; // biên độ nhún (mượt)
    this.roll = 0;
    this.fov = 0;
    this.landY = 0; // độ lệch do tiếp đất (lò xo)
    this.landV = 0;
    this.pitchKick = 0;
    this.pitchKickV = 0;
    this._wasGrounded = true;
    this._lastVy = 0;
    this.out = { dy: 0, dx: 0, roll: 0, pitch: 0, fov: 0 };
  }

  reset() {
    this.phase = 0; this.amp = 0; this.roll = 0; this.fov = 0;
    this.landY = 0; this.landV = 0; this.pitchKick = 0; this.pitchKickV = 0;
    this._wasGrounded = true; this._lastVy = 0;
  }

  // s: { speed (m/s ngang), lateral (m/s sang phải dương), vy, grounded, scoped, onLadder, crouching }
  update(dt, s) {
    dt = clamp(dt, 0, 0.05);
    const k = this.intensity;
    const o = this.out;
    if (k <= 0 || dt <= 0) { o.dy = o.dx = o.roll = o.pitch = o.fov = 0; return o; }
    const moving = s.grounded && !s.onLadder && s.speed > 0.6;
    const speedK = clamp(s.speed / FEEL.runSpeed, 0, 1.15);
    const scopeK = s.scoped ? 0.15 : 1;
    const crouchK = s.crouching ? 0.6 : 1;

    // nhún đầu
    const targetAmp = moving ? speedK * scopeK * crouchK : 0;
    this.amp += (targetAmp - this.amp) * Math.min(1, dt * (moving ? 9 : 12));
    if (moving) this.phase += (s.speed / FEEL.strideLen) * Math.PI * 2 * dt;
    if (this.phase > 1e4) this.phase %= Math.PI * 2;
    const bobY = Math.abs(Math.sin(this.phase)) * 2 - 1; // nhún dọc: 2 lần mỗi chu kỳ (mỗi bước một lần)
    const bobX = Math.sin(this.phase);

    // nghiêng khi đi ngang
    const targetRoll = -clamp(s.lateral / FEEL.runSpeed, -1, 1) * FEEL.strafeRoll * scopeK;
    this.roll += (targetRoll - this.roll) * Math.min(1, dt * 10);

    // tiếp đất: vy trước khi chạm (âm = đang rơi)
    if (!this._wasGrounded && s.grounded) {
      const impact = -this._lastVy;
      if (impact > FEEL.landMin) {
        const d = Math.min(FEEL.landMax, (impact - FEEL.landMin) * FEEL.landGain);
        this.landY = -d; // camera chúi xuống
        this.landV = 0;
        this.pitchKickV -= d * 3; // gật đầu nhẹ
      }
    }
    // bật nhảy: ngẩng nhẹ
    if (this._wasGrounded && !s.grounded && s.vy > 2) this.pitchKickV += 0.35;
    this._wasGrounded = !!s.grounded;
    this._lastVy = s.vy;

    // lò xo giảm chấn (tần số ~7 Hz, hệ số ~0.9: về 0 sau khoảng 0.4 s)
    const w = 44; const z = 12;
    this.landV += (-w * this.landY - z * this.landV) * dt;
    this.landY += this.landV * dt;
    this.pitchKickV += (-w * this.pitchKick - z * this.pitchKickV) * dt;
    this.pitchKick += this.pitchKickV * dt;

    // FOV giãn khi chạy
    const targetFov = moving && !s.scoped ? speedK * FEEL.fovRun : 0;
    this.fov += (targetFov - this.fov) * Math.min(1, dt * 5);

    o.dy = (bobY * FEEL.bobY * this.amp + this.landY) * k;
    o.dx = bobX * FEEL.bobX * this.amp * k;
    o.roll = (bobX * FEEL.bobRoll * this.amp + this.roll) * k;
    o.pitch = this.pitchKick * k;
    o.fov = this.fov * k;
    return o;
  }
}
