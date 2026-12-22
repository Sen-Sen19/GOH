// Hand-built vector art: thick ink outlines, flat two-tone shading, one warm palette.
const INK = '#1d1510';
const Art = {
  team: [{ main: '#3a62c4', dark: '#27408a' }, { main: '#dc4a30', dark: '#a3301d' }],
  ell(g, x, y, rx, ry, fill, rot = 0) {
    g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, 7); g.fillStyle = fill; g.fill(); g.stroke();
  },
  // Base colour with a darker crescent on the lower right, then the ink line
  toon(g, x, y, rx, ry, fill, dark) {
    g.save(); g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.clip();
    g.fillStyle = dark; g.fillRect(x - rx, y - ry, rx * 2, ry * 2);
    g.fillStyle = fill; g.beginPath(); g.ellipse(x - rx * 0.2, y - ry * 0.24, rx * 1.02, ry * 1.02, 0, 0, 7); g.fill();
    g.restore();
    g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.stroke();
  },
  poly(g, fill, pts) {
    g.beginPath(); pts.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b));
    g.closePath(); g.fillStyle = fill; g.fill(); g.stroke();
  },
  line(g, x1, y1, x2, y2, w, color) {
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.lineWidth = w; g.strokeStyle = color; g.stroke();
    g.lineWidth = 3.5; g.strokeStyle = INK;
  },
  limb(g, x1, y1, x2, y2, w, color) {
    this.line(g, x1, y1, x2, y2, w + 4.5, INK); this.line(g, x1, y1, x2, y2, w, color);
  },

  jit(v, i) { return v + Math.sin(i * 12.9898 + v * 0.37) * 0.8; },
  // Polygon with slightly wobbly edges; hatch=true adds ink lines on the shadow side
  shape(g, fill, pts, hatch) {
    const P = pts.map(([x, y], i) => [this.jit(x, i), this.jit(y, i + 7)]);
    const trace = () => { g.beginPath(); P.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); };
    trace(); g.fillStyle = fill; g.fill();
    if (hatch) {
      const xs = P.map(q => q[0]), ys = P.map(q => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      g.save(); trace(); g.clip(); g.beginPath(); g.rect(x0, y0, (x1 - x0) * 0.45, y1 - y0); g.clip();
      g.strokeStyle = INK + '70'; g.lineWidth = 1.5; g.beginPath();
      for (let k = x0 - (y1 - y0); k < x1; k += 5) { g.moveTo(k, y1); g.lineTo(k + (y1 - y0), y0); }
      g.stroke(); g.restore();
    }
    trace(); g.lineJoin = 'miter'; g.lineWidth = 3.4; g.strokeStyle = INK; g.stroke();
  },
  tapered(g, x1, y1, x2, y2, w1, w2, color) {
    const a = Math.atan2(y2 - y1, x2 - x1) + Math.PI / 2, c = Math.cos(a), s = Math.sin(a);
    this.shape(g, color, [[x1 + c * w1, y1 + s * w1], [x2 + c * w2, y2 + s * w2], [x2 - c * w2, y2 - s * w2], [x1 - c * w1, y1 - s * w1]]);
  },
  // Elbow or knee position for a two-bone limb reaching toward a target
  bend(ax, ay, bx, by, l1, l2, dir) {
    const d = Math.min(Math.hypot(bx - ax, by - ay), l1 + l2 - 0.5), a = Math.atan2(by - ay, bx - ax);
    const ang = a + dir * Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
    return [ax + Math.cos(ang) * l1, ay + Math.sin(ang) * l1, ax + Math.cos(a) * d, ay + Math.sin(a) * d];
  },
  // Heavy butcher's meat hook: eye ring, wrapped grip, thick curved blade with a barb
  hook(g) {
    g.lineJoin = 'round'; g.lineCap = 'round';
    const blade = () => {
      g.beginPath(); g.moveTo(-14, -7); g.lineTo(4, -8);
      g.bezierCurveTo(34, -10, 38, 34, 8, 33); g.bezierCurveTo(-3, 33, -10, 27, -13, 17);
      g.bezierCurveTo(-3, 23, 4, 24, 10, 23); g.bezierCurveTo(23, 21, 21, 7, 4, 7);
      g.lineTo(-14, 7); g.closePath();
    };
    blade(); g.fillStyle = '#6d7682'; g.fill(); g.lineWidth = 3.4; g.strokeStyle = INK; g.stroke();
    g.beginPath(); g.moveTo(-10, -4); g.lineTo(5, -4.5); g.bezierCurveTo(27, -5, 32, 24, 14, 28); g.lineWidth = 2.6; g.strokeStyle = '#d6dde5'; g.stroke();
    g.lineWidth = 3; g.strokeStyle = INK;
    this.shape(g, '#6d7682', [[1, 24], [6, 13], [11, 23]]);                              // barb
    this.shape(g, '#7a4e2a', [[-23, -8], [-11, -8], [-11, 8], [-23, 8]]);                // grip
    for (const x of [-20, -15]) this.line(g, x, -7, x + 2, 7, 2, '#d9b77a');
    g.beginPath(); g.arc(-30, 0, 7, 0, 7); g.lineWidth = 9; g.strokeStyle = INK; g.stroke(); g.lineWidth = 4.5; g.strokeStyle = '#8b95a1'; g.stroke();
    g.lineWidth = 3.5; g.strokeStyle = INK;
  },

  // Points every "step" px along the path, measured from the head (last point), so links travel with the hook.
  // "amp" whips the chain sideways; the wave fades to nothing at the hand and the head.
  chainPoints(pts, step, amp = 0, phase = 0) {
    const segs = [];
    let total = 0;
    for (let i = pts.length - 1; i > 0; i--) { const a = pts[i], b = pts[i - 1], len = Math.hypot(b.x - a.x, b.y - a.y); if (len) { segs.push({ a, b, len, from: total }); total += len; } }
    const out = [];
    let s = 0;
    for (let d = 0; d <= total; d += step) {
      while (d > segs[s]?.from + segs[s]?.len && s < segs.length - 1) s++;
      const q = segs[s]; if (!q) break;
      const k = (d - q.from) / q.len, ux = (q.b.x - q.a.x) / q.len, uy = (q.b.y - q.a.y) / q.len;
      const w = amp * Math.sin(Math.PI * d / total) * Math.sin(d * 0.045 - phase);
      out.push({ x: q.a.x + (q.b.x - q.a.x) * k - uy * w, y: q.a.y + (q.b.y - q.a.y) * k + ux * w, d });
    }
    return out;
  },

  // One link: "flat" shows the ring face-on, otherwise it is seen edge-on
  link(g, x, y, ang, flat, color) {
    g.save(); g.translate(x, y); g.rotate(ang); g.lineCap = 'round';
    g.beginPath();
    if (flat) g.ellipse(0, 0, 9, 6, 0, 0, 7); else { g.moveTo(-7, 0); g.lineTo(7, 0); }
    g.lineWidth = flat ? 7.5 : 8.5; g.strokeStyle = INK; g.stroke();
    g.lineWidth = flat ? 3.8 : 4.6; g.strokeStyle = color || (flat ? '#9aa4b0' : '#646d79'); g.stroke();
    g.beginPath(); g.moveTo(-4, flat ? -6 : -1.2); g.lineTo(4, flat ? -6 : -1.2); g.lineWidth = 1.4; g.strokeStyle = '#eef3f8cc'; g.stroke();
    g.restore();
  },

  // "line" comes from chainPoints (head first). skip = room taken by the hook's handle and eye.
  chain(g, line, paint, skip = 30) {
    for (let i = line.length - 2; i > 0; i--) {
      if (line[i].d < skip) continue;
      const a = line[i - 1], b = line[i + 1];
      this.link(g, line[i].x, line[i].y, Math.atan2(a.y - b.y, a.x - b.x), i % 2, paint && paint[(i >> 1) % paint.length]);
    }
  },

  // Small item pictures for the shop, the HUD and the scoreboard (cached as data URLs)
  icons: {},
  icon(id) {
    if (this.icons[id]) return this.icons[id];
    const c = document.createElement('canvas'); c.width = c.height = 96;
    const g = c.getContext('2d'); g.scale(2, 2); g.translate(24, 24); g.lineJoin = 'round'; g.lineWidth = 3.4; g.strokeStyle = INK;
    const hookIcon = () => { g.save(); g.translate(-3, -4); g.scale(0.5, 0.5); this.hook(g); g.restore(); };
    const draw = {
      dagger() { this.shape(g, '#c9d1da', [[-2, -20], [5, -13], [5, 6], [-2, 9]], true); this.shape(g, '#8a6a3a', [[-10, 6], [12, 6], [12, 11], [-10, 11]]); this.shape(g, '#5a3a22', [[-1, 11], [5, 11], [5, 20], [-1, 20]]); },
      armor() { this.shape(g, '#8b95a1', [[-17, -14], [-8, -19], [8, -19], [17, -14], [14, 10], [0, 19], [-14, 10]], true); this.line(g, 0, -18, 0, 17, 3, INK); for (const [x, y] of [[-9, -8], [9, -8]]) { g.fillStyle = INK; g.beginPath(); g.arc(x, y, 1.8, 0, 7); g.fill(); } },
      boots() { this.shape(g, '#7a4e2a', [[-10, -17], [3, -17], [3, 1], [17, 6], [17, 15], [-10, 15]], true); this.shape(g, '#2a1c14', [[-10, 12], [17, 12], [17, 17], [-10, 17]]); },
      potion() { this.shape(g, '#8fc4cc', [[-5, -16], [5, -16], [5, -8], [15, 9], [10, 18], [-10, 18], [-15, 9], [-5, -8]]); this.shape(g, '#d8483a', [[-12, 5], [12, 5], [10, 15], [-10, 15]]); this.shape(g, '#8a5f33', [[-6, -21], [6, -21], [6, -15], [-6, -15]]); },
      hrange() { hookIcon(); this.shape(g, '#f6d78a', [[8, -14], [18, -8], [8, -2]]); this.shape(g, '#f6d78a', [[-2, -14], [8, -8], [-2, -2]]); },
      hspeed() { hookIcon(); for (const y of [-14, -6, 2]) this.line(g, -22, y, -10, y, 3, '#f6d78a'); },
      hcd() { hookIcon(); this.ell(g, 12, 12, 9, 9, '#f1e6c8'); this.line(g, 12, 12, 12, 6, 2.4, INK); this.line(g, 12, 12, 16, 14, 2.4, INK); },
      charm() { this.ell(g, 0, 0, 17, 17, '#c9923a'); this.shape(g, '#8fe3ea', [[-9, -9], [9, -9], [9, 2], [0, 12], [-9, 2]]); this.line(g, 0, -9, 0, 11, 2.4, INK); }
    };
    draw[id].call(this);
    return this.icons[id] = c.toDataURL();
  },

  stall(g, x, y, team, t) {
    const T = this.team[team];
    g.save(); g.translate(x, y); g.lineJoin = 'round';
    g.setLineDash([14, 12]); g.strokeStyle = T.main + 'aa'; g.lineWidth = 5; g.beginPath(); g.arc(0, 10, CFG.shopRadius, 0, 7); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#0003'; g.fillRect(-56, -14, 124, 66);
    for (const sx of [-54, 54]) this.shape(g, '#5a3a22', [[sx - 4, -50], [sx + 4, -50], [sx + 4, 4], [sx - 4, 4]]);
    this.shape(g, '#8a5f33', [[-56, 2], [56, 2], [56, 36], [-56, 36]], true);
    this.shape(g, '#a9763d', [[-60, -4], [60, -4], [56, 6], [-56, 6]]);
    [['#d8483a', -36], ['#8fc4cc', -12], ['#e8b04a', 12], ['#8b95a1', 36]].forEach(([c, bx]) => this.shape(g, c, [[bx - 6, -20], [bx + 6, -20], [bx + 6, -4], [bx - 6, -4]]));
    for (let i = 0; i < 6; i++) this.shape(g, i % 2 ? '#efe6cf' : T.main, [[-60 + i * 20, -66], [-40 + i * 20, -66], [-44 + i * 20, -40 + Math.sin(t / 500 + i) * 1.5], [-64 + i * 20, -40]]);
    this.shape(g, '#c58d4e', [[-24, 40], [24, 40], [24, 58], [-24, 58]]);
    g.font = '15px Impact,"Arial Black",sans-serif'; g.textAlign = 'center'; g.fillStyle = INK; g.fillText('SHOP', 0, 54);
    g.restore();
  },

  crate(g, x, y, t) {
    const b = Math.sin(t / 350 + x) * 3;
    g.strokeStyle = '#ffffff55'; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y + 12, 38 + (t / 12 + x) % 10, 15, 0, 0, 7); g.stroke();
    g.save(); g.translate(x, y + b); g.lineJoin = 'round'; g.lineWidth = 3.5; g.strokeStyle = INK;
    g.fillStyle = '#0003'; g.fillRect(-26, -20, 60, 60);
    g.fillStyle = '#c58d4e'; g.fillRect(-29, -29, 58, 58); g.strokeRect(-29, -29, 58, 58);
    for (const yy of [-10, 9]) this.line(g, -29, yy, 29, yy, 2, '#8a5a2a');
    g.strokeStyle = '#8a5a2a'; g.lineWidth = 6; g.strokeRect(-23, -23, 46, 46);
    g.fillStyle = '#7e8794'; g.strokeStyle = INK; g.lineWidth = 3;
    for (const [cx, cy] of [[-29, -29], [29, -29], [-29, 29], [29, 29]]) { g.beginPath(); g.arc(cx, cy, 6, 0, 7); g.fill(); g.stroke(); }
    g.font = 'bold 30px Impact,"Arial Black",sans-serif'; g.textAlign = 'center'; g.lineWidth = 5; g.strokeText('?', 0, 11); g.fillStyle = '#f1e6c8'; g.fillText('?', 0, 11);
    g.restore();
  },

  mine(g, x, y, team, t) {
    const b = Math.sin(t / 420 + x) * 2;
    g.save(); g.translate(x, y + b); g.lineJoin = 'round'; g.lineWidth = 3.5; g.strokeStyle = INK;
    this.ell(g, 4, 26, 18, 6, '#0003');
    for (let i = 0; i < 8; i++) { g.save(); g.rotate(i * Math.PI / 4); this.poly(g, '#8c95a0', [[15, -5], [29, 0], [15, 5]]); g.restore(); }
    this.toon(g, 0, 0, 19, 19, '#4a4f58', '#2c3037');
    this.line(g, -19, 0, 19, 0, 3, '#2c3037');
    this.ell(g, 0, 0, 6, 6, t % 700 < 350 ? this.team[team].main : '#3a2a1e');
    g.restore();
  },

  barrels(g, x, y, r) {
    for (const [dx, dy, s] of [[-0.5, 0.45, 0.46], [0.52, -0.5, 0.42], [0, 0, 0.64]]) {
      const bx = x + dx * r, by = y + dy * r, br = s * r;
      g.fillStyle = '#0003'; g.beginPath(); g.arc(bx + 5, by + 8, br, 0, 7); g.fill();
      g.lineWidth = 3.5; g.strokeStyle = INK;
      this.toon(g, bx, by, br, br, '#b27a40', '#8a5a2a');
      this.ell(g, bx - br * 0.05, by - br * 0.05, br * 0.8, br * 0.8, '#c8914f');
      for (const o of [-0.35, 0.3]) this.line(g, bx - br * 0.7, by + br * o, bx + br * 0.7, by + br * o, 1.8, '#9c6a37');
      g.beginPath(); g.arc(bx, by, br * 0.9, 0, 7); g.lineWidth = 4; g.strokeStyle = '#4a4f58'; g.stroke(); g.strokeStyle = INK; g.lineWidth = 3.5;
    }
  },

  rock(g, x, y, r, t) {
    g.strokeStyle = '#ffffffaa'; g.lineWidth = 5; g.beginPath(); g.ellipse(x, y + 8, r + 14 + Math.sin(t / 400) * 3, r * 0.8 + 12, 0, 0, 7); g.stroke();
    const pts = [1, 0.86, 1.02, 0.9, 1.05, 0.88, 0.97, 1.04, 0.9].map((k, i) => [x + Math.cos(i * 0.698) * r * k, y + Math.sin(i * 0.698) * r * k * 0.9]);
    g.lineWidth = 4; g.strokeStyle = INK; g.lineJoin = 'round';
    this.poly(g, '#6f7d78', pts);
    this.poly(g, '#8e9c95', pts.slice(4).concat(pts.slice(0, 1)).map(([a, b]) => [a - r * 0.08, b - r * 0.12]).concat([[x - r * 0.1, y - r * 0.1]]));
    g.fillStyle = '#6f9b4f'; g.beginPath(); g.ellipse(x - r * 0.3, y - r * 0.3, r * 0.3, r * 0.14, -0.5, 0, 7); g.fill();
  },

  log(g, ax, ay, bx, by, w) {
    const len = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / len, ny = (bx - ax) / len;
    g.lineCap = 'round'; g.lineJoin = 'round';
    const stroke = (dx, dy, lw, color) => { g.beginPath(); g.moveTo(ax + dx, ay + dy); g.lineTo(bx + dx, by + dy); g.lineWidth = lw; g.strokeStyle = color; g.stroke(); };
    stroke(6, 10, w * 2, '#0003'); stroke(0, 0, w * 2 + 7, INK); stroke(0, 0, w * 2, '#8f5f30'); stroke(-w * 0.18, -w * 0.28, w * 1.2, '#b27a40'); stroke(-w * 0.3, -w * 0.5, w * 0.35, '#cf9a5d');
    for (const k of [0.3, 0.7]) {
      const cx = ax + (bx - ax) * k, cy = ay + (by - ay) * k;
      g.beginPath(); g.moveTo(cx + nx * w * 1.05, cy + ny * w * 1.05); g.lineTo(cx - nx * w * 1.05, cy - ny * w * 1.05);
      g.lineWidth = 10; g.strokeStyle = INK; g.stroke(); g.lineWidth = 5; g.strokeStyle = '#e6d3a0'; g.stroke();
    }
    g.lineWidth = 3.5; g.strokeStyle = INK;
    for (const [x, y] of [[ax, ay], [bx, by]]) { this.ell(g, x, y, w * 0.95, w * 0.95, '#d6a86a'); g.beginPath(); g.arc(x, y, w * 0.55, 0, 7); g.strokeStyle = '#a9763d'; g.lineWidth = 2.5; g.stroke(); g.beginPath(); g.arc(x, y, w * 0.22, 0, 7); g.stroke(); g.strokeStyle = INK; g.lineWidth = 3.5; }
  }
};
