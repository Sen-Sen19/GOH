// One body shared by every character. A character only changes the head; skins go on top.
const CHARS = { shark: '#7f9db5', elder: '#e9bd98', pirate: '#d99a6c',
  fisher: '#d9a07a', viking: '#eab08c', witch: '#a9d67a', frog: '#6fbf4f', robot: '#aeb8c2', skeleton: '#efe9d6', octopus: '#c05ac8', ghost: '#cfeee8', magma: '#4a2a28', tide: '#e3a57e', shroom: '#f7cdb0' }; // face colors that differ from the default
const SUIT = { tide: '#1c5f8a', shroom: '#ff8fbe' }, BOOT = { tide: '#ffcf4a', shroom: '#c2457a' }, HAND = { tide: '#ffcf4a' };
const BASE = { skin: '#f2c094', hair: '#4a2c1c', pants: '#34405e', w: 17, h: 55 };
Art.fighter = function (g, p, t) {
  const n = +p.id.slice(1), who = p.skin?.char || 'sailor', H = { ...BASE, skin: CHARS[who] || BASE.skin }, T = this.team[p.team];
  const moving = !p.dead && (p.cmd.mx || p.cmd.my), side = Math.cos(p.aim) < 0 ? -1 : 1;
  const hop = moving ? Math.abs(Math.sin(p.walk)) : 0, idle = Math.sin(t / 330 + n);
  const hit = (p.flash || 0) * 1.4, thr = Math.max(0, p.anim || 0) / 0.3;
  const sq = (moving ? (0.5 - hop) * 0.16 : idle * 0.03) + hit;
  const body = Store.colors(p, 'body')?.[0] || SUIT[who] || T.main, bling = p.skin?.bling;
  const w = H.w, h = H.h, P = (c, pts) => this.poly(g, c, pts), E = (c, x, y, rx, ry = rx) => this.ell(g, x, y, rx, ry, c);
  g.save(); g.translate(p.x, p.y + 30);
  g.lineWidth = 3.2; g.strokeStyle = INK; g.lineJoin = 'round';
  g.fillStyle = '#0004'; g.beginPath(); g.ellipse(0, 2, w * (1.1 - hop * 0.3), 9, 0, 0, 7); g.fill();
  if (p.dead) g.rotate(side * 1.45);
  g.scale(side, 1);
  const hat = p.skin?.hat && p.skin.hat !== 'none' ? p.skin.hat : null, robe = Store.colors(p, 'robe'), shoe = p.skin?.shoes, sc = Store.colors(p, 'shoes');
  for (const s of [-1, 1]) this.limb(g, s * 6, -21 - hop * 8, s * 11 + (moving ? Math.cos(p.walk) * 9 * s : 0), -7 - (moving ? Math.max(0, Math.sin(p.walk) * s) * 9 : 0), 8, H.pants);
  for (const s of [-1, 1]) {
    const fx = s * 11 + (moving ? Math.cos(p.walk) * 9 * s : 0), fy = -4 - (moving ? Math.max(0, Math.sin(p.walk) * s) * 9 : 0);
    if (!sc) E(BOOT[who] || '#3a2a1e', fx, fy, 10, 7);
    else if (shoe === 'flippers') { P(sc[0], [[fx - 8, fy - 5], [fx + 20, fy - 2], [fx + 17, fy + 3], [fx + 21, fy + 8], [fx - 8, fy + 6]]); this.line(g, fx, fy, fx + 14, fy + 2, 2, sc[1]); }
    else if (shoe === 'tabi') { E(sc[0], fx + 2, fy, 11, 6); this.line(g, fx - 6, fy - 5, fx + 6, fy - 5, 4, sc[1]); this.line(g, fx + 9, fy - 2, fx + 9, fy + 4, 2, sc[1]); }
    else if (shoe === 'bunny') { for (const d of [0, 6]) { this.ell(g, fx + 2 + d, fy - 11, 3, 8, sc[0], -.4); } E(sc[0], fx + 3, fy, 12, 8); E(sc[1], fx + 13, fy - 1, 3); g.fillStyle = INK; g.fillRect(fx + 6, fy - 4, 3, 3); }
    else if (shoe === 'skates') { P(sc[0], [[fx - 9, fy - 11], [fx + 3, fy - 11], [fx + 4, fy - 4], [fx + 13, fy - 1], [fx + 13, fy + 3], [fx - 9, fy + 3]]); for (const d of [-5, 8]) E(sc[1], fx + d, fy + 6, 4); }
    else if (shoe === 'rocket') { P(sc[1], [[fx - 9, fy - 6], [fx - 22 - (moving ? 8 : 0) - Math.sin(t / 50 + s) * 3, fy], [fx - 9, fy + 4]]); P(sc[0], [[fx - 9, fy - 13], [fx + 4, fy - 13], [fx + 5, fy - 3], [fx + 14, fy], [fx + 13, fy + 6], [fx - 9, fy + 6]]); E('#e8433a', fx - 2, fy - 5, 3); }
    else if (shoe === 'sneakers') { E(sc[0], fx + 2, fy - 1, 12, 7); P(sc[1], [[fx - 10, fy + 2], [fx + 14, fy + 2], [fx + 11, fy + 7], [fx - 8, fy + 7]]); }
    else { P(sc[0], [[fx - 9, fy - 12], [fx + 3, fy - 12], [fx + 4, fy - 3], [fx + 14, fy], [fx + 13, fy + 6], [fx - 9, fy + 6]]); this.line(g, fx - 8, fy - 8, fx + 2, fy - 8, 3, sc[1]); }
  }
  g.translate(0, -hop * 8); g.scale(1 + sq, 1 - sq); g.rotate(moving ? 0.09 : -thr * 0.18);
  this.limb(g, -10, -36, -w - 5, -24 + idle * 2, 7, body); E(HAND[who] || H.skin, -w - 5, -23 + idle * 2, 6); // back arm
  drawCloak(this, g, p, w, h, hop, idle, t);
  g.beginPath(); g.moveTo(-12, -41); g.quadraticCurveTo(0, -45, 12, -41); g.lineTo(w, -19); g.quadraticCurveTo(0, -13, -w, -19); g.closePath();
  g.fillStyle = hit > 0 ? '#fff' : body; g.fill(); g.stroke();
  P('#2a1c14', [[-w + 1, -23], [w - 1, -23], [w, -18], [-w, -18]]); P('#ffd24a', [[1, -24], [8, -24], [8, -17], [1, -17]]); // belt
  if (!robe) drawOutfit(this, g, who, hop, idle, T);
  if (robe) { g.save(); g.translate(0, -7); // open robe that keeps the team color on its sash
    P(robe[0], [[-w - 1, -32], [w + 1, -32], [w + 9, -5], [6, -1], [3, -20], [0, -1], [-w - 10 - hop * 6, -4]]);
    this.line(g, -3, -30, 2, -18, 3, robe[1]); this.line(g, 9, -30, 4, -18, 3, robe[1]);
    this.line(g, -w - 7, -8, -5, -5, 3, robe[1]); this.line(g, 10, -5, w + 6, -8, 3, robe[1]);
    P(T.main, [[-w - 3, -22], [w + 3, -22], [w + 4, -15], [-w - 4, -15]]);
    g.restore();
  }
  const ey = -h - 2, eyes = () => {
    const blink = (t / 3000 + n * .3) % 1 <= .04;
    for (const x of [6, 18]) {
      if (p.dead) { this.line(g, x - 3, ey - 3, x + 3, ey + 3, 2.5, INK); this.line(g, x + 3, ey - 3, x - 3, ey + 3, 2.5, INK); }
      else if (blink) this.line(g, x - 3, ey, x + 3, ey, 2.5, INK);
      else { g.fillStyle = INK; g.beginPath(); g.ellipse(x, ey, 3.2, 4.8, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 1, ey - 2, 1.5, 0, 7); g.fill(); }
    }
  };
  P(T.main, [[-7, -40], [13, -40], [6, -32]]); // team scarf
  drawHead(this, g, { who, H, T, ey, eyes, hat, hit });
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
  if (bling === 'chain') { g.beginPath(); g.arc(3, -39, 11, .35, 2.75); g.lineWidth = 3; g.strokeStyle = '#ffd24a'; g.stroke(); g.lineWidth = 2; g.strokeStyle = INK; E('#ffd24a', 3, -28, 4); g.lineWidth = 3.2; g.strokeStyle = INK; }
  if (bling === 'shades') { P('#14141c', [[-8, ey - 7], [28, ey - 7], [25, ey + 5], [13, ey + 5], [10, ey - 2], [7, ey + 5], [-5, ey + 5]]); }
  if (bling === 'halo') { g.beginPath(); g.ellipse(6, ey - 44 + idle * 2, 20, 6, 0, 0, 7); g.lineWidth = 6; g.strokeStyle = '#ffe66d'; g.stroke(); g.lineWidth = 3.2; g.strokeStyle = INK; }
  if (bling === 'horns') for (const s of [-1, 1]) P('#d9363e', [[6 + s * 14, ey - 18], [6 + s * 30, ey - 40], [6 + s * 22, ey - 12]]);
  const reach = w + 6 + thr * 22, a = Math.atan2(Math.sin(p.aim), Math.abs(Math.cos(p.aim)));
  const hx = Math.cos(a) * reach, hy = -28 + Math.sin(a) * (10 + thr * 20);
  this.limb(g, 9, -36, hx, hy, 7, body);
  if (!p.hook && !p.dead) { g.save(); g.translate(hx, hy); g.rotate(a); g.scale(.68, .68); g.translate(17, 0); this.hook(g); g.restore(); g.lineWidth = 3.2; g.strokeStyle = INK; }
  E(HAND[who] || H.skin, hx, hy, 7.5);
  g.restore();
  p._hand = { x: p.x + hx * side, y: p.y + 30 + hy - hop * 8 };
};

// Cloaks hang behind the body and swing out as you run
function drawCloak(art, g, p, w, h, hop, idle, t) {
  const id = p.skin?.cloak, c = Store.colors(p, 'cloak');
  if (!c) return;
  const sway = hop * 12 + idle * 3, top = -39, far = -w - 34 - sway;
  const hem = id === 'shadow' ? [[far, -4], [far + 8, -14], [far + 14, 0], [far + 22, -12], [-12, -2]]
    : id === 'flame' ? [[far - 6, -26], [far + 6, -18], [far - 2, -2], [far + 16, -10], [far + 18, 4], [-10, -4]]
    : id === 'leaf' ? [[far, -16], [far + 12, -11], [far + 7, 1], [far + 24, -3], [-10, 2]]
    : [[far, -6 + idle * 4], [far + 12, 1], [-8, -2]];
  art.poly(g, c[0], [[8, top], [-11, top - 2], [-w - 14, -32], ...hem, [8, -10]]);
  if (id === 'cape' || id === 'flame') art.line(g, -w - 4, -h * .6, far + 14, -12, 4, c[1]);
  if (id === 'shadow') art.line(g, -w - 6, -h * .55, far + 10, -12, 3, c[1]);
  if (id === 'leaf') for (const d of [.3, .65]) art.line(g, -12 + (far + 14) * d, top + 40 * d, -4 + (far + 14) * d, top + 54 * d, 4, c[1]);
  if (id === 'royal') { art.line(g, far + 3, -5 + idle * 4, -10, -3, 9, c[1]); g.fillStyle = INK; for (let i = 0; i < 3; i++) g.fillRect(far + 9 + i * 10, -6, 3, 4); }
  if (id === 'galaxy') for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#fff' : c[1]; g.beginPath(); g.arc(-w - 2 - (i * 11 % (18 + sway)), -38 + i * 6.5, 1.4 + (Math.sin(t / 200 + i * 2) + 1) * .8, 0, 7); g.fill(); }
}

function drawHead(art, g, { who, H, T, ey, eyes, hat, hit }) {
  const P = (c, pts) => art.poly(g, c, pts), E = (c, x, y, rx, ry = rx) => art.ell(g, x, y, rx, ry, c);
  const face = () => E(hit > 0 ? '#fff' : H.skin, 6, ey, 21, 20);
  const cheeks = () => { g.fillStyle = '#e8786a80'; for (const x of [1, 23]) { g.beginPath(); g.ellipse(x, ey + 8, 4, 2.5, 0, 0, 7); g.fill(); } };
  const smile = () => { g.beginPath(); g.arc(13, ey + 7, 4, .3, 2.8); g.lineWidth = 2.5; g.stroke(); g.lineWidth = 3.2; };

  if (who === 'shark') {
    if (!hat) P(H.skin, [[-12, ey - 13], [-10, ey - 39], [12, ey - 17]]); // dorsal fin
    P(H.skin, [[-12, ey - 2], [-31, ey - 12], [-24, ey + 2], [-30, ey + 14], [-11, ey + 9]]); // tail fin
    face();
    E('#eef4f6', 12, ey + 9, 18, 10);
    eyes();
    P('#7a1f24', [[0, ey + 7], [27, ey + 6], [22, ey + 15], [7, ey + 16]]);
    g.fillStyle = '#fff'; for (let x = 2; x < 24; x += 7) { g.beginPath(); g.moveTo(x, ey + 7); g.lineTo(x + 3.5, ey + 12); g.lineTo(x + 7, ey + 7); g.fill(); }
    for (const x of [-10, -5]) art.line(g, x, ey + 1, x - 2, ey + 10, 2, INK);
    return;
  }
  if (who === 'ninja') {
    E('#2b2d3a', 6, ey, 22, 21);
    P(H.skin, [[-4, ey - 8], [26, ey - 8], [26, ey + 5], [-4, ey + 5]]);
    eyes();
    P(T.main, [[-16, ey - 12], [28, ey - 13], [28, ey - 7], [-15, ey - 6]]); // headband
    P(T.main, [[-15, ey - 11], [-33, ey - 15], [-29, ey - 7], [-35, ey - 1], [-15, ey - 6]]);
    return;
  }
  if (who === 'diver') {
    E('#c9923a', 6, ey, 24, 23);
    E('#8a6325', 11, ey + 1, 17, 16); E('#bfe6ea', 11, ey + 1, 13, 12);
    E(H.skin, 11, ey + 3, 11, 9);
    g.save(); g.translate(0, 2); eyes(); g.restore();
    g.fillStyle = INK; for (const [x, y] of [[-13, -8], [-12, 10], [-2, -18]]) { g.beginPath(); g.arc(x, ey + y, 2, 0, 7); g.fill(); }
    if (!hat) P('#8a6325', [[0, ey - 29], [12, ey - 29], [10, ey - 22], [2, ey - 22]]);
    return;
  }
  const now = performance.now();
  if (who === 'fisher') {
    face(); eyes(); smile();
    P('#8a6a50', [[-6, ey + 8], [8, ey + 11], [25, ey + 9], [20, ey + 19], [8, ey + 22], [-4, ey + 17]]);
    art.line(g, 6, ey + 12, 18, ey + 12, 2.5, INK);
    if (!hat) { P('#e8c23a', [[-13, ey - 9], [-9, ey - 25], [6, ey - 30], [20, ey - 25], [25, ey - 9]]); P('#e8c23a', [[-27, ey - 4], [-12, ey - 12], [26, ey - 12], [37, ey - 6], [24, ey - 6], [-14, ey - 5]]); }
    return;
  }
  if (who === 'pgirl' || who === 'mermaid') {
    const hair = who === 'pgirl' ? '#b8432a' : '#2fb8a0';
    P(hair, [[-6, ey - 18], [-24, ey - 6], [-27 + Math.sin(now / 300) * 2, ey + 16], [-20, ey + 30], [-9, ey + 20], [-11, ey + 4]]); // long hair
    face(); eyes(); cheeks(); smile();
    for (const x of [6, 18]) art.line(g, x + 2, ey - 5, x + 6, ey - 7, 2, INK); // lashes
    g.beginPath(); g.moveTo(-15, ey + 6); g.quadraticCurveTo(-19, ey - 24, 8, ey - 23); g.quadraticCurveTo(30, ey - 20, 28, ey - 2);
    g.quadraticCurveTo(18, ey - 6, 14, ey - 15); g.quadraticCurveTo(4, ey - 6, -5, ey - 7); g.quadraticCurveTo(-8, ey + 2, -15, ey + 6);
    g.fillStyle = hair; g.fill(); g.stroke();
    if (who === 'pgirl') { E('#ffd24a', -6, ey + 11, 3.5); if (!hat) { P('#20202a', [[-19, ey - 14], [-10, ey - 30], [8, ey - 34], [25, ey - 29], [33, ey - 14], [7, ey - 19]]); E('#f1e6c8', 8, ey - 25, 4); P('#c4262e', [[-12, ey - 29], [-30, ey - 40], [-22, ey - 25]]); } }
    else { E('#ff8fc0', -8, ey - 15, 6); E('#ffe66d', -8, ey - 15, 2); }
    return;
  }
  if (who === 'viking') {
    face(); eyes();
    P('#d9822b', [[-12, ey + 3], [2, ey + 10], [13, ey + 7], [27, ey + 8], [28, ey + 20], [20, ey + 17], [17, ey + 32], [8, ey + 22], [-1, ey + 31], [-5, ey + 17], [-13, ey + 18]]);
    E(H.skin, 14, ey + 7, 5, 4);
    if (!hat) { for (const d of [-1, 1]) P('#f1e6c8', [[6 + d * 17, ey - 17], [6 + d * 33, ey - 24], [6 + d * 30, ey - 43], [6 + d * 24, ey - 29]]); P('#8b95a1', [[-15, ey - 9], [-11, ey - 25], [6, ey - 31], [23, ey - 25], [28, ey - 9]]); P('#c9923a', [[-16, ey - 13], [29, ey - 13], [29, ey - 7], [-16, ey - 7]]); }
    return;
  }
  if (who === 'witch') {
    P('#5a2a8a', [[-8, ey - 15], [-24, ey + 2], [-28, ey + 26], [-14, ey + 18], [-10, ey + 4]]);
    face(); eyes(); smile();
    E('#8cbc62', 25, ey + 3, 5, 3.5);
    if (!hat) P('#3d2a55', [[-24, ey - 11], [-10, ey - 17], [-12, ey - 47 - Math.sin(now / 300) * 3], [4, ey - 34], [18, ey - 18], [36, ey - 11]]);
    else P('#5a2a8a', [[-15, ey - 8], [-9, ey - 20], [12, ey - 22], [26, ey - 12]]);
    return;
  }
  if (who === 'frog') {
    face();
    for (const x of [-2, 17]) { E(H.skin, x, ey - 17, 10); E('#fff', x + 1, ey - 17, 6.5); g.fillStyle = INK; g.beginPath(); g.arc(x + 3, ey - 17, 3, 0, 7); g.fill(); }
    E('#d9eaa0', 10, ey + 9, 17, 9);
    art.line(g, -4, ey + 5, 26, ey + 4, 2.5, INK);
    return;
  }
  if (who === 'robot') {
    P(hit > 0 ? '#fff' : H.skin, [[-14, ey - 18], [27, ey - 18], [27, ey + 18], [-14, ey + 18]]);
    P('#20262e', [[-6, ey - 8], [25, ey - 8], [25, ey + 6], [-6, ey + 6]]);
    g.fillStyle = '#6ff0c0'; for (const x of [1, 14]) g.fillRect(x, ey - 4, 7, 6);
    art.line(g, 0, ey + 12, 20, ey + 12, 3, INK); E('#8b95a1', -14, ey, 5);
    if (!hat) { art.line(g, 6, ey - 18, 6, ey - 31, 3, INK); E(now % 900 < 450 ? '#ff5a4a' : '#8a2a22', 6, ey - 34, 5); }
    return;
  }
  // Specials: these move on their own
  if (who === 'skeleton') {
    face();
    for (const x of [5, 19]) { E('#1d1510', x, ey - 1, 6, 7); g.fillStyle = '#ff4a3a'; g.beginPath(); g.arc(x + 1, ey - 1, 2 + Math.sin(now / 200) * .7, 0, 7); g.fill(); }
    P('#1d1510', [[12, ey + 5], [15, ey + 10], [9, ey + 10]]);
    P('#efe9d6', [[0, ey + 13], [25, ey + 12], [22, ey + 22], [3, ey + 22]]);
    for (const x of [6, 12, 18]) art.line(g, x, ey + 13, x, ey + 21, 1.8, INK);
    return;
  }
  if (who === 'octopus') {
    for (let i = 0; i < 4; i++) { // waving tentacles
      const x = -12 + i * 11, w = Math.sin(now / 220 + i * 1.6) * 6;
      g.beginPath(); g.moveTo(x, ey + 6); g.quadraticCurveTo(x - 8 + w, ey + 22, x + w, ey + 31);
      g.lineCap = 'round'; g.lineWidth = 11; g.strokeStyle = INK; g.stroke(); g.lineWidth = 6; g.strokeStyle = H.skin; g.stroke(); g.lineWidth = 3.2; g.strokeStyle = INK;
    }
    E(hit > 0 ? '#fff' : H.skin, 6, ey - 5, 23, 22);
    eyes(); smile();
    g.fillStyle = '#e8a0ee'; for (const [x, y, r] of [[-7, -16, 4], [3, -21, 2.5], [-11, -5, 2]]) { g.beginPath(); g.arc(x, ey + y, r, 0, 7); g.fill(); }
    return;
  }
  if (who === 'ghost' || who === 'magma') {
    const hot = who === 'magma';
    for (let i = 0; i < 6; i++) { // rising wisps or embers
      const k = (now / 900 + i / 6) % 1;
      g.fillStyle = hot ? (i % 2 ? '#ffd24a' : '#ff5a1f') : '#bff5e8'; g.globalAlpha *= 1 - k;
      g.beginPath(); g.arc(-22 + (i * 17) % 52 + Math.sin(now / 200 + i) * 3, ey + 14 - k * 46, hot ? 3.5 : 5, 0, 7); g.fill(); g.globalAlpha /= (1 - k) || 1;
    }
    if (hot) P(Math.sin(now / 90) > 0 ? '#ff8a00' : '#ff5a1f', [[-13, ey - 9], [-18, ey - 34], [-4, ey - 25], [3, ey - 44], [12, ey - 26], [26, ey - 36], [25, ey - 10]]);
    face();
    for (const x of [6, 18]) { g.fillStyle = hot ? '#ffe14d' : '#1d5a58'; g.beginPath(); g.ellipse(x, ey, 4, 5.5, 0, 0, 7); g.fill(); }
    if (hot) { art.line(g, -10, ey + 4, -2, ey + 9, 2.5, '#ff8a00'); art.line(g, -2, ey + 9, -6, ey + 15, 2.5, '#ff8a00'); art.line(g, 2, ey + 12, 22, ey + 11, 4, '#ffb000'); }
    else E('#1d5a58', 13, ey + 11, 4, 5);
    return;
  }
  if (who === 'tide') { // original hero (Blaze Guardian, id 'tide' so old unlocks still work): burning hair and a domino mask
    const now = performance.now();
    face();
    // three flame layers, each tip flickering on its own; z shrinks a layer toward the hairline
    const flame = (color, z, shift) => {
      const tip = (x, y, i) => [6 + (x - 6 + Math.sin(now / 90 + i * 2 + shift) * 2.5) * z, ey - 12 + (y + Math.sin(now / 70 + i * 3 + shift) * 3.5) * z];
      const low = (x, y) => [6 + (x - 6) * z, ey - 12 + y * z];
      g.beginPath(); g.moveTo(...low(-18, 6));
      [[[-27, -2], [-35, -20]], [[-17, -13], [-23, -36]], [[-6, -23], [-4, -50]], [[5, -31], [17, -46]], [[15, -23], [34, -34]], [[24, -13], [32, -10]]]
        .forEach(([mid, end], i) => g.quadraticCurveTo(...low(...mid), ...tip(end[0], end[1], i)), 0);
      g.quadraticCurveTo(...low(24, -2), ...low(26, 5)); g.quadraticCurveTo(...low(12, -6), ...low(-2, 2)); g.quadraticCurveTo(...low(-10, 4), ...low(-18, 6));
      g.fillStyle = color; g.fill();
    };
    flame('#ffb300', 1, 0); g.stroke(); flame('#ffe01f', .76, 2); flame('#fff7b0', .42, 4);
    for (let i = 0; i < 5; i++) { // rising embers
      const k = (now / 800 + i / 5) % 1;
      g.save(); g.globalAlpha *= 1 - k; g.fillStyle = i % 2 ? '#ffd21f' : '#ff7a00';
      g.beginPath(); g.arc(-20 + (i * 19) % 50 + Math.sin(now / 150 + i) * 3, ey - 34 - k * 26, 2.6, 0, 7); g.fill(); g.restore();
    }
    g.beginPath(); g.moveTo(-16, ey - 6); g.quadraticCurveTo(10, ey - 12, 31, ey - 8); g.quadraticCurveTo(28, ey + 8, 18, ey + 6);
    g.quadraticCurveTo(12, ey + 1, 6, ey + 6); g.quadraticCurveTo(-4, ey + 8, -16, ey - 6);
    g.fillStyle = '#123250'; g.fill(); g.stroke();
    for (const x of [6, 19]) { E('#fff', x, ey - 1, 5, 5.4); g.fillStyle = INK; g.beginPath(); g.arc(x + 1.2, ey - 1, 2.6, 0, 7); g.fill(); }
    g.beginPath(); g.moveTo(8, ey + 11); g.quadraticCurveTo(15, ey + 15, 20, ey + 9); g.lineWidth = 2.5; g.stroke(); g.lineWidth = 3.2;
    return;
  }
  if (who === 'shroom') { // original: wavy rose hair, a soft round cap and a flower
    const hair = '#c8578a';
    g.beginPath(); g.moveTo(-6, ey - 14); g.quadraticCurveTo(-28, ey - 6, -22, ey + 8); g.quadraticCurveTo(-31, ey + 17, -21, ey + 24);
    g.quadraticCurveTo(-13, ey + 31, -6, ey + 21); g.quadraticCurveTo(-13, ey + 14, -8, ey + 6); g.fillStyle = hair; g.fill(); g.stroke();
    face();
    for (const x of [6, 19]) { // big shiny eyes
      E('#5a2448', x, ey + 1, 4, 5.6); g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 1.4, ey - 1.5, 1.8, 0, 7); g.arc(x - 1.2, ey + 3, .9, 0, 7); g.fill();
      art.line(g, x + 2, ey - 5, x + 6, ey - 8, 2, INK);
    }
    cheeks(); g.beginPath(); g.arc(13, ey + 9, 3.5, .3, 2.8); g.lineWidth = 2.2; g.stroke(); g.lineWidth = 3.2;
    g.beginPath(); g.moveTo(-13, ey + 3); g.quadraticCurveTo(-18, ey - 18, 6, ey - 19); g.quadraticCurveTo(28, ey - 18, 27, ey - 2);
    g.quadraticCurveTo(19, ey - 6, 14, ey - 13); g.quadraticCurveTo(5, ey - 4, -6, ey - 5); g.quadraticCurveTo(-7, ey + 1, -13, ey + 3); g.fillStyle = hair; g.fill(); g.stroke();
    if (!hat) {
      const cap = () => { g.beginPath(); g.moveTo(-26, ey - 13); g.bezierCurveTo(-34, ey - 54, 44, ey - 56, 39, ey - 14); g.quadraticCurveTo(28, ey - 7, 7, ey - 14); g.quadraticCurveTo(-13, ey - 8, -26, ey - 13); g.closePath(); };
      cap(); g.fillStyle = '#ff6fa8'; g.fill();
      g.save(); cap(); g.clip(); // glossy top and darker rim
      g.fillStyle = '#ff9cc6'; g.beginPath(); g.ellipse(1, ey - 36, 24, 14, -.2, 0, 7); g.fill();
      g.fillStyle = '#e04d8a'; g.beginPath(); g.ellipse(8, ey - 9, 36, 8, 0, 0, 7); g.fill(); g.restore();
      cap(); g.stroke();
      g.fillStyle = '#fff'; g.beginPath(); g.ellipse(-9, ey - 35, 6, 3, -.6, 0, 7); g.fill();
      for (let i = 0; i < 5; i++) { const a = i * 1.257; E('#fff', 25 + Math.cos(a) * 5, ey - 24 + Math.sin(a) * 5, 4); } // flower
      E('#ffd24a', 25, ey - 24, 3.5);
      P('#ffd24a', [[-1, ey - 41], [-3, ey - 53], [3, ey - 48], [8, ey - 56], [13, ey - 48], [19, ey - 53], [17, ey - 41]]);
    }
    return;
  }
  face();
  eyes();
  if (who === 'elder') {
    E('#f2f0ea', -11, ey - 2, 8, 11); // hair left around a bald head
    for (const x of [6, 18]) { g.beginPath(); g.arc(x, ey, 7, 0, 7); g.lineWidth = 2; g.stroke(); g.lineWidth = 3.2; }
    art.line(g, -10, ey - 3, -1, ey, 2, INK);
    for (const x of [1, 14]) art.line(g, x, ey - 10, x + 9, ey - 11, 4, '#f2f0ea');
    P('#f2f0ea', [[-10, ey + 6], [2, ey + 9], [12, ey + 7], [23, ey + 10], [29, ey + 7], [26, ey + 22], [16, ey + 33], [3, ey + 29], [-7, ey + 19]]);
    E(H.skin, 14, ey + 7, 5, 4);
    return;
  }
  if (who === 'pirate') {
    art.line(g, -15, ey - 10, 25, ey + 4, 2.5, INK);
    E('#1d1a20', 18, ey, 6, 6.5);
    P('#2a1c18', [[-9, ey + 5], [3, ey + 11], [13, ey + 9], [27, ey + 7], [23, ey + 20], [12, ey + 26], [-2, ey + 20]]);
    art.line(g, 8, ey + 13, 19, ey + 13, 3, '#f1e6c8');
    E('#ffd24a', -11, ey + 9, 3.5);
    if (!hat) { P('#c4262e', [[-16, ey - 3], [-14, ey - 18], [6, ey - 23], [24, ey - 17], [27, ey - 8], [6, ey - 12]]); P('#c4262e', [[-15, ey - 6], [-30, ey - 1], [-24, ey - 9], [-29, ey - 15], [-14, ey - 12]]); }
    return;
  }
  cheeks(); smile();
  // Deckhand: swept fringe over the top and back of the head
  g.beginPath(); g.moveTo(-14, ey + 9); g.quadraticCurveTo(-22, ey - 24, 8, ey - 23); g.quadraticCurveTo(28, ey - 21, 27, ey - 6);
  g.quadraticCurveTo(17, ey - 8, 13, ey - 15); g.quadraticCurveTo(8, ey - 7, -3, ey - 8); g.quadraticCurveTo(-6, ey + 3, -14, ey + 9);
  g.fillStyle = H.hair; g.fill(); g.stroke();
  if (!hat) P(H.hair, [[2, ey - 21], [1, ey - 31], [12, ey - 23]]);
}

// The two secret-code characters wear their own clothes instead of the plain shirt and belt
function drawOutfit(art, g, who, hop, idle, T) {
  const P = (c, pts) => art.poly(g, c, pts);
  if (who === 'tide') {
    P(T.main, [[-9, -40], [-30 - hop * 10, -38 + idle * 3], [-24 - hop * 6, -32], [-33 - hop * 10, -26 + idle * 4], [-9, -32]]); // team scarf tail
    P('#123250', [[-17, -24], [17, -24], [16, -18], [-16, -18]]);
    P('#ffcf4a', [[2, -36], [11, -29], [2, -18], [-7, -29]]); // gem emblem
    P('#ff7a00', [[2, -32], [6, -28], [2, -23], [-2, -28]]);
  }
  if (who === 'shroom') { // bell skirt with a lace hem
    g.beginPath(); g.moveTo(-12, -29); g.lineTo(12, -29); g.quadraticCurveTo(19, -20, 23 + idle, -11);
    g.quadraticCurveTo(0, -5, -23 - hop * 4, -11); g.quadraticCurveTo(-19, -20, -12, -29); g.fillStyle = '#ff8fbe'; g.fill(); g.stroke();
    for (let x = -18; x <= 18; x += 9) art.ell(g, x, -10, 5, 4, '#fff');
    P('#fff', [[-13, -31], [13, -31], [12, -26], [-12, -26]]);
    P(T.main, [[-9, -34], [1, -29], [-9, -23]]); P(T.main, [[13, -34], [3, -29], [13, -23]]); // team-colored bow
    art.ell(g, 2, -29, 3.5, 3.5, '#ffd24a');
  }
}
