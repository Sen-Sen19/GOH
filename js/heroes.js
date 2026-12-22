// One plain base fighter. Every distinct look comes from the skins in store.js.
const BASE = { skin: '#f2c094', hair: '#4a2c1c', pants: '#34405e', w: 17, h: 49 };
Art.fighter = function (g, p, t) {
  const n = +p.id.slice(1), H = BASE, T = this.team[p.team];
  const moving = !p.dead && (p.cmd.mx || p.cmd.my), side = Math.cos(p.aim) < 0 ? -1 : 1;
  const hop = moving ? Math.abs(Math.sin(p.walk)) : 0, idle = Math.sin(t / 330 + n);
  const hit = (p.flash || 0) * 1.4, thr = Math.max(0, p.anim || 0) / 0.3;
  const sq = (moving ? (0.5 - hop) * 0.16 : idle * 0.03) + hit;
  const body = Store.colors(p, 'body')?.[0] || T.main, bling = p.skin?.bling;
  const w = H.w, h = H.h, P = (c, pts) => this.poly(g, c, pts), E = (c, x, y, rx, ry = rx) => this.ell(g, x, y, rx, ry, c);
  g.save(); g.translate(p.x, p.y + 30);
  g.lineWidth = 3.2; g.strokeStyle = INK; g.lineJoin = 'round';
  g.fillStyle = '#0004'; g.beginPath(); g.ellipse(0, 2, w * (1.1 - hop * 0.3), 9, 0, 0, 7); g.fill();
  if (p.dead) g.rotate(side * 1.45);
  g.scale(side, 1);
  const hat = p.skin?.hat && p.skin.hat !== 'none' ? p.skin.hat : null, robe = Store.colors(p, 'robe'), shoe = p.skin?.shoes, sc = Store.colors(p, 'shoes');
  for (const s of [-1, 1]) this.limb(g, s * 6, -15 - hop * 8, s * 11 + (moving ? Math.cos(p.walk) * 9 * s : 0), -7 - (moving ? Math.max(0, Math.sin(p.walk) * s) * 9 : 0), 8, H.pants);
  for (const s of [-1, 1]) {
    const fx = s * 11 + (moving ? Math.cos(p.walk) * 9 * s : 0), fy = -4 - (moving ? Math.max(0, Math.sin(p.walk) * s) * 9 : 0);
    if (!sc) E('#3a2a1e', fx, fy, 10, 7);
    else if (shoe === 'flippers') { P(sc[0], [[fx - 8, fy - 5], [fx + 20, fy - 2], [fx + 17, fy + 3], [fx + 21, fy + 8], [fx - 8, fy + 6]]); this.line(g, fx, fy, fx + 14, fy + 2, 2, sc[1]); }
    else if (shoe === 'tabi') { E(sc[0], fx + 2, fy, 11, 6); this.line(g, fx - 6, fy - 5, fx + 6, fy - 5, 4, sc[1]); this.line(g, fx + 9, fy - 2, fx + 9, fy + 4, 2, sc[1]); }
    else if (shoe === 'bunny') { for (const d of [0, 6]) { this.ell(g, fx + 2 + d, fy - 11, 3, 8, sc[0], -.4); } E(sc[0], fx + 3, fy, 12, 8); E(sc[1], fx + 13, fy - 1, 3); g.fillStyle = INK; g.fillRect(fx + 6, fy - 4, 3, 3); }
    else if (shoe === 'skates') { P(sc[0], [[fx - 9, fy - 11], [fx + 3, fy - 11], [fx + 4, fy - 4], [fx + 13, fy - 1], [fx + 13, fy + 3], [fx - 9, fy + 3]]); for (const d of [-5, 8]) E(sc[1], fx + d, fy + 6, 4); }
    else if (shoe === 'rocket') { P(sc[1], [[fx - 9, fy - 6], [fx - 22 - (moving ? 8 : 0) - Math.sin(t / 50 + s) * 3, fy], [fx - 9, fy + 4]]); P(sc[0], [[fx - 9, fy - 13], [fx + 4, fy - 13], [fx + 5, fy - 3], [fx + 14, fy], [fx + 13, fy + 6], [fx - 9, fy + 6]]); E('#e8433a', fx - 2, fy - 5, 3); }
    else if (shoe === 'sneakers') { E(sc[0], fx + 2, fy - 1, 12, 7); P(sc[1], [[fx - 10, fy + 2], [fx + 14, fy + 2], [fx + 11, fy + 7], [fx - 8, fy + 7]]); }
    else { P(sc[0], [[fx - 9, fy - 12], [fx + 3, fy - 12], [fx + 4, fy - 3], [fx + 14, fy], [fx + 13, fy + 6], [fx - 9, fy + 6]]); this.line(g, fx - 8, fy - 8, fx + 2, fy - 8, 3, sc[1]); }
  }
  g.translate(0, -hop * 8); g.scale(1 + sq, 1 - sq); g.rotate(moving ? 0.09 : -thr * 0.18);
  this.limb(g, -10, -30, -w - 4, -18 + idle * 2, 7, body); E(H.skin, -w - 4, -17 + idle * 2, 6); // back arm
  drawCloak(this, g, p, w, h, hop, idle, t);
  g.beginPath(); g.moveTo(-12, -35); g.quadraticCurveTo(0, -39, 12, -35); g.lineTo(w, -13); g.quadraticCurveTo(0, -7, -w, -13); g.closePath();
  g.fillStyle = hit > 0 ? '#fff' : body; g.fill(); g.stroke();
  P('#2a1c14', [[-w + 1, -17], [w - 1, -17], [w, -12], [-w, -12]]); P('#ffd24a', [[2, -18], [10, -18], [10, -11], [2, -11]]); // belt
  if (robe) { // open robe that keeps the team color on its sash
    P(robe[0], [[-w - 1, -32], [w + 1, -32], [w + 9, -5], [6, -1], [3, -20], [0, -1], [-w - 10 - hop * 6, -4]]);
    this.line(g, -3, -30, 2, -18, 3, robe[1]); this.line(g, 9, -30, 4, -18, 3, robe[1]);
    this.line(g, -w - 7, -8, -5, -5, 3, robe[1]); this.line(g, 10, -5, w + 6, -8, 3, robe[1]);
    P(T.main, [[-w - 3, -22], [w + 3, -22], [w + 4, -15], [-w - 4, -15]]);
  }
  const ey = -h - 2, eyes = () => {
    const blink = (t / 3000 + n * .3) % 1 <= .04;
    for (const x of [6, 18]) {
      if (p.dead) { this.line(g, x - 3, ey - 3, x + 3, ey + 3, 2.5, INK); this.line(g, x + 3, ey - 3, x - 3, ey + 3, 2.5, INK); }
      else if (blink) this.line(g, x - 3, ey, x + 3, ey, 2.5, INK);
      else { g.fillStyle = INK; g.beginPath(); g.ellipse(x, ey, 3.2, 4.8, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 1, ey - 2, 1.5, 0, 7); g.fill(); }
    }
  };
  E(hit > 0 ? '#fff' : H.skin, 6, ey, 21, 20);
  eyes();
  g.fillStyle = '#e8786a80'; for (const x of [1, 23]) { g.beginPath(); g.ellipse(x, ey + 8, 4, 2.5, 0, 0, 7); g.fill(); }
  g.beginPath(); g.arc(13, ey + 7, 4, .3, 2.8); g.lineWidth = 2.5; g.stroke(); g.lineWidth = 4;
  // hair: swept fringe over the top and back of the head (flattened under a hat)
  g.beginPath(); g.moveTo(-14, ey + 9); g.quadraticCurveTo(-22, ey - 24, 8, ey - 23); g.quadraticCurveTo(28, ey - 21, 27, ey - 6);
  g.quadraticCurveTo(17, ey - 8, 13, ey - 15); g.quadraticCurveTo(8, ey - 7, -3, ey - 8); g.quadraticCurveTo(-6, ey + 3, -14, ey + 9);
  g.fillStyle = H.hair; g.fill(); g.stroke();
  if (!hat) P(H.hair, [[2, ey - 21], [1, ey - 31], [12, ey - 23]]);
  P(T.main, [[-7, -34], [13, -34], [6, -26]]); // team scarf
  if (hat) {
    const y = ey - 15;
    if (hat === 'pirate') { P('#20202a', [[-22, y], [-14, y - 18], [6, y - 24], [26, y - 18], [34, y], [6, y - 6]]); E('#f1e6c8', 6, y - 13, 5); }
    if (hat === 'tophat') { P('#20202a', [[-9, y - 30], [21, y - 30], [19, y - 2], [-7, y - 2]]); P('#c4262e', [[-8, y - 11], [20, y - 11], [19, y - 5], [-7, y - 5]]); P('#20202a', [[-20, y - 4], [32, y - 4], [30, y + 2], [-18, y + 2]]); }
    if (hat === 'wizard') { P('#3b4fb0', [[-14, y], [0, y - 22], [-12, y - 42], [12, y - 28], [27, y]]); P('#3b4fb0', [[-24, y - 1], [36, y - 1], [32, y + 5], [-20, y + 5]]); E('#ffe66d', 6, y - 13, 4); }
    if (hat === 'party') { P('#ff4ad8', [[-8, y], [8, y - 40], [22, y]]); this.line(g, -2, y - 12, 17, y - 12, 4, '#ffe66d'); E('#4ac8ff', 8, y - 42, 6); }
    if (hat === 'chef') { P('#fff', [[-10, y], [-18, y - 20], [-5, y - 18], [6, y - 34], [17, y - 18], [30, y - 22], [23, y]]); P('#e4e0d4', [[-10, y - 5], [23, y - 5], [23, y + 2], [-10, y + 2]]); }
    if (hat === 'cowboy') { P('#8a5a2e', [[-11, y - 1], [-7, y - 24], [6, y - 18], [19, y - 24], [23, y - 1]]); P('#8a5a2e', [[-28, y - 10], [-12, y - 3], [24, y - 3], [40, y - 10], [30, y + 4], [-18, y + 4]]); this.line(g, -9, y - 7, 21, y - 7, 4, '#3a2a1e'); }
    if (hat === 'santa') { P('#d9262e', [[-13, y], [0, y - 28], [16, y - 30], [-14 - hop * 6, y - 34], [-24, y - 18], [-8, y - 24], [25, y]]); P('#fff', [[-17, y - 4], [29, y - 4], [29, y + 4], [-17, y + 4]]); E('#fff', -24, y - 17 + idle * 2, 7); }
    if (hat === 'viking') { for (const s of [-1, 1]) P('#f1e6c8', [[6 + s * 18, y - 4], [6 + s * 36, y - 14], [6 + s * 33, y - 34], [6 + s * 27, y - 18], [6 + s * 17, y - 14]]); P('#8b95a1', [[-15, y + 2], [-12, y - 16], [6, y - 24], [24, y - 16], [27, y + 2]]); P('#c9923a', [[-16, y - 3], [28, y - 3], [28, y + 4], [-16, y + 4]]); }
    if (hat === 'crown') { P('#ffd24a', [[-13, y + 2], [-16, y - 20], [-4, y - 10], [6, y - 25], [16, y - 10], [28, y - 20], [25, y + 2]]); E('#e8433a', 6, y - 5, 4); }
  }
  if (bling === 'chain') { g.beginPath(); g.arc(3, -33, 11, .35, 2.75); g.lineWidth = 3; g.strokeStyle = '#ffd24a'; g.stroke(); g.lineWidth = 2; g.strokeStyle = INK; E('#ffd24a', 3, -22, 4); g.lineWidth = 3.2; g.strokeStyle = INK; }
  if (bling === 'shades') { P('#14141c', [[-8, ey - 7], [28, ey - 7], [25, ey + 5], [13, ey + 5], [10, ey - 2], [7, ey + 5], [-5, ey + 5]]); }
  if (bling === 'halo') { g.beginPath(); g.ellipse(6, ey - 44 + idle * 2, 20, 6, 0, 0, 7); g.lineWidth = 6; g.strokeStyle = '#ffe66d'; g.stroke(); g.lineWidth = 3.2; g.strokeStyle = INK; }
  if (bling === 'horns') for (const s of [-1, 1]) P('#d9363e', [[6 + s * 14, ey - 18], [6 + s * 30, ey - 40], [6 + s * 22, ey - 12]]);
  const reach = w + 6 + thr * 22, a = Math.atan2(Math.sin(p.aim), Math.abs(Math.cos(p.aim)));
  const hx = Math.cos(a) * reach, hy = -22 + Math.sin(a) * (10 + thr * 20);
  this.limb(g, 9, -30, hx, hy, 7, body);
  E(H.skin, hx, hy, 7.5);
  g.restore();
  p._hand = { x: p.x + hx * side, y: p.y + 30 + hy - hop * 8 };
};

// Cloaks hang behind the body and swing out as you run
function drawCloak(art, g, p, w, h, hop, idle, t) {
  const id = p.skin?.cloak, c = Store.colors(p, 'cloak');
  if (!c) return;
  const sway = hop * 12 + idle * 3, top = -32, far = -w - 34 - sway;
  const hem = id === 'shadow' ? [[far, -4], [far + 8, -14], [far + 14, 0], [far + 22, -12], [-12, -2]]
    : id === 'flame' ? [[far - 6, -26], [far + 6, -18], [far - 2, -2], [far + 16, -10], [far + 18, 4], [-10, -4]]
    : id === 'leaf' ? [[far, -16], [far + 12, -11], [far + 7, 1], [far + 24, -3], [-10, 2]]
    : [[far, -6 + idle * 4], [far + 12, 1], [-8, -2]];
  art.poly(g, c[0], [[8, top], [-11, top - 2], [-w - 14, -26], ...hem, [8, -10]]);
  if (id === 'cape' || id === 'flame') art.line(g, -w - 4, -h * .6, far + 14, -12, 4, c[1]);
  if (id === 'shadow') art.line(g, -w - 6, -h * .55, far + 10, -12, 3, c[1]);
  if (id === 'leaf') for (const d of [.3, .65]) art.line(g, -12 + (far + 14) * d, top + 40 * d, -4 + (far + 14) * d, top + 54 * d, 4, c[1]);
  if (id === 'royal') { art.line(g, far + 3, -5 + idle * 4, -10, -3, 9, c[1]); g.fillStyle = INK; for (let i = 0; i < 3; i++) g.fillRect(far + 9 + i * 10, -6, 3, 4); }
  if (id === 'galaxy') for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#fff' : c[1]; g.beginPath(); g.arc(-w - 2 - (i * 11 % (18 + sway)), -38 + i * 6.5, 1.4 + (Math.sin(t / 200 + i * 2) + 1) * .8, 0, 7); g.fill(); }
}
