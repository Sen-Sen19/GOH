// Particles and screen shake. Works from what changed, so joiners see it too.
const Juice = {
  bits: [], power: 0, old: {}, last: 0,
  add(x, y, color, n, speed, size = 6, up = 0) {
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = speed * (.3 + Math.random());
      this.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - up, color, size: size * (.5 + Math.random()), life: .5, grav: up * 3 }); }
    this.bits = this.bits.slice(-350);
  },
  watch(players) {
    const now = performance.now(); this.dt = Math.min(.05, (now - this.last) / 1000); this.last = now;
    for (const p of players) {
      const o = this.old[p.id] || {}, me = p.id === Game.myId;
      if (p.hp < o.hp) { this.add(p.x, p.y - 20, '#ffd24a', 12, 320); this.add(p.x, p.y - 20, '#d9482f', 8, 200); if (me) this.power = 14; }
      if (p.hp > o.hp + .2 && Math.random() < .15) this.add(p.x, p.y, '#8ee070', 1, 20, 6, 80);
      if (p.dead && o.dead === false) { this.add(p.x, p.y - 20, '#fff', 30, 420, 9); this.power = Math.max(this.power, me ? 22 : 7); }
      if (p.hook && !o.hook) this.add(p.x, p.y, '#f1e6c8', 8, 180);
      if (!p.dead && (p.cmd.mx || p.cmd.my) && Math.random() < .2) this.add(p.x, p.y + 30, '#e6d3a088', 1, 30, 9);
      const trail = Store.colors(p, 'trail');
      if (trail && !p.dead && (p.cmd.mx || p.cmd.my) && Math.random() < .5) this.add(p.x, p.y + 12, trail[Math.random() * trail.length | 0], 1, 40, 8, 30);
      if (p.dead && o.dead === false) { const by = Game.byId(p.last), fx = by && Store.colors(by, 'kill'); if (fx) for (const c of fx) this.add(p.x, p.y - 20, c, 16, 380, 10, 120); }
      const h = p.hook;
      if (h && h.x > CFG.river[0] && h.x < CFG.river[1] && Math.random() < .5) this.add(h.x, h.y, '#cdf3ee', 2, 90, 5, 90);
      this.old[p.id] = { hp: p.hp, dead: p.dead, hook: !!p.hook };
    }
  },
  shake() { this.power *= .86; return [(Math.random() - .5) * this.power, (Math.random() - .5) * this.power]; },
  draw(g) {
    const dt = this.dt || 0;
    this.bits = this.bits.filter(b => (b.life -= dt) > 0);
    for (const b of this.bits) { b.vy += b.grav * dt; b.x += b.vx * dt; b.y += b.vy * dt; dot(b.x, b.y, b.size * b.life * 2, b.color); }
  }
};
