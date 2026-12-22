// Menu shop. Looks only: nothing here makes you stronger. "c" = color(s), "p" = price in shells.
const COSMETICS = {
  char: { sailor:{n:'Deckhand',p:0}, shark:{n:'Sharkman',p:600}, elder:{n:'Old Man',p:500}, pirate:{n:'Pirate',p:600}, ninja:{n:'Ninja',p:700}, diver:{n:'Diver',p:700}, fisher:{n:'Fisherman',p:500}, pgirl:{n:'Pirate Girl',p:600}, viking:{n:'Viking',p:700}, mermaid:{n:'Mermaid',p:800}, witch:{n:'Sea Witch',p:800}, frog:{n:'Frogman',p:800}, robot:{n:'Robot',p:900},
    skeleton:{n:'★ Skeleton',p:1500}, octopus:{n:'★ Octopus',p:1800}, ghost:{n:'★ Ghost',p:2000}, magma:{n:'★ Magma',p:2500},
    tide:{n:'✦ Blaze Guardian',p:0,code:1}, shroom:{n:'✦ Mushroom Princess',p:0,code:1} },
  hook: { iron:{n:'Iron',p:0}, gold:{n:'Gold',p:300,c:['#ffd24a']}, ice:{n:'Ice',p:300,c:['#8fe8ff']}, toxic:{n:'Toxic',p:400,c:['#8cff4a']}, neon:{n:'Neon Pink',p:400,c:['#ff4ad8']}, rainbow:{n:'Rainbow',p:800,c:['#ff4a4a','#ffd24a','#4aff7a','#4ac8ff','#c04aff']} },
  body: { plain:{n:'Classic',p:0}, night:{n:'Midnight',p:250,c:['#2c3358']}, candy:{n:'Candy',p:250,c:['#ff8fc0']}, jade:{n:'Jade',p:350,c:['#2fae8a']}, royal:{n:'Royal Gold',p:700,c:['#e8b923']} },
  bling: { none:{n:'No bling',p:0}, chain:{n:'Gold Chain',p:200}, shades:{n:'Shades',p:250}, halo:{n:'Halo',p:400}, horns:{n:'Horns',p:400} },
  hat: { none:{n:'No hat',p:0}, pirate:{n:'Pirate Hat',p:350}, tophat:{n:'Top Hat',p:350}, wizard:{n:'Wizard Hat',p:500}, crown:{n:'Crown',p:900}, party:{n:'Party Hat',p:300}, chef:{n:'Chef Hat',p:350}, cowboy:{n:'Cowboy Hat',p:450}, santa:{n:'Santa Hat',p:450}, viking:{n:'Viking Helm',p:700} },
  cloak: { none:{n:'No cloak',p:0}, cape:{n:'Hero Cape',p:600,c:['#c4262e','#ff8a6a']}, shadow:{n:'Shadow Cloak',p:500,c:['#24202e','#6a5a8a']}, leaf:{n:'Leaf Cloak',p:500,c:['#3f7d3a','#a8d868']}, royal:{n:'Royal Cloak',p:800,c:['#5a2a8a','#fff7e6']}, galaxy:{n:'Galaxy Cloak',p:900,c:['#1d2a5e','#ffe66d']}, flame:{n:'Flame Cloak',p:1000,c:['#ff5a1f','#ffd24a']} },
  robe: { none:{n:'No robe',p:0}, crimson:{n:'Crimson Robe',p:400,c:['#b32a36','#f0c75a']}, sage:{n:'Forest Robe',p:400,c:['#2f6b45','#d9c48a']}, arcane:{n:'Arcane Robe',p:600,c:['#3b2a78','#8fe8ff']}, emperor:{n:'Emperor Robe',p:900,c:['#e8b923','#b32a36']} },
  shoes: { none:{n:'Bare boots',p:0}, sneakers:{n:'Sneakers',p:200,c:['#e8433a','#ffffff']}, cowboy:{n:'Cowboy Boots',p:300,c:['#9a5b2a','#e8c27a']}, flippers:{n:'Flippers',p:350,c:['#2fb8a0','#bff5e8']}, golden:{n:'Golden Boots',p:700,c:['#ffd24a','#fff3b0']}, tabi:{n:'Ninja Tabi',p:300,c:['#22222c','#c4262e']}, bunny:{n:'Bunny Slippers',p:400,c:['#ffd6e6','#ff7aa8']}, skates:{n:'Roller Skates',p:500,c:['#3a8fe8','#ffd24a']}, rocket:{n:'Rocket Boots',p:900,c:['#c9d1da','#ff6a1f']} },
  trail: { none:{n:'No trail',p:0}, spark:{n:'Sparkles',p:300,c:['#fff6a0','#ffd24a']}, bubble:{n:'Bubbles',p:300,c:['#cdf3ee','#8fe8ff']}, ember:{n:'Embers',p:500,c:['#ff8a00','#ff3b00']} },
  kill: { none:{n:'Normal',p:0}, confetti:{n:'Confetti',p:400,c:['#ff4a4a','#ffd24a','#4aff7a','#4ac8ff']}, coins:{n:'Coin Burst',p:500,c:['#ffd24a','#fff0a0']}, void:{n:'Dark Blast',p:600,c:['#2a1040','#a04aff']} }
};
const Store = {
  data: { pearls: 300, owned: [], on: {} }, tab: 'char',
  titles: { char: 'Characters', hook: 'Hooks', body: 'Outfits', cloak: 'Cloaks', bling: 'Bling', trail: 'Trails', kill: 'Kill effects' },
  groups: { body: { body: 'Colors', hat: 'Hats', robe: 'Robes', shoes: 'Shoes' } },
  unlock(id) {
    const key = 'char:' + id;
    if (!this.data.owned.includes(key)) this.data.owned.push(key);
    this.data.on.char = id; this.tab = 'char';
    return 'Unlocked: ' + COSMETICS.char[id].n.slice(2) + '!';
  },
  codes: {
    BLAZEHERO() { return this.unlock('tide'); },
    SPORECROWN() { return this.unlock('shroom'); },
    SHELLS100K() { this.data.pearls = Math.max(this.data.pearls, 100000); return 'Added: 100,000 shells.'; },
    TEST200K() { this.data.pearls = Math.max(this.data.pearls, 200000); this.data.testGold = true; return 'Added: 200,000 shells, and 200,000 gold from your next match.'; },
    RESET() { Object.assign(this.data, { pearls: 300, owned: [], on: {}, testGold: false }); return 'Shop reset. Test gold is off.'; }
  },
  redeem() {
    const box = document.getElementById('coupon'), code = box.value.trim().toUpperCase();
    const ok = Object.hasOwn(this.codes, code), msg = ok ? this.codes[code].call(this) : 'That code is not valid.';
    if (ok) { box.value = ''; this.save(); this.render(); }
    document.getElementById('couponMsg').textContent = msg;
  },
  save() { try { localStorage.setItem('goh-store', JSON.stringify(this.data)); } catch (e) {} },
  // Keep only real item names (skins also arrive from other players)
  clean(s) { const out = {}; for (const cat in COSMETICS) if (s && Object.hasOwn(COSMETICS[cat], s[cat])) out[cat] = s[cat]; return out; },
  equipped() { return this.clean(this.data.on); },
  random() { const out = {}; for (const cat in COSMETICS) { const k = Object.keys(COSMETICS[cat]).filter(id => !COSMETICS[cat][id].code); out[cat] = cat !== 'char' && Math.random() < .6 ? k[0] : k[Math.random() * k.length | 0]; } return out; },
  colors(p, cat) { return COSMETICS[cat][p.skin?.[cat]]?.c; },
  award() {
    const me = Game.me(); if (!me) return 0;
    const n = 50 + me.k * 10 + me.a * 5 + (Game.winner === me.team ? 50 : 0);
    this.data.pearls += n; this.save(); return n;
  },
  init() {
    try { Object.assign(this.data, JSON.parse(localStorage.getItem('goh-store'))); } catch (e) {}
    const d = this.data;
    d.owned = d.owned.map(k => k === 'bling:cape' ? 'cloak:cape' : k);
    if (d.on.bling === 'cape') { d.on.cloak = 'cape'; delete d.on.bling; }
    const el = document.getElementById('shop');
    el.innerHTML = `<div class="panel"><aside><h2>Shop</h2><p id="pearls"></p><div id="stabs"></div><div class="coupon"><input id="coupon" maxlength="20" placeholder="Coupon code" autocomplete="off" autocapitalize="characters" spellcheck="false"><button data-redeem="1">Redeem</button><small id="couponMsg" role="status"></small></div><button class="back">Back</button></aside><section><canvas id="prev" width="220" height="190"></canvas><div id="sitems"></div></section></div>`;
    el.onclick = e => {
      const d = e.target.closest('button')?.dataset; if (!d) return;
      if (d.redeem) return this.redeem();
      if (d.tab) this.tab = d.tab;
      if (d.id) {
        const key = d.cat + ':' + d.id, price = COSMETICS[d.cat][d.id].p;
        if ((price || COSMETICS[d.cat][d.id].code) && !this.data.owned.includes(key)) {
          if (COSMETICS[d.cat][d.id].code) return;
          if (this.data.pearls < price) return;
          this.data.pearls -= price; this.data.owned.push(key);
        }
        this.data.on[d.cat] = d.id; this.save();
      }
      this.render();
    };
    document.getElementById('coupon').onkeydown = e => { if (e.key === 'Enter') this.redeem(); };
    this.render();
  },
  faces: {},
  face(id) {
    if (this.faces[id]) return this.faces[id];
    const c = document.createElement('canvas'); c.width = 130; c.height = 140;
    const g = c.getContext('2d'); g.translate(60, 92);
    Art.fighter(g, { id: 'p0', team: 0, x: 0, y: 0, aim: 0, walk: 0, cmd: { mx: 0, my: 0 }, hook: true, skin: { char: id } }, 900);
    return this.faces[id] = c.toDataURL();
  },
  render() {
    document.getElementById('pearls').textContent = `🦪 ${this.data.pearls} shells`;
    document.getElementById('stabs').innerHTML = Object.entries(this.titles).map(([k, n]) => `<button data-tab="${k}" class="${k === this.tab ? 'on' : ''}">${n}</button>`).join('');
    const card = (cat, [id, it]) => {
      const cur = this.data.on[cat] || Object.keys(COSMETICS[cat])[0], has = (!it.p && !it.code) || this.data.owned.includes(cat + ':' + id);
      return `<button data-cat="${cat}" data-id="${id}" class="${id === cur ? 'on' : ''}" ${!has && (it.code || this.data.pearls < it.p) ? 'disabled' : ''}>${it.c ? `<i style="background:linear-gradient(90deg,${it.c.concat(it.c[0]).join()})"></i>` : ''}${cat === 'char' ? `<img alt="" src="${this.face(id)}">` : ''}${it.n}<small>${id === cur ? 'Using' : has ? 'Use' : it.code ? '🔒 Secret code' : '🦪 ' + it.p}</small></button>`;
    };
    document.getElementById('sitems').innerHTML = Object.entries(this.groups[this.tab] || { [this.tab]: '' }).map(([cat, title]) =>
      (title ? `<h4>${title}</h4>` : '') + Object.entries(COSMETICS[cat]).map(e => card(cat, e)).join('')).join('');
  },
  preview(t) {
    if (document.getElementById('shop').hidden) return;
    const g = document.getElementById('prev').getContext('2d'); g.clearRect(0, 0, 220, 190);
    const thrown = this.tab === 'hook';
    const p = { id: 'p0', team: 0, x: 0, y: 0, aim: 0, walk: 0, cmd: { mx: 0, my: 0 }, hook: thrown, skin: this.equipped() };
    g.save(); g.translate(thrown ? 62 : 100, thrown ? 120 : 132); const z = thrown ? 1.15 : 1.5; g.scale(z, z); g.translate(0, -p.y);
    Art.fighter(g, p, t);
    if (thrown) {
      const c = this.colors(p, 'hook'), end = { x: p._hand.x + 66, y: p._hand.y };
      Art.chain(g, Art.chainPoints([p._hand, end], 11, 5, t / 200), c);
      g.save(); g.translate(end.x, end.y); Art.hook(g); g.restore();
    }
    g.restore();
    const tr = this.colors(p, 'trail') || this.colors(p, 'kill');
    if (tr) for (let i = 0; i < 9; i++) { g.fillStyle = tr[i % tr.length]; g.beginPath(); g.arc(40 - (i * 13 + t / 30) % 40, 100 + (i * 29) % 60, 3 + i % 3, 0, 7); g.fill(); }
  }
};
