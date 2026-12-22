// Lobby + PeerJS. The host runs the game; joiners send controls and receive snapshots.
const Net = {
  peer: null, conns: [], host: null, code: '', slots: Array(10).fill(null), mine: 'me', pend: {}, tick: 0,
  nick() { return $('nick').value.replace(/[<>&"]/g, '').trim() || 'Player'; },
  close() { if (this.peer) this.peer.destroy(); this.peer = this.host = null; this.conns = []; this.code = ''; },
  solo() { this.close(); this.slots = Array(10).fill(null); this.mine = 'me'; this.slots[0] = { name: this.nick(), owner: 'me', skin: Store.equipped() }; this.draw('Solo is ready. Press "New code" to invite friends.'); },
  create() {
    this.solo();
    if (!window.Peer) return this.draw('No internet: online play is off. Solo still works.');
    this.code = Math.random().toString(36).slice(2, 6).toUpperCase().padEnd(4, 'X');
    this.peer = new Peer('goh-' + this.code);
    this.draw('Connecting...');
    this.peer.on('open', () => this.draw('Share this code: ' + this.code));
    this.peer.on('error', e => this.draw('Connection problem (' + e.type + '). Press "New code".'));
    this.peer.on('connection', c => {
      c.on('data', m => this.fromGuest(c, m));
      c.on('close', () => this.drop(c));
    });
  },
  join() {
    const code = $('code').value.trim().toUpperCase();
    if (!code || !window.Peer) return this.draw('Type the lobby code first (internet needed).');
    this.close(); this.slots = Array(10).fill(null); this.draw('Joining ' + code + '...');
    this.peer = new Peer();
    this.peer.on('error', e => this.draw('Could not join (' + e.type + ').'));
    this.peer.on('open', () => {
      this.host = this.peer.connect('goh-' + code, { serialization: 'json' });
      this.host.on('open', () => this.host.send({ t: 'hi', name: this.nick(), skin: Store.equipped() }));
      this.host.on('data', m => this.fromHost(m));
      this.host.on('close', () => { home(); alert('The host left.'); });
    });
  },
  fromGuest(c, m) {
    const at = this.slots.findIndex(s => s && s.owner === c.peer);
    if (m.t === 'hi') {
      const free = [5, 0, 1, 6, 2, 7, 3, 8, 4, 9].find(i => !this.slots[i] || this.slots[i].isBot);
      if (free === undefined || Game.state !== 'menu') return c.close();
      this.conns.push(c); this.slots[free] = { name: String(m.name).replace(/[<>&"]/g, '').slice(0, 10), owner: c.peer, skin: Store.clean(m.skin) }; this.sync();
    }
    if (m.t === 'move' && Game.state === 'menu') this.move(c.peer, m.i);
    const p = at >= 0 && Game.byId('p' + at);
    if (p && m.t === 'chat') Game.chat(p, m.i);
    if (p && m.t === 'buy' && CFG.items[m.id]) Game.buy(p, m.id);
    if (p && m.t === 'cmd') { const x = p.cmd, n = m.c; Object.assign(x, { mx: +n.mx || 0, my: +n.my || 0, aim: +n.aim || 0 }); for (const k of ['fire', 'use', 'dagger', 'potion', 'gadget']) x[k] = x[k] || !!n[k]; }
  },
  drop(c) {
    this.conns = this.conns.filter(x => x !== c);
    const i = this.slots.findIndex(s => s && s.owner === c.peer);
    if (i < 0) return;
    this.slots[i] = null;
    const p = Game.byId('p' + i); if (p) p.isBot = true;
    this.sync();
  },
  move(owner, i) {
    const from = this.slots.findIndex(s => s && s.owner === owner);
    if (from < 0 || !(i >= 0 && i < 10) || (this.slots[i] && !this.slots[i].isBot)) return;
    this.slots[i] = this.slots[from]; this.slots[from] = null; this.sync();
  },
  send(m) { for (const c of this.conns) if (c.open) c.send(m); },
  sync() { this.conns.forEach(c => c.send({ t: 'lobby', slots: this.slots, you: c.peer, code: this.code })); this.draw(); },
  fromHost(m) {
    if (m.t === 'lobby') { this.slots = m.slots; this.mine = m.you; this.code = m.code; if (Game.state !== 'menu') home(true); this.draw('In lobby ' + m.code + '. Tap a free slot to move.'); }
    if (m.t === 'start') { Game.myId = m.ids[this.mine]; Game.state = 'countdown'; Game.players = []; enter(); }
    if (m.t === 'snap') Object.assign(Game, m.g);
  },
  draw(msg) {
    if (msg) $('info').textContent = msg;
    $('slots').innerHTML = [0, 1].map(t => `<div class="side t${t}"><h3>${t ? 'Red' : 'Blue'}</h3>` + [0, 1, 2, 3, 4].map(j => {
      const i = t * 5 + j, s = this.slots[i];
      const label = s ? `${s.name}${s.owner === this.mine ? ' (you)' : ''}` : 'Open';
      const bot = this.host ? '' : !s ? `<button data-bot="${i}">+Bot</button>` : s.isBot ? `<button data-bot="${i}">✕</button>` : '';
      return `<div class="slot"><button data-slot="${i}">${label}</button>${bot}</div>`;
    }).join('') + '</div>').join('');
    $('go').hidden = $('fill').hidden = !!this.host;
  },
  bot(i) { this.slots[i] = this.slots[i] ? null : { name: NAMES[i % NAMES.length] + ' bot', isBot: true, skin: Store.random() }; this.sync(); },
  begin() {
    if (!this.slots.some((s, i) => s && i < 5) || !this.slots.some((s, i) => s && i > 4)) return this.draw('Each side needs at least 1 player or bot.');
    const ids = {}; this.slots.forEach((s, i) => { if (s && s.owner) ids[s.owner] = 'p' + i; });
    CFG.killLimit = +$('limit').value;
    Game.myId = ids.me; Game.start(this.slots.map(s => s && { name: s.name, isBot: !!s.isBot, skin: s.skin }), $('diff').value);
    if (Store.data.testGold && Game.me()) Game.me().gold = 200000; // coupon TEST200K: only the host's own player
    this.send({ t: 'start', ids }); enter();
  },
  // Called every game step (60 per second)
  step() {
    this.tick++;
    if (this.host) {
      const me = Game.me(); if (!me) return;
      if (Game.state === 'play') Input.apply(me);
      for (const [k, v] of Object.entries(me.cmd)) this.pend[k] = ['fire', 'use', 'dagger', 'potion', 'gadget'].includes(k) ? this.pend[k] || v : v;
      if (this.tick % 2 === 0 && this.host.open) { this.host.send({ t: 'cmd', c: this.pend }); this.pend = {}; }
    } else if (this.conns.length && this.tick % 3 === 0) {
      const { players, traps, crates, mines, score, time, count, state, winner, fx, killLimit } = Game;
      this.send({ t: 'snap', g: { players: players.map(({ ai, _hand, ...p }) => p), traps, crates, mines, score, time, count, state, winner, fx } });
    }
  }
};
