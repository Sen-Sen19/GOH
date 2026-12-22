// Pure simulation (no drawing). Players act only through p.cmd, so a network peer can drive them later.
const NAMES = ['Biff', 'Mop', 'Tater', 'Gus', 'Pickle', 'Nori', 'Bun', 'Zed', 'Waffle'];
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// Returns the surface normal of the first wall touched, or null
function hitsWall(x, y, r) {
  for (const [ax, ay, bx, by, t] of CFG.walls) {
    const vx = bx - ax, vy = by - ay;
    const k = Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy || 1)));
    const dx = x - ax - vx * k, dy = y - ay - vy * k, d = Math.hypot(dx, dy);
    if (d < r + t) return { x: dx / (d || 1), y: dy / (d || 1), depth: r + t - d };
  }
  return null;
}
function clearLine(a, b, r = CFG.hookSize) {
  const n = Math.ceil(dist(a, b) / 15);
  for (let i = 1; i < n; i++)
    if (hitsWall(a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n, r)) return false;
  return true;
}
// Nobody walks into the river
function sideLimits(p) {
  const r = CFG.radius, [a, b] = CFG.river;
  return p.team ? [b + r, CFG.w - r] : [r, a - r];
}
function move(p, dx, dy) {
  const [lo, hi] = sideLimits(p), r = CFG.radius;
  p.x += dx; p.y += dy;
  const n = hitsWall(p.x, p.y, r);
  if (n) { p.x += n.x * n.depth; p.y += n.y * n.depth; }
  p.x = Math.max(lo, Math.min(hi, p.x));
  p.y = Math.max(r, Math.min(CFG.h - r, p.y));
}

function reflect(h, n) {
  const dot = h.dx * n.x + h.dy * n.y;
  h.dx -= 2 * dot * n.x; h.dy -= 2 * dot * n.y;
  h.path.push({ x: h.x, y: h.y });
}

// Moves a hook head, reflecting off rocks and the border and remembering each bend
function bounce(h, s) {
  const r = CFG.hookSize, x = h.x + h.dx * s, y = h.y + h.dy * s;
  const n = x < r ? { x: 1, y: 0 } : x > CFG.w - r ? { x: -1, y: 0 } :
    y < r ? { x: 0, y: 1 } : y > CFG.h - r ? { x: 0, y: -1 } : hitsWall(x, y, r);
  if (n && h.dx * n.x + h.dy * n.y < 0) reflect(h, n);
  else { h.x = x; h.y = y; }
}

const onPlatform = x => x <= CFG.river[0] - CFG.radius || x >= CFG.river[1] + CFG.radius;

const Game = {
  players: [], traps: [], fx: [], crates: [], mines: [], drop: 0, clock: 0, score: [0, 0], time: 0, count: 0, state: 'menu', winner: -1,

  myId: 'p0',
  me() { return this.players.find(p => p.id === this.myId); },
  st(p, k) { return Object.entries(p.inv).reduce((s, [id, n]) => s + (CFG.items[id][k] || 0) * n, 0); },
  // slots: 10 entries, 0-4 blue, 5-9 red; null = empty
  start(slots, diff) {
    this.diff = CFG.difficulty[diff];
    this.players = []; this.fx = []; this.crates = []; this.mines = []; this.traps = [];
    this.score = [0, 0]; this.time = CFG.matchTime; this.count = CFG.countdown; this.state = 'countdown'; this.drop = 1; this.clock = 0;
    slots.forEach((q, i) => {
      if (!q) return;
      const team = i < 5 ? 0 : 1;
      const p = { id: 'p' + i, team, name: q.name, isBot: q.isBot, skin: q.skin || {}, type: ['aggressive', 'balanced', 'defensive'][i % 3],
        sx: team ? CFG.w - 170 : 170, sy: CFG.h * (i % 5 + 1) / 6, k: 0, d: 0, a: 0, saves: 0, longest: 0, gold: CFG.startGold, inv: {} };
      this.spawn(p); this.players.push(p);
    });
  },

  maxHp(p) { return CFG.hp + this.st(p, 'hp'); },

  spawn(p) {
    Object.assign(p, {
      x: p.sx, y: p.sy, hp: this.maxHp(p), dead: false, dragged: false, wait: 0, cd: 0, walk: 0, anim: 0,
      stun: 0, melee: 0, flash: 0, dcd: 0, away: 0, last: {}, shield: CFG.shield, hook: null, hookedBy: null,
      guard: this.st(p, 'guard') > 0, slow: 0, slowBy: 0, root: 0, venom: 0, smoke: 0, gcd: 0, mirrored: false, chatCd: 0, asked: 0, deflect: 0, long: 0, sprint: 0, item: null, ai: null, aim: p.team ? Math.PI : 0,
      cmd: { mx: 0, my: 0, aim: p.team ? Math.PI : 0, fire: false, use: false, dagger: false, potion: false }
    });
  },

  byId(id) { return this.players.find(p => p.id === id); },
  stall(team) { return { x: team ? CFG.w - 150 : 150, y: 80 }; },
  inShop(p) { return dist(p, this.stall(p.team)) < CFG.shopRadius; },

  // Shop: tiers are the length of an item's cost list; potions are a stack of up to 3
  // Returns { cost, use } where use = owned parts that get combined
  plan(p, id) {
    const have = { ...p.inv }, use = [];
    let cost = CFG.items[id].cost;
    const walk = parts => { for (const x of parts || []) {
      if (have[x] > 0) { have[x]--; use.push(x); cost -= CFG.items[x].cost; } else walk(CFG.items[x].from);
    } };
    walk(CFG.items[id].from);
    return { cost, use };
  },
  price(p, id) {
    if (CFG.items[id].use && Object.keys(p.inv).some(k => CFG.items[k].use)) return null; // one gadget only
    const n = p.inv[id] || 0, { cost, use } = this.plan(p, id);
    if (id === 'potion') return n >= 3 ? null : cost;
    if ((CFG.items[id].blink || CFG.items[id].guard) && n) return null;
    const used = Object.entries(p.inv).reduce((s, [k, v]) => s + (k === 'potion' ? 0 : v), 0);
    return used - use.length >= CFG.slots ? null : cost;
  },
  buy(p, id, anywhere) {
    const c = this.price(p, id);
    if (c === null || p.dead || p.gold < c || (!anywhere && !this.inShop(p))) return false;
    const max = this.maxHp(p);
    for (const part of this.plan(p, id).use) if (!--p.inv[part]) delete p.inv[part];
    p.gold -= c; p.inv[id] = (p.inv[id] || 0) + 1;
    p.hp += Math.max(0, this.maxHp(p) - max);
    if (CFG.items[id].guard) p.guard = true;
    return true;
  },

  dropHook(p) {
    const h = p.hook, t = h && this.byId(h.target);
    if (t) { t.hookedBy = null; t.dragged = false; if (!t.dead) { if (t.team !== p.team) t.stun = CFG.stun; t.away = 0; } }
    p.hook = null;
  },
  // Break free of whoever is dragging t
  release(t) {
    const h = this.byId(t.hookedBy);
    t.hookedBy = null; t.dragged = false;
    if (h && h.hook && h.hook.target === t.id) { h.hook.target = null; h.hook.spent = true; h.hook.back = true; }
  },

  hurt(t, amount, by, kind) {
    if (t.dead) return 0;
    if (kind === 'melee') amount *= 1 - Math.min(0.3, this.st(t, 'mres'));
    amount = Math.round(amount * (1 - Math.min(0.4, this.st(t, 'armor'))));
    t.hp -= amount; t.flash = 0.2;
    if (by.id) t.last[by.id] = this.clock;
    this.fx.push({ x: t.x, y: t.y - 50, text: '-' + amount, life: 0.8, color: '#f6d78a' });
    if (t.hp <= 0) this.kill(t, by);
    return amount;
  },

  kill(t, by) {
    if (this.st(t, 'revive') && !t.revived) { t.revived = true; t.hp = Math.round(this.maxHp(t) * 0.35); t.shield = 1; this.say(t, 'Phoenix!'); return; }
    const bounty = this.isTop(t), ended = (t.streak || 0) >= CFG.flameStreak;
    t.hp = 0; t.dead = true; t.wait = CFG.respawn; t.d++; t.streak = 0;
    this.dropHook(t);
    const holder = this.byId(t.hookedBy);
    t.dragged = !!(holder && holder.hook && holder.hook.target === t.id); // a corpse is still dragged home
    this.score[by.team]++;
    if (by.id && !by.dead) by.hp = Math.min(this.maxHp(by), by.hp + this.maxHp(by) * this.st(by, 'reap'));
    if (by.id) {
      by.k++; by.streak = (by.streak || 0) + 1; by.gold += CFG.goldKill;
      for (const [id, at] of Object.entries(t.last)) {
        const m = this.byId(id);
        if (m && m !== by && m.team === by.team && this.clock - at < 8) { m.a++; m.gold += CFG.goldAssist; }
      }
    }
    if (by.id) {
      by.multi = this.clock - (by.lastKill ?? -99) < CFG.multiKillTime ? by.multi + 1 : 1; by.lastKill = this.clock;
      const lines = [];
      if (by.multi > 1) lines.push(['Double kill', 'Triple kill', 'Quadra kill', 'Rampage'][Math.min(by.multi, 5) - 2]);
      if (by.streak === CFG.flameStreak) lines.push('On fire');
      if (ended) { by.gold += CFG.shutdownGold; lines.push('Shutdown +' + CFG.shutdownGold); }
      if (bounty) { by.gold += CFG.bountyGold; lines.push('Bounty +' + CFG.bountyGold); }
      if (lines.length) this.fx.push({ banner: true, text: `${by.name}: ${lines.join(' · ')}`, life: 2.5, color: by.team ? '#ff9a9d' : '#9cc9ff' });
    }
    if (this.st(t, 'boom')) this.blast(t, 1 - t.team, 35, t);
    this.fx.push({ burst: true, x: t.x, y: t.y, life: 0.4, max: 0.4 });
    this.fx.push({ x: t.x, y: t.y - 40, text: 'ELIMINATED!', life: 0.9, color: '#ffe14d' });
    this.fx.push({ feed: true, text: `${by.name} eliminated ${t.name}`, life: 3, color: by.team ? '#ff9a9d' : '#9cc9ff' });
    if (this.score[by.team] >= CFG.killLimit) this.end();
  },

  // Crown: kills count 3, assists 1, deaths take away 1
  rating(p) { return p.k * 3 + p.a - p.d; },
  isTop(p) { return this.rating(p) > 0 && this.players.every(e => this.rating(e) <= this.rating(p)); },

  chat(p, i) {
    if (!p || p.dead || p.chatCd || !CFG.chats[i]) return;
    p.chatCd = 2; if (i === 1) p.asked = 3;
    this.fx.push({ chat: true, pid: p.id, team: p.team, text: CFG.chats[i], life: 2.5 });
  },

  // Damage every enemy of `team` near a point
  blast(o, team, dmg, by, skip) {
    this.fx.push({ burst: true, x: o.x, y: o.y, life: 0.35, max: 0.35 });
    for (const e of this.players) if (e !== skip && e.team === team && !e.dead && !e.shield && dist(o, e) < 160) this.hurt(e, dmg, by);
  },
  gadget(p) {
    const id = Object.keys(p.inv).find(k => CFG.items[k].use); if (!id || p.gcd) return;
    const use = CFG.items[id].use; p.gcd = CFG.gadgetCd;
    if (use === 'web' || use === 'bear') this.traps.push({ x: p.x, y: p.y, team: p.team, kind: use, life: 20 });
    if (use === 'smoke') p.smoke = 1;
    if (use === 'clean') p.slow = p.venom = p.root = 0;
    if (use === 'repulse') for (const e of this.players) if (e.team !== p.team && !e.dead && !e.hookedBy && dist(p, e) < 240) { const d = dist(p, e) || 1; move(e, (e.x - p.x) / d * 150, (e.y - p.y) / d * 150); }
    this.say(p, CFG.items[id].name + '!');
  },

  say(p, msg) { this.fx.push({ x: p.x, y: p.y - 40, text: msg, life: 0.8, color: '#ffe14d' }); },

  // A personal shield eats one hook
  blocked(p) {
    if (!p.guard) return false;
    p.guard = false; p.shield = 0.5; this.say(p, 'Blocked!');
    this.fx.push({ burst: true, x: p.x, y: p.y, life: 0.3, max: 0.3 });
    return true;
  },

  grant(p) {
    const keys = Object.keys(CFG.powers), k = keys[Math.floor(Math.random() * keys.length)];
    p.gold += CFG.goldCrate;
    if (k === 'shield') p.guard = true;
    else if (k === 'deflect') p.deflect = 6;
    else if (k === 'long') p.long = 10;
    else if (k === 'sprint') p.sprint = 8;
    else p.item = k;
    this.say(p, CFG.powers[k] + '!');
  },

  // Jump along an angle to the farthest valid spot. cross = may land on the other platform.
  blink(p, a, range, cross) {
    range *= 1 + this.st(p, 'blinkR');
    const [lo, hi] = sideLimits(p), R = CFG.radius;
    const ok = (x, y) => y > R && y < CFG.h - R && x > R && x < CFG.w - R && !hitsWall(x, y, R) && (cross ? onPlatform(x) : x >= lo && x <= hi);
    for (let d = range; d > 40; d -= 20) {
      const x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d;
      if (!ok(x, y)) continue;
      this.fx.push({ burst: true, small: true, x: p.x, y: p.y, life: 0.2, max: 0.2 }, { burst: true, small: true, x, y, life: 0.2, max: 0.2 });
      if (this.st(p, 'shadow')) this.traps.push({ x: p.x, y: p.y, team: p.team, kind: 'shadow', life: 1.5 });
      p.x = x; p.y = y; p.shield = Math.max(p.shield, 0.35);
      return true;
    }
    return false;
  },

  useItem(p) {
    if (p.item === 'mine') this.mines.push({ x: p.x, y: p.y, team: p.team, name: p.name });
    if (p.item === 'blink') { const c = p.cmd; this.blink(p, c.mx || c.my ? Math.atan2(c.my, c.mx) : p.aim, 280, false); }
    p.item = null;
  },

  end() {
    const [b, r] = this.score;
    this.winner = b === r ? -1 : b > r ? 0 : 1;
    this.state = 'over';
  },

  update(dt) {
    this.fx = this.fx.filter(f => (f.life -= dt) > 0);
    if (this.state === 'countdown') {
      if ((this.count -= dt) <= 0) this.state = 'play';
      return;
    }
    if (this.state !== 'play') return;
    this.clock += dt;
    if ((this.time -= dt) <= 0) { this.time = 0; return this.end(); }

    if ((this.drop -= dt) <= 0 && this.crates.length < CFG.crateMax) {
      const [a, b] = CFG.river;
      this.crates.push({ x: a + 40 + Math.random() * (b - a - 80), y: -30 });
      this.drop = CFG.crateEvery;
    }
    this.crates = this.crates.filter(c => (c.y += CFG.crateSpeed * dt) < CFG.h + 30);

    this.traps = this.traps.filter(q => {
      if ((q.life -= dt) <= 0) return false;
      for (const e of this.players) if (e.team !== q.team && !e.dead && dist(q, e) < (q.kind === 'shadow' ? 100 : 46)) {
        if (q.kind === 'bear') e.root = 1; else { e.slow = q.kind === 'web' ? 2 : 0.5; e.slowBy = 0.4; }
        if (q.kind !== 'shadow') return false;
      }
      return true;
    });
    const [r0, r1] = CFG.river;
    for (const p of this.players) {
      if (p.dead) { if (!p.dragged && (p.wait -= dt) <= 0) this.spawn(p); continue; }
      for (const k of ['cd', 'shield', 'deflect', 'long', 'sprint', 'anim', 'stun', 'melee', 'flash', 'dcd', 'chatCd', 'asked', 'slow', 'root', 'smoke', 'gcd']) p[k] = Math.max(0, p[k] - dt);
      p.gold += (CFG.goldTrickle + this.st(p, 'gold')) * dt;
      p.hp = Math.min(this.maxHp(p), p.hp + this.st(p, 'regen') * dt);

      // Dragged across and still alive? Jump home after a moment. Dropped in the river: jump home at once.
      if (!p.hookedBy) {
        const home = p.team ? p.x >= r1 : p.x <= r0;
        p.away = home ? 0 : p.away + dt;
        if (!home && (p.away > CFG.strandTime || (p.x > r0 && p.x < r1))) {
          this.dropHook(p);
          p.x = p.team ? r1 + CFG.radius : r0 - CFG.radius; p.away = 0; p.shield = CFG.shield;
        }
      }
      p.cd = Math.max(0, p.cd - dt * this.st(p, 'cdr'));
      if (p.venom > 0) {
        const before = Math.ceil(p.venom); p.venom = Math.max(0, p.venom - dt);
        const by = this.byId(p.venomBy);
        if (by && Math.ceil(p.venom) < before) this.hurt(p, 8, by);
        if (p.dead) continue;
      }
      if (p.isBot) Bot.think(p, dt);
      if (p.cmd.gadget) this.gadget(p);
      const c = p.cmd, free = !p.stun && !p.hookedBy;

      if (c.dagger && this.st(p, 'blink') && !p.dcd) {
        const held = !!p.hookedBy;
        if (held) this.release(p);
        if (this.blink(p, c.daggerAim !== undefined ? c.daggerAim : c.aim, CFG.daggerRange, true)) { p.dcd = CFG.daggerCd * (1 - this.st(p, 'blinkCd')); p.stun = 0; }
        else if (held) p.hookedBy = null;
      }
      if (c.potion && p.inv.potion && p.hp < this.maxHp(p)) {
        p.inv.potion--; p.hp = Math.min(this.maxHp(p), p.hp + CFG.potionHeal); this.say(p, 'Healed!');
      }
      if (free) {
        p.aim = c.aim;
        const len = Math.max(1, Math.hypot(c.mx, c.my));
        const speed = CFG.speed * (1 + this.st(p, 'spd')) * (p.sprint ? 1.6 : 1) * (p.slow ? 1 - p.slowBy : 1) * (p.root ? 0 : 1) * dt;
        move(p, c.mx / len * speed, c.my / len * speed);
        if (c.mx || c.my) p.walk += dt * 12;
        if (c.use && p.item) this.useItem(p);
        if (c.fire && !p.cd && !p.hook) {
          const up = p.inv;
          p.hook = {
            x: p.x, y: p.y, dx: Math.cos(p.aim), dy: Math.sin(p.aim), dist: 0, back: false, target: null, load: null, spent: false, path: [],
            range: (CFG.hookRange + this.st(p, 'range')) * (p.long ? 1.5 : 1), speed: CFG.hookSpeed * (1 + this.st(p, 'hspd'))
          };
          p.cd = Math.max(0.8, CFG.hookCooldown - this.st(p, 'hcd')); p.shield = 0; p.anim = 0.3;
        }
        if (!p.melee) {
          const t = this.players.find(e => e.team !== p.team && !e.dead && !e.shield && !this.inShop(e) && dist(p, e) < CFG.meleeRange);
          if (t) { p.melee = CFG.meleeDelay; const dealt = this.hurt(t, CFG.meleeDamage + this.st(p, 'melee'), p, 'melee'); p.hp = Math.min(this.maxHp(p), p.hp + dealt * this.st(p, 'steal')); }
        }
      }
      c.fire = c.use = c.dagger = c.potion = c.gadget = false; c.daggerAim = undefined;
      if ((p.team ? p.x > CFG.w - CFG.baseWidth : p.x < CFG.baseWidth) && !p.dead) p.hp = Math.min(this.maxHp(p), p.hp + CFG.baseHeal * dt);
      if (p.hook) this.updateHook(p, dt);
    }
  },

  updateHook(p, dt) {
    const h = p.hook;
    let t = this.byId(h.target);
    if (!h.back) {
      const s = h.speed * dt, bends = h.path.length;
      bounce(h, s);
      if (h.path.length > bends) this.fx.push({ burst: true, small: true, x: h.x, y: h.y, life: 0.18, max: 0.18 });
      if ((h.dist += s) >= h.range) h.back = true;
    } else {
      // Retract along the bends, then to the owner
      const to = h.path[h.path.length - 1] || p;
      const d = dist(h, to), s = (t || h.load ? CFG.pullSpeed * (1 - (t ? this.st(t, 'pullres') : 0)) : h.speed) * dt;
      if (!h.path.length && d <= (t || h.load ? CFG.radius * 2 + 4 : s)) {
        const load = h.load;
        this.dropHook(p);
        if (load && load.team === undefined) this.grant(p);
        else if (load && !this.blocked(p)) this.hurt(p, CFG.mineDamage, load); // boom
        return;
      }
      if (d <= s) { h.x = to.x; h.y = to.y; h.path.pop(); }
      else { h.x += (to.x - h.x) / d * s; h.y += (to.y - h.y) / d * s; }
    }
    const held = t || h.load;
    if (held) { held.x = h.x; held.y = h.y; return; }
    if (h.spent) return;

    // Crates and enemy mines, on the way out or back
    const near = o => dist(h, o) < (28 + CFG.hookSize) * (1 + this.st(p, 'grab'));
    for (const list of [this.crates, this.mines]) {
      const i = list.findIndex(o => o.team !== p.team && near(o));
      if (i >= 0) { h.load = list.splice(i, 1)[0]; h.back = true; return; }
    }
    // Enemies take damage. Teammates are only pulled (a rescue), and only on the way out.
    t = this.players.find(e => e !== p && !e.dead && !e.hookedBy && dist(h, e) < (CFG.radius + CFG.hookSize) * (1 + this.st(p, 'size')) &&
      (e.team === p.team ? !h.back && h.dist > 70 : !e.shield && !e.smoke && !this.inShop(e)));
    if (!t) return;
    p.longest = Math.max(p.longest, Math.round(h.dist / 40));
    if (t.team === p.team) {
      const danger = (t.team ? t.x < CFG.river[1] : t.x > CFG.river[0]) || t.hp < this.maxHp(t) * 0.4;
      if (danger) p.saves++;
      h.back = true; h.target = t.id; t.hookedBy = p.id; this.dropHook(t); this.say(t, danger ? 'Saved!' : 'Pulled!');
      return;
    }
    if (this.st(t, 'reflect') && !t.mirrored) {
      const d = dist(h, t) || 1; t.mirrored = true; reflect(h, { x: (h.x - t.x) / d, y: (h.y - t.y) / d }); this.say(t, 'Reflected!'); return;
    }
    if (t.deflect) {
      if (h.back) return;
      const d = dist(h, t) || 1, n = { x: (h.x - t.x) / d, y: (h.y - t.y) / d };
      if (h.dx * n.x + h.dy * n.y < 0) { reflect(h, n); this.say(t, 'Deflected!'); }
      return;
    }
    h.back = true;
    if (this.blocked(t)) { h.spent = true; return; }
    h.target = t.id; t.hookedBy = p.id;
    this.dropHook(t);
    this.fx.push({ burst: true, x: t.x, y: t.y, life: 0.4, max: 0.4 });
    const chill = this.st(p, 'chill');
    if (chill) { t.slow = 1.5; t.slowBy = Math.min(0.3, chill); }
    if (this.st(p, 'venom')) { t.venom = 3; t.venomBy = p.id; }
    if (this.st(p, 'zap')) this.blast(t, t.team, this.st(p, 'zap'), p, t);
    this.hurt(t, CFG.hookDamage + this.st(p, 'dmg'), p);
  }
};
