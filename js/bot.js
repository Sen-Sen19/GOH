const Bot = {
  order: ['kraken', 'titan', 'storm'],
  // Buy the item, or else the next part needed for it
  get(p, id) {
    if (Game.buy(p, id, true)) return;
    const have = { ...p.inv };
    for (const x of CFG.items[id].from || []) { if (have[x] > 0) have[x]--; else return this.get(p, x); }
  },

  think(p, dt) {
    const d = Game.diff, c = p.cmd;
    const a = p.ai || (p.ai = { timer: 0, seen: 0, side: 1, angle: 0, last: { x: p.x, y: p.y }, check: 0.5, wander: 0, dodge: 0 });
    const mine = q => (q.x < CFG.w / 2) === (p.team === 0); // is q on my team's platform?

    // Shop while standing in the base, drink potions when hurt, dagger home when dragged away
    if (p.team ? p.x > CFG.w - CFG.baseWidth : p.x < CFG.baseWidth) { const want = this.order.find(id => !p.inv[id]); if (want) this.get(p, want); }
    c.potion = p.inv.potion > 0 && p.hp < Game.maxHp(p) * 0.45;
    c.dagger = Game.st(p, 'blink') > 0 && !p.dcd && (p.hookedBy || !mine(p)) && Math.random() < dt * 3;
    c.daggerAim = Math.atan2(p.sy - p.y, p.sx - p.x);

    const foes = Game.players.filter(e => e.team !== p.team && !e.dead && !Game.inShop(e));
    const rank = e => dist(p, e) - (mine(e) ? 450 : 0); // intruders first
    const foe = foes.sort((x, y) => rank(x) - rank(y))[0];

    if ((a.check -= dt) <= 0) {
      if (dist(p, a.last) < 20) { a.side *= -1; a.wander = 0.7; a.angle = Math.random() * 6.28; }
      a.last = { x: p.x, y: p.y }; a.check = 0.5;
    }
    if ((a.timer -= dt) <= 0) {
      a.timer = d.react * (0.7 + Math.random() * 0.6);
      if (Math.random() < 0.15) a.side *= -1;
      for (const e of foes) { // dodge incoming hooks
        const h = e.hook;
        if (!h || h.back || dist(h, p) > 320) continue;
        const rx = p.x - h.x, ry = p.y - h.y;
        if (rx * h.dx + ry * h.dy > 0 && Math.abs(rx * h.dy - ry * h.dx) < 70 && Math.random() < d.dodge) {
          a.dodge = 0.35;
          a.dodgeAngle = Math.atan2(h.dy, h.dx) + (rx * h.dy - ry * h.dx > 0 ? -1.57 : 1.57);
        }
      }
    }

    let heading = a.angle, aim = c.aim, fire = false;
    if (foe) {
      const range = dist(p, foe), to = Math.atan2(foe.y - p.y, foe.x - p.x), sight = clearLine(p, foe);
      a.seen = sight ? a.seen + dt : 0;
      aim = to;
      const [r0, r1] = CFG.river;
      if (!mine(p)) heading = to + Math.PI;                          // stranded: run
      else if (p.hp < Game.maxHp(p) * 0.3) heading = Math.atan2(p.sy - p.y, p.sx - p.x); // hurt: back to base
      else if (mine(foe)) heading = to;                              // dragged enemy on my side: finish it
      else {
        const back = CFG.radius + { aggressive: 20, balanced: 90, defensive: 170 }[p.type];
        const tx = p.team ? r1 + back : r0 - back;
        const ty = Math.max(60, Math.min(CFG.h - 60, foe.y + a.side * 110));
        if (Math.abs(ty - p.y) < 25) a.side *= -1;
        heading = Math.atan2(ty - p.y, tx - p.x);
      }
      const blockedByAlly = Game.players.some(m => {
        const along = (m.x - p.x) * Math.cos(to) + (m.y - p.y) * Math.sin(to);
        return m !== p && m.team === p.team && !m.dead && along > 0 && along < range && Math.abs((m.x - p.x) * Math.sin(to) - (m.y - p.y) * Math.cos(to)) < 50;
      });
      if (!blockedByAlly && !p.cd && !p.hook && a.seen > d.react && range < CFG.hookRange && !foe.shield && !foe.hookedBy) {
        aim = to + (Math.random() - 0.5) * 2 * d.error;
        fire = true; a.seen = 0;
      }
    }
    if ((a.wander -= dt) > 0) heading = a.angle;
    if ((a.dodge -= dt) > 0) heading = a.dodgeAngle;

    // Grab a crate when the hook is free
    const crate = Game.crates.find(q => q.y > 60 && dist(p, q) < CFG.hookRange * 0.8 && clearLine(p, q));
    if (crate && !p.cd && !p.hook && Math.random() < dt * 1.5) {
      const lead = CFG.crateSpeed * dist(p, crate) / CFG.hookSpeed;
      aim = Math.atan2(crate.y + lead - p.y, crate.x - p.x); fire = true;
    }
    // Teammate asked "Pull me!"
    const friend = Game.players.find(m => m !== p && m.team === p.team && !m.dead && m.asked && dist(p, m) < CFG.hookRange && clearLine(p, m));
    if (friend && !p.cd && !p.hook) { aim = Math.atan2(friend.y - p.y, friend.x - p.x); fire = true; }
    c.gadget = !!foe && dist(p, foe) < 200 && Math.random() < dt;
    c.use = !!p.item && Math.random() < dt;

    // Steer around walls and never toward the river
    for (const turn of [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9, 3.14]) {
      const h = heading + turn * a.side, x = p.x + Math.cos(h) * 55, y = p.y + Math.sin(h) * 55;
      if ((p.x < CFG.w / 2 ? x < CFG.river[0] - 20 : x > CFG.river[1] + 20) && x > 30 && y > 30 && x < CFG.w - 30 && y < CFG.h - 30 && !hitsWall(x, y, CFG.radius)) { heading = h; break; }
    }
    Object.assign(c, { mx: Math.cos(heading), my: Math.sin(heading), aim, fire });
  }
};
