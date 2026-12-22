// All sounds and music are generated with WebAudio. No audio files.
const Sound = {
  ac: null, old: {}, seen: new Set(), state: '', count: 0, next: 0, step: 0,
  set: { music: 0.5, sfx: 0.8, voice: true },
  init() {
    try { Object.assign(this.set, JSON.parse(localStorage.getItem('goh-sound'))); } catch (e) {}
    const box = document.createElement('div'); box.className = 'snd';
    box.innerHTML = `<label>Music <input type="range" data-k="music" min="0" max="1" step=".1"></label><label>Sounds <input type="range" data-k="sfx" min="0" max="1" step=".1"></label><label>Announcer <input type="checkbox" data-k="voice"></label>`;
    $('settings').insertBefore(box, $('settings').querySelector('.back'));
    for (const i of box.querySelectorAll('input')) {
      const k = i.dataset.k; if (k === 'voice') i.checked = this.set.voice; else i.value = this.set[k];
      i.oninput = () => { this.set[k] = k === 'voice' ? i.checked : +i.value; this.volume(); try { localStorage.setItem('goh-sound', JSON.stringify(this.set)); } catch (e) {} };
    }
    // Browsers only allow sound after a tap or key press
    const unlock = e => {
      if (!this.ac) {
        const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
        this.ac = new C(); this.music = this.ac.createGain(); this.sfx = this.ac.createGain();
        const limit = this.ac.createDynamicsCompressor(); limit.connect(this.ac.destination);
        this.music.connect(limit); this.sfx.connect(limit);
        this.noiseBuf = this.ac.createBuffer(1, this.ac.sampleRate, this.ac.sampleRate);
        const d = this.noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        this.volume();
      }
      this.ac.resume();
      if (e.target.closest && e.target.closest('button')) this.tone(520, .05, 'square', .15, 780);
    };
    addEventListener('pointerdown', unlock, true); addEventListener('keydown', unlock, true);
  },
  volume() { if (this.ac) { this.music.gain.value = this.set.music * .5; this.sfx.gain.value = this.set.sfx; } },
  env(node, t, len, vol, out) {
    const g = this.ac.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
    node.connect(g); g.connect(out); node.start(t); node.stop(t + len);
  },
  tone(f, len, type = 'square', vol = .3, to = f, wait = 0, out = this.sfx, at) {
    if (!this.ac) return;
    const t = at ?? this.ac.currentTime + wait, o = this.ac.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
    this.env(o, t, len, vol, out);
  },
  noise(len, freq, vol = .3, wait = 0, out = this.sfx, at) {
    if (!this.ac) return;
    const s = this.ac.createBufferSource(), f = this.ac.createBiquadFilter(); s.buffer = this.noiseBuf; s.loop = true;
    f.type = 'bandpass'; f.frequency.value = freq; s.connect(f);
    const t = at ?? this.ac.currentTime + wait, g = this.ac.createGain();
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
    f.connect(g); g.connect(out); s.start(t); s.stop(t + len);
  },
  notes(list, gap, type = 'square', vol = .25) { list.forEach((f, i) => this.tone(f, gap * 1.8, type, vol, f, i * gap)); },
  say(text) {
    if (!this.set.voice || !this.set.sfx || !window.speechSynthesis) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text); u.lang = 'en-US'; u.rate = 1.15; u.pitch = .7; u.volume = this.set.sfx; speechSynthesis.speak(u);
  },
  // Called every frame: play sounds for whatever changed (works for joiners too)
  watch() {
    if (!this.ac) return;
    this.playMusic();
    const S = Game.state, me = S === 'menu' ? null : Game.me();
    if (S === 'countdown' && Math.ceil(Game.count) !== this.count) { this.count = Math.ceil(Game.count); this.tone(440, .15, 'square', .3); }
    if (S !== this.state) {
      if (S === 'play') { this.tone(880, .5, 'sawtooth', .3); this.say('Fight!'); }
      if (S === 'over' && me) { const won = Game.winner === me.team; this.notes(won ? [523, 659, 784, 1047, 784, 1047] : [392, 349, 311, 262], .16); this.say(won ? 'Victory' : Game.winner === 1 - me.team ? 'Defeat' : 'Draw'); }
      this.state = S; if (S === 'menu') this.old = {};
    }
    if (!me) return;
    for (const p of Game.players) {
      const o = this.old[p.id], mine = p === me, v = mine ? 1 : .45, h = p.hook;
      const n = { hp: p.hp, dead: p.dead, hook: !!h, back: !!(h && h.back), by: p.hookedBy, k: p.k, gold: p.gold, inv: Object.values(p.inv).join(), pot: p.inv.potion || 0, dcd: p.dcd, gcd: p.gcd, item: p.item, used: p.used };
      this.old[p.id] = n;
      if (mine && h && performance.now() - (this.clink || 0) > (h.back && h.target ? 55 : 75)) { this.clink = performance.now(); this.tone((h.back ? 700 : 1500) + Math.random() * 500, .025, 'square', .08); this.noise(.025, 3200, .12); }
      if (!o) continue;
      if (n.hook && !o.hook) { this.noise(.25, 900, .5 * v); this.tone(220, .2, 'sawtooth', .25 * v, 700); }
      if (n.back && !o.back && !h.target) { const wet = h.x > CFG.river[0] && h.x < CFG.river[1]; if (wet) this.noise(.3, 500, .4 * v); else this.tone(1200, .12, 'triangle', .25 * v, 900); }
      if (n.by && !o.by) {
        this.tone(1400, .25, 'square', .3, 300); this.tone(2100, .3, 'triangle', .25); this.noise(.15, 2500, .4);
        if (n.by === me.id) this.say('Get over here!');
      }
      if (n.hp < o.hp) { this.tone(160, .14, 'sine', .7 * v, 50); this.noise(.08, 1200, .35 * v); }
      if (n.dead && !o.dead) { this.tone(110, .6, 'sawtooth', .45, 30); this.noise(.45, 300, .6); if (mine) this.notes([330, 262, 196], .14, 'triangle'); }
      if (mine && n.k > o.k) this.notes([523, 784, 1047], .08, 'sawtooth');
      if (mine && !n.dead && o.dead) this.notes([262, 392, 523], .08, 'triangle');
      if (mine && n.inv !== o.inv) { if (n.pot < o.pot && n.gold >= o.gold) this.notes([523, 659, 784], .07, 'sine'); else this.notes([988, 1319], .07); }
      else if (mine && n.gold - o.gold > 20) this.notes([1175, 1568], .05, 'triangle');
      if (mine && n.item && n.item !== o.item) this.notes([659, 880], .08, 'triangle');
      if (n.dcd > o.dcd + .1) this.tone(300, .18, 'sine', .4 * v, 1600);
      if (n.gcd > o.gcd + .1) { this.noise(.3, 1800, .35 * v); this.tone(600, .2, 'triangle', .3 * v, 200); }
    }
    const now = new Set();
    for (const f of Game.fx) {
      if (!f.banner && !(f.chat && f.team === me.team)) continue;
      const key = (f.pid || '') + f.text; now.add(key);
      if (this.seen.has(key)) continue;
      if (f.chat) this.notes([880, 1175], .07, 'sine', .3);
      else { this.notes([392, 523, 659, 784], .06, 'sawtooth'); this.say(f.text.replace(/\+\d+/g, '').replace(/·/g, ',')); }
    }
    this.seen = now;
  },
  // Looping music: calm in the menu, driving in a match, faster in the last 30 seconds
  playMusic() {
    const t = this.ac.currentTime, fight = Game.state === 'play' || Game.state === 'countdown', rush = fight && Game.time < 30;
    if (this.next < t) this.next = t + .05;
    const len = 60 / (rush ? 165 : fight ? 140 : 90) / 4, M = this.music;
    while (this.next < t + .2) {
      const i = this.step % 16, bar = Math.floor(this.step / 16) % 4, root = [110, 87.3, 130.8, 98][bar], at = this.next;
      if (fight) {
        if (i % 4 === 0) this.tone(150, .15, 'sine', .9, 40, 0, M, at);
        if (i % 8 === 4) this.noise(.14, 1700, .5, 0, M, at);
        if (i % 2 === 0 || rush) this.noise(.03, 8000, .2, 0, M, at);
        if (i % 2 === 0) this.tone(root * (i % 8 === 6 ? 2 : 1), len * 1.6, 'sawtooth', .22, undefined, 0, M, at);
        if ([0, 3, 6, 10, 12, 14].includes(i)) this.tone(root * [4, 6, 4.75, 8, 6, 4.75][[0, 3, 6, 10, 12, 14].indexOf(i)], len * 1.5, 'square', .09, undefined, 0, M, at);
      } else {
        if (i === 0) for (const m of [2, 3, 4.75]) this.tone(root * m, len * 15, 'triangle', .14, undefined, 0, M, at);
        if (i % 4 === 2) this.tone(root * [8, 9.5, 12, 9.5][(i - 2) / 4], len * 3, 'sine', .12, undefined, 0, M, at);
      }
      this.next += len; this.step++;
    }
  }
};
