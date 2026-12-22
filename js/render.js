const cv = document.getElementById('cv'), g = cv.getContext('2d');
let wantRotate = false, dpr = 1, W = 0, H = 0, ground = null;

function resize() {
  dpr = Math.min(devicePixelRatio || 1, 2);
  view.rot = wantRotate && innerHeight > innerWidth;
  W = view.rot ? innerHeight : innerWidth; H = view.rot ? innerWidth : innerHeight;
  document.body.classList.toggle('rot', view.rot);
  Object.assign(document.body.style, { width: W + 'px', height: H + 'px', left: view.rot ? innerWidth + 'px' : '0' });
  cv.width = W * dpr; cv.height = H * dpr;
}

const text = (str, x, y, px, color, stroke = 6) => {
  g.font = `${px}px Impact,"Arial Black","Trebuchet MS",sans-serif`; g.textAlign = 'center'; g.lineJoin = 'round';
  g.lineWidth = stroke; g.strokeStyle = INK; g.strokeText(str, x, y);
  g.fillStyle = color; g.fillText(str, x, y);
};
const dot = (x, y, r, color) => { g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };

function plate(p, x, y) {
  g.font = 'bold 21px "Trebuchet MS",sans-serif'; g.textAlign = 'center';
  const w = g.measureText(p.name).width + 24;
  g.fillStyle = INK + 'e0'; g.fillRect(x - w / 2, y - 17, w, 26);
  g.fillStyle = Art.team[p.team].main; g.fillRect(x - w / 2, y - 17, 7, 26);
  g.fillStyle = '#f1e6c8'; g.fillText(p.name, x + 3, y + 3);
}

// The static ground is painted once: wooden docks, team zones, barrels and logs
function buildGround() {
  const c = document.createElement('canvas'); c.width = CFG.w; c.height = CFG.h;
  const x = c.getContext('2d'), [r0, r1] = CFG.river;
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  x.lineJoin = x.lineCap = 'round';
  const tones = ['#c99a5b', '#bf8f52', '#d3a466', '#b5844a'];
  for (const [from, to, team] of [[0, r0, 0], [r1, CFG.w, 1]]) {
    x.fillStyle = '#6d4a29'; x.fillRect(from, 0, to - from, CFG.h);
    for (let y = 0; y < CFG.h; y += 46) {
      let px = from - rnd() * 200;
      while (px < to) {
        const len = 170 + rnd() * 160, a = Math.max(from, px), b = Math.min(to, px + len);
        x.fillStyle = tones[Math.floor(rnd() * 4)]; x.fillRect(a, y + 1, b - a - 2, 44);
        x.fillStyle = '#ffffff22'; x.fillRect(a, y + 1, b - a - 2, 4);
        x.fillStyle = '#00000012'; x.fillRect(a + 10, y + 18 + rnd() * 10, (b - a) * 0.6, 2);
        x.fillStyle = '#3a2a1e'; for (const nx of [a + 8, b - 12]) if (nx > from && nx < to) { x.beginPath(); x.arc(nx, y + 23, 2.4, 0, 7); x.fill(); }
        px += len;
      }
    }
    // painted team zone with an anchor
    const zx = team ? CFG.w - CFG.baseWidth : 0, cx = zx + CFG.baseWidth / 2, cy = CFG.h / 2, col = Art.team[team].main;
    x.fillStyle = col + '3a'; x.fillRect(zx, 0, CFG.baseWidth, CFG.h);
    x.setLineDash([26, 18]); x.strokeStyle = col; x.lineWidth = 6; x.globalAlpha = 0.7;
    x.beginPath(); const lx = team ? zx : zx + CFG.baseWidth; x.moveTo(lx, 0); x.lineTo(lx, CFG.h); x.stroke(); x.setLineDash([]);
    x.lineWidth = 14; x.beginPath(); x.moveTo(cx, cy - 60); x.lineTo(cx, cy + 70); x.moveTo(cx - 34, cy - 30); x.lineTo(cx + 34, cy - 30);
    x.moveTo(cx - 60, cy + 20); x.quadraticCurveTo(cx - 55, cy + 75, cx, cy + 75); x.quadraticCurveTo(cx + 55, cy + 75, cx + 60, cy + 20); x.stroke();
    x.beginPath(); x.arc(cx, cy - 76, 16, 0, 7); x.stroke(); x.globalAlpha = 1;
    // edge beam, pilings and rope
    const edge = team ? r1 : r0 - 28;
    x.fillStyle = INK; x.fillRect(edge - 3, 0, 34, CFG.h); x.fillStyle = '#6d4a29'; x.fillRect(edge, 0, 28, CFG.h);
    x.fillStyle = '#8a5f33'; x.fillRect(edge, 0, 28, 6);
    const post = team ? r1 + 14 : r0 - 14;
    for (let y = 0; y <= CFG.h; y += 130) {
      x.lineWidth = 7; x.strokeStyle = INK; x.beginPath(); x.moveTo(post, y); x.quadraticCurveTo(post + (team ? 10 : -10), y + 65, post, y + 130); x.stroke();
      x.lineWidth = 3.5; x.strokeStyle = '#e6d3a0'; x.stroke();
      x.strokeStyle = INK; x.lineWidth = 3.5; Art.ell(x, post, y, 12, 12, '#8a5f33'); x.fillStyle = '#5a3a22'; x.beginPath(); x.arc(post, y, 4, 0, 7); x.fill();
    }
  }
  for (const [ax, ay, bx, by, t] of CFG.walls) {
    if (ax > r0 && ax < r1) continue; // the river rock is drawn live
    if (ax === bx && ay === by) Art.barrels(x, ax, ay, t); else Art.log(x, ax, ay, bx, by, t);
  }
  return c;
}

const camAxis = (pos, screen, world) => screen >= world * view.s ? (screen - world * view.s) / 2
  : Math.min(0, Math.max(screen - world * view.s, screen / 2 - pos * view.s));

function water(now) {
  const [r0, r1] = CFG.river;
  g.fillStyle = '#2a8a8c'; g.fillRect(r0, 0, r1 - r0, CFG.h);
  g.fillStyle = '#00000026'; g.fillRect(r0, 0, 34, CFG.h); g.fillRect(r1 - 34, 0, 34, CFG.h);
  g.lineCap = 'round';
  for (let i = 0; i < 34; i++) {
    const x = r0 + 40 + (i * 97) % (r1 - r0 - 100), y = (i * 211 + now * CFG.crateSpeed / 1000) % (CFG.h + 60) - 30;
    g.strokeStyle = i % 3 ? '#9ad6cb66' : '#0a4a5533'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 20, y + 12, x + 44, y); g.stroke();
  }
  for (const [x, dir] of [[r0, -1], [r1, 1]]) for (const [w, a] of [[8, 'cc'], [4, '88']]) {
    g.beginPath(); g.strokeStyle = '#ffffff' + a; g.lineWidth = w;
    for (let y = 0; y <= CFG.h; y += 22) { const xx = x + dir * (4 - w) + Math.sin(y * 0.05 + now / 500 + w) * 6 * -dir; y ? g.lineTo(xx, y) : g.moveTo(xx, y); }
    g.stroke();
  }
}

function burst(f) {
  const prog = 1 - f.life / f.max, R = (f.small ? 22 : 56) * (0.45 + prog), n = 9;
  g.globalAlpha = 1 - prog * 0.8; g.beginPath();
  for (let i = 0; i < n * 2; i++) { const r = i % 2 ? R * 0.45 : R, a = i * Math.PI / n + f.x; i ? g.lineTo(f.x + Math.cos(a) * r, f.y + Math.sin(a) * r) : g.moveTo(f.x + r, f.y); }
  g.closePath(); g.fillStyle = f.small ? '#f1e6c8' : '#ffd24a'; g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke(); g.globalAlpha = 1;
}

function drawFighter(p, me, now) {
  if (p === me) { g.strokeStyle = '#f6d78a'; g.lineWidth = 5; g.beginPath(); g.ellipse(p.x, p.y + 32, 42, 17, 0, 0, 7); g.stroke(); }
  else { g.strokeStyle = Art.team[p.team].main + 'bb'; g.lineWidth = 4; g.beginPath(); g.ellipse(p.x, p.y + 32, 38, 15, 0, 0, 7); g.stroke(); }
  g.save(); g.globalAlpha = p.smoke ? 0.25 : p.shield && !p.dead ? 0.6 : 1;
  Art.fighter(g, p, now); g.restore();
  if (p.guard || p.deflect) {
    g.strokeStyle = p.deflect ? '#b48cf0' : '#8fe3ea'; g.lineWidth = 6;
    g.setLineDash(p.deflect ? [18, 12] : []); g.lineDashOffset = -now / 20;
    g.beginPath(); g.ellipse(p.x, p.y + 4, 54, 62, 0, 0, 7); g.stroke(); g.setLineDash([]);
  }
  if (p.dead) return;
  const tall = p.skin?.char === 'tide' || p.skin?.char === 'shroom' ? 30 : 0; // lift the labels above big hair and caps
  g.save(); g.translate(0, -tall);
  plate(p, p.x, p.y - 82);
  if (Game.isTop(p)) { g.lineWidth = 4; g.strokeStyle = INK; const y = p.y - 120 + Math.sin(now / 250) * 3;
    Art.poly(g, '#ffd24a', [[p.x - 20, y], [p.x - 24, y - 24], [p.x - 9, y - 12], [p.x, y - 30], [p.x + 9, y - 12], [p.x + 24, y - 24], [p.x + 20, y]]); }
  if (p.hp !== undefined) { // health bar
    const max = Game.maxHp(p), w = 74, f = Math.max(0, p.hp / max);
    g.fillStyle = INK; g.fillRect(p.x - w / 2 - 3, p.y - 62, w + 6, 12);
    g.fillStyle = f > 0.5 ? '#7fbf5a' : f > 0.25 ? '#e0b030' : '#d9482f'; g.fillRect(p.x - w / 2, p.y - 59, w * f, 6);
    g.fillStyle = INK; for (let x = 25; x < max; x += 25) g.fillRect(p.x - w / 2 + w * x / max - 1, p.y - 59, 2, 6);
  }
  g.restore();
  if (p.stun > 0 || p.hookedBy) for (let i = 0; i < 3; i++) { // dizzy stars
    const a = now / 180 + i * 2.1, sx = p.x + Math.cos(a) * 24, sy = p.y - 99 + Math.sin(a) * 6;
    Art.poly(g, '#f6d78a', [[sx, sy - 7], [sx + 2.5, sy - 2], [sx + 7, sy], [sx + 2.5, sy + 2], [sx, sy + 7], [sx - 2.5, sy + 2], [sx - 7, sy], [sx - 2.5, sy - 2]]);
  }
}

// Visual memory per player (kept here because online guests receive fresh hook objects)
const chainFx = {};
function drawChain(p) {
  const h = p.hook, pts = [p._hand || { x: p.x, y: p.y + 2 }, ...h.path, h], now = performance.now();
  const held = h.target ? Game.byId(h.target) : null, loaded = !!(held || h.load);
  const m = chainFx[p.id] || (chainFx[p.id] = {});
  if (held && m.held !== held.id) { // the bite: sparks, a jolt that ripples down the chain, screen shake
    m.at = now;
    Juice.add(h.x, h.y, '#ffd24a', 14, 340); Juice.add(h.x, h.y, '#ffffff', 8, 220);
    if (p.id === Game.myId || held.id === Game.myId) Juice.power = Math.max(Juice.power || 0, 12);
  }
  m.held = held?.id;
  const jolt = held ? Math.max(0, 1 - (now - m.at) / 350) * 14 : 0;
  const amp = !h.back ? 5 + 13 * Math.max(0, 1 - h.dist / h.range) : loaded ? 1.6 + jolt : 9;
  const line = Art.chainPoints(pts, 11, amp, now / (loaded ? 18 : 45));
  const paint = Store.colors(p, 'hook');
  Art.chain(g, line, paint);
  if (h.back && loaded && Math.random() < .4) Juice.add(pts[0].x, pts[0].y, '#ffe9a0', 2, 150, 4, 200); // links grinding into the hand
  const fire = p.streak >= CFG.flameStreak;
  if (fire) { // glowing flame over the chain
    g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = g.lineJoin = 'round';
    for (const [w, c] of [[22, '#ff3b0066'], [12, '#ff8a00aa'], [5, '#ffe14d']]) {
      g.lineWidth = w + Math.sin(performance.now() / 60) * 2; g.strokeStyle = c;
      g.beginPath(); line.forEach((q, i) => i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y)); g.stroke();
    }
    g.restore();
    pts.slice(1).forEach((b, i) => { const a = pts[i], k = Math.random(); Juice.add(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, k > .5 ? '#ff8a00' : '#ffd24a', 1, 40, 7, 70); });
    Juice.add(h.x, h.y, '#ff5a1f', 3, 90, 10, 60);
  }
  const from = pts[pts.length - 2], ang = Math.atan2(h.y - from.y, h.x - from.x);
  if (!h.back) { g.globalAlpha = 0.35; for (const o of [-9, 0, 9]) Art.line(g, h.x - Math.cos(ang) * 30 - Math.sin(ang) * o, h.y - Math.sin(ang) * 30 + Math.cos(ang) * o, h.x - Math.cos(ang) * 70 - Math.sin(ang) * o, h.y - Math.sin(ang) * 70 + Math.cos(ang) * o, 3, '#f1e6c8'); g.globalAlpha = 1; }
  g.save(); g.translate(h.x, h.y); g.rotate(ang); g.scale(1.2, 1.2); Art.hook(g); g.restore();
  if (held) wrapChain(held, paint);
}

// Two turns of chain around the front of whoever got caught
function wrapChain(t, paint) {
  for (const [dy, tilt] of [[-4, .22], [14, -.18]]) for (let i = 0; i <= 8; i++) {
    const a = i / 8 * Math.PI, x = Math.cos(a) * 29, y = Math.sin(a) * 10;
    Art.link(g, t.x + x, t.y + dy + y + x * tilt, Math.atan2(Math.cos(a) * 10, -Math.sin(a) * 29) + tilt, i % 2, paint && paint[0]);
  }
}

function menuPlayers(now) {
  const mk = (i, team, x, y, aim) => ({ id: 'p' + i, team, x, y, aim, walk: 0, cmd: { mx: 0, my: 0 }, anim: Math.max(0, 0.3 - ((now + i * 700) % 3200) / 1000), dead: false, shield: 0, hook: null, name: '' });
  const [r0, r1] = CFG.river;
  return [mk(0, 0, r0 - 130, 640, 0), mk(1, 1, r1 + 130, 700, Math.PI), mk(2, 0, r0 - 260, 800, 0.2), mk(3, 1, r1 + 260, 560, 3), mk(4, 0, r0 - 70, 860, 0)];
}

function draw() {
  const now = performance.now(), menu = Game.state === 'menu', me = menu ? null : Game.me();
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = '#2a8a8c'; g.fillRect(0, 0, W, H);
  if (!menu && !me) return;
  const [r0, r1] = CFG.river;
  view.s = menu ? H / 560 : Math.max(H / 820, W / 1900);
  const fx = menu ? CFG.w / 2 : me.x, fy = menu ? 730 : me.y;
  view.ox = camAxis(fx, W, CFG.w); view.oy = camAxis(fy, H, CFG.h);
  if (!menu) Juice.watch(Game.players);
  const [kx, ky] = Juice.shake();
  g.translate(view.ox + kx, view.oy + ky); g.scale(view.s, view.s);

  water(now);
  for (const [a, b] of [[0, r0], [r1, CFG.w]]) g.drawImage(ground, a, 0, b - a, CFG.h, a, 0, b - a, CFG.h);
  if (!menu) for (const team of [0, 1]) { const s = Game.stall(team); Art.stall(g, s.x, s.y, team, now); }
  for (const w of CFG.walls) if (w[0] > r0 && w[0] < r1) Art.rock(g, w[0], w[1], w[4], now);
  const crates = menu ? [0, 1, 2].map(i => ({ x: 1140 + i * 90, y: (now * CFG.crateSpeed / 1000 + i * 520) % CFG.h })) : Game.crates;
  for (const c of crates) Art.crate(g, c.x, c.y, now);
  for (const q of Game.traps) { g.globalAlpha = .75; dot(q.x, q.y, q.kind === 'shadow' ? 70 : 28, q.team ? '#dc4a3088' : '#3a62c488'); text({ web: '🕸️', bear: '🪤', shadow: '🌀' }[q.kind], q.x, q.y + 10, 30, '#fff', 3); g.globalAlpha = 1; }
  for (const m of Game.mines) Art.mine(g, m.x, m.y, m.team, now);
  g.lineWidth = 3.5; g.strokeStyle = INK;

  if (me && !me.dead && (Input.aiming || document.body.classList.contains('desktop'))) {
    const a = Input.aiming ? Input.drag : Input.aim, range = CFG.hookRange * (me.long ? 1.5 : 1);
    const ghost = { x: me.x, y: me.y, dx: Math.cos(a), dy: Math.sin(a), path: [] };
    for (let d = 0; d < range; d += 15) bounce(ghost, 15);
    g.strokeStyle = Input.cancelled ? '#ff3b3b88' : '#f1e6c866'; g.lineWidth = 4; g.setLineDash([16, 10]);
    g.beginPath(); g.moveTo(me.x, me.y);
    for (const q of [...ghost.path, ghost]) g.lineTo(q.x, q.y);
    g.stroke(); g.setLineDash([]);
  }

  const players = menu ? menuPlayers(now) : Game.players;
  for (const p of players) if (p.hook) { drawChain(p); const l = p.hook.load; if (l) l.team === undefined ? Art.crate(g, l.x, l.y, now) : Art.mine(g, l.x, l.y, l.team, now); }
  players.filter(p => !p.dead || p.dragged).sort((a, b) => a.y - b.y).forEach(p => drawFighter(p, me, now));
  for (const f of Game.fx) { if (f.burst) burst(f); else if (!f.feed && !f.banner && !f.chat) text(f.text, f.x, f.y - (0.8 - f.life) * 50, 36, f.color); }

  for (const f of Game.fx) if (f.chat && f.team === me?.team) { const p = Game.byId(f.pid); if (p) text(f.text, p.x, p.y - 155, 30, '#fff'); }
  Juice.draw(g);
  // Screen-space overlay
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const vg = g.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, Math.max(W, H) * 0.75);
  vg.addColorStop(0, '#00000000'); vg.addColorStop(1, '#00000059'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
  if (menu) return;
  Game.fx.filter(f => f.feed).slice(-3).forEach((f, i) => text(f.text, W / 2, 70 + i * 20, 17, f.color, 4));
  const big = Game.fx.filter(f => f.banner).pop();
  if (big) text(big.text, W / 2, H * 0.28, Math.min(W / 18, 34) * (1 + Math.max(0, big.life - 2.2)), big.color, 7);
  if (me.dead) text(`Back in ${Math.ceil(me.wait)}`, W / 2, H / 2, 40, '#f1e6c8');
  if (Game.state === 'countdown') text(Math.ceil(Game.count), W / 2, H / 2 + 40, 110, '#f6d78a', 10);
}
