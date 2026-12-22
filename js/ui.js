const $ = id => document.getElementById(id);
let paused = false, last = 0, acc = 0, sig = '', boardSig = '', shopOpen = false, shopTab = 'Armor';
const icons = inv => Object.entries(inv).map(([id, n]) => `<span class="ic" title="${CFG.items[id].name}">${CFG.items[id].i}${n > 1 ? `<em>${n}</em>` : ''}</span>`).join('');

function board() {
  const me = Game.me(); if (!me) return;
  const html = [1 - me.team, me.team].map(t => `<div class="side t${t}"><h3>${t === me.team ? 'My team' : 'Enemy'}</h3>` +
    Game.players.filter(p => p.team === t).map(p => `<span class="card${p === me ? ' me' : ''}"><span>${Game.isTop(p) ? '👑 ' : ''}${p.name}${p.streak >= CFG.flameStreak ? ' 🔥' : ''}</span><b>${p.k}/${p.d}/${p.a}</b><div>${icons(p.inv)}</div></span>`).join('') + '</div>').join('');
  if (html !== boardSig) $('boardBody').innerHTML = boardSig = html;
}
const TIERS = ['Basic', 'Combined', 'Legend'];
const tier = it => !it.from ? 0 : it.from.some(x => CFG.items[x].from) ? 2 : 1;
const stats = it => it.desc || Object.entries({ hp: 'HP', spd: 'speed', range: 'range', hspd: 'hook speed', hcd: 's faster hook', dmg: 'hook dmg', melee: 'melee', regen: 'HP/s', gold: 'gold/s', armor: 'armor' }).filter(([k]) => it[k]).map(([k, n]) => `+${it[k] < 1 && k !== 'hcd' ? Math.round(it[k] * 100) + '%' : it[k]} ${n}`).join(', ');
const catIds = c => CFG.cats[c].split(' ').sort((a, b) => tier(CFG.items[a]) - tier(CFG.items[b]));
let shopItem = null;

// Cards are built once per tab and then updated in place, so a tap is never lost and the list keeps its scroll
function drawShop() {
  const ids = catIds(shopTab);
  if (!shopItem) shopItem = ids[0];
  $('shopTabs').innerHTML = Object.keys(CFG.cats).map(c => `<button data-tab="${c}" class="${c === shopTab ? 'on' : ''}">${c}</button>`).join('');
  $('shopList').innerHTML = TIERS.map((name, t) => {
    const row = ids.filter(id => tier(CFG.items[id]) === t);
    return row.length ? `<h4>${name}</h4>` + row.map(id => `<button data-id="${id}"><i>${CFG.items[id].i}</i>${CFG.items[id].name}<b></b><em></em></button>`).join('') : '';
  }).join('');
  $('shopList').scrollTop = 0;
}
function refreshShop(me) {
  $('shopGold').textContent = Math.floor(me.gold);
  for (const el of $('shopList').querySelectorAll('button')) {
    const id = el.dataset.id, c = Game.price(me, id), n = me.inv[id] || 0;
    el.classList.toggle('on', id === shopItem);
    el.classList.toggle('poor', c === null || me.gold < c);
    el.querySelector('b').textContent = c === null ? '—' : c;
    el.querySelector('em').textContent = n ? '×' + n : '';
  }
  const it = CFG.items[shopItem], c = Game.price(me, shopItem);
  const chips = list => list.map(id => `<button data-go="${id}" title="${CFG.items[id].name}">${CFG.items[id].i}</button>`).join('');
  const into = Object.keys(CFG.items).filter(k => CFG.items[k].from?.includes(shopItem));
  const label = c === null ? (it.use ? 'One gadget only' : me.inv[shopItem] ? 'Owned' : 'Slots full') : me.gold < c ? `Need ${Math.ceil(c - me.gold)} more` : `Buy for ${c}`;
  const html = `<div class="about"><i>${it.i}</i><h4>${it.name}</h4><p>${stats(it)}</p>` +
    (it.from ? `<small>Built from</small><div>${chips(it.from)}</div>` : '') +
    (into.length ? `<small>Builds into</small><div>${chips([...new Set(into)])}</div>` : '') +
    `</div><button id="buy" ${c === null || me.gold < c ? 'disabled' : ''}>${label}</button>`;
  if (html !== shopHtml) $('shopInfo').innerHTML = shopHtml = html;
}
let shopHtml = '';
function setShop(open) { shopOpen = open; sig = ''; }
function shop(me) {
  const near = !me.dead && Game.inShop(me), touch = !document.body.classList.contains('desktop');
  if (!near) shopOpen = false;
  // On phones the HOOK button turns into the shop button inside the shop zone
  const btn = $('hookBtn'); btn.classList.toggle('shop', near && touch);
  if (near && touch) { btn.textContent = 'Open shop'; btn.classList.remove('wait'); }
  $('shopBtn').hidden = !near || touch || shopOpen;
  $('shopPanel').hidden = !shopOpen; if (!shopOpen) return;
  if (sig !== shopTab) { drawShop(); sig = shopTab; }
  refreshShop(me);
}
function hud() {
  const me = Game.me(); if (!me) return;
  const t = Math.ceil(Game.time), max = Game.maxHp(me), cd = me.cd ? me.cd.toFixed(1) : '';
  $('time').textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
  $('blue').textContent = Game.score[0]; $('red').textContent = Game.score[1];
  $('kda').textContent = `${me.k}/${me.d}/${me.a}`; $('gold').textContent = Math.floor(me.gold);
  $('hpFill').style.width = 100 * me.hp / max + '%'; $('hpNum').textContent = Math.ceil(me.hp);
  const item = CFG.powers[me.item] || '';
  $('useBtn').hidden = !item; $('useBtn').textContent = item;
  $('daggerBtn').hidden = !Game.st(me, 'blink'); $('potionBtn').hidden = !me.inv.potion;
  const gad = Object.keys(me.inv).find(k => CFG.items[k].use); $('gadgetBtn').hidden = !gad;
  if (gad) $('gadgetBtn').textContent = me.gcd ? Math.ceil(me.gcd) : CFG.items[gad].i + ' F';
  $('hookBtn').textContent = cd || 'HOOK'; $('hookBtn').classList.toggle('wait', !!me.cd);
  const own = icons(me.inv); if ($('owned').innerHTML !== own) $('owned').innerHTML = own;
  shop(me); if (!$('board').hidden) board();
}
function modal(title, over) {
  $('title').textContent = title;
  $('resume').hidden = over; $('again').hidden = !over || !!Net.host;
  const best = k => [...Game.players].sort((a, b) => b[k] - a[k])[0];
  const mvp = [...Game.players].sort((a, b) => Game.rating(b) - Game.rating(a))[0];
  $('stats').innerHTML = !over || !mvp ? '' : `👑 MVP: ${mvp.name} (${mvp.k}/${mvp.d}/${mvp.a})<br>🪝 Longest hook: ${best('longest').longest ? best('longest').name + ', ' + best('longest').longest + ' m' : 'none'}<br>🤝 Most saves: ${best('saves').saves ? best('saves').name + ', ' + best('saves').saves : 'none'}`;
  $('modal').hidden = false;
}
function enter() {
  Input.reset(); paused = false; shopOpen = false; sig = boardSig = ''; Juice.old = {};
  $('menu').hidden = $('lobby').hidden = $('modal').hidden = $('board').hidden = true; $('hud').hidden = false;
}
function home(toLobby) {
  Game.state = 'menu'; Game.players = []; Game.fx = []; Game.crates = []; Game.mines = []; Game.traps = [];
  $('hud').hidden = $('modal').hidden = $('board').hidden = true;
  $('lobby').hidden = !toLobby; $('menu').hidden = !!toLobby;
  if (!toLobby) Net.close();
}
function pause() {
  if (paused || !['play', 'countdown'].includes(Game.state)) return;
  Input.reset(); paused = true; modal('Menu', false);
}
function tick() {
  const online = Net.host || Net.conns.length; // online matches never freeze
  if (Game.state === 'menu' || (paused && !online)) return;
  if (!Net.host) { if (Game.state === 'play' && !paused) Input.apply(Game.me()); Game.update(CFG.step); }
  Net.step();
}
function loop(now) {
  acc += Math.min(0.1, (now - last) / 1000 || 0); last = now;
  for (; acc >= CFG.step; acc -= CFG.step) tick();
  if (Game.state === 'over' && $('modal').hidden && Game.me()) {
    const [b, r] = Game.score;
    modal(`${['Blue wins', 'Red wins'][Game.winner] || 'Draw'}  ${b} : ${r}`, true);
    $('stats').innerHTML += `<br>🦪 +${Store.award()} shells`;
  }
  Sound.watch(); Store.preview(now); draw(); if (Game.state !== 'menu') hud();
  requestAnimationFrame(loop);
}
const show = id => ['menu', 'settings', 'shop', 'lobby'].forEach(s => $(s).hidden = s !== id);
Store.init();
for (const b of document.querySelectorAll('[data-open]')) b.onclick = () => { if (b.dataset.open === 'shop') Store.render(); show(b.dataset.open); };
for (const b of document.querySelectorAll('.back')) b.onclick = () => show('menu');
$('start').onclick = () => { show('lobby'); Net.solo(); };
$('create').onclick = () => Net.create();
$('join').onclick = () => Net.join();
$('leave').onclick = () => { Net.close(); show('menu'); };
$('go').onclick = () => Net.begin();
$('fill').onclick = () => { Net.slots.forEach((s, i) => { if (!s) Net.bot(i); }); };
$('slots').onclick = e => {
  const d = e.target.closest('button')?.dataset; if (!d) return;
  if (d.bot) return Net.bot(+d.bot);
  if (Net.host) Net.host.send({ t: 'move', i: +d.slot }); else Net.move('me', +d.slot);
};
$('again').onclick = () => { home(true); Net.sync(); };
$('pause').onclick = pause;
$('resume').onclick = () => { paused = false; $('modal').hidden = true; };
$('home').onclick = () => home();
const openBoard = () => { boardSig = ''; $('board').hidden = false; board(); };
$('kda').onclick = $('seeBoard').onclick = openBoard;
$('boardClose').onclick = () => $('board').hidden = true;
addEventListener('keydown', e => { if (e.code === 'Tab' && Game.state !== 'menu') { e.preventDefault(); $('board').hidden ? openBoard() : $('board').hidden = true; } });
$('shopPanel').onclick = e => {
  if (e.target === $('shopPanel')) return setShop(false); // tap outside the window
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  const d = b.dataset;
  if (b.id === 'shopClose') setShop(false);
  else if (b.id === 'buy') { if (Net.host) Net.host.send({ t: 'buy', id: shopItem }); else Game.buy(Game.me(), shopItem); }
  else if (d.tab) { shopTab = d.tab; shopItem = null; sig = ''; }
  else if (d.id) shopItem = d.id;
  else if (d.go) { shopItem = d.go; shopTab = Object.keys(CFG.cats).find(c => catIds(c).includes(d.go)); sig = ''; }
};
$('shopBtn').onclick = () => setShop(true);
addEventListener('keydown', e => {
  if (Game.state !== 'play') return;
  if (e.code === 'Escape') setShop(false);
  const me = Game.me();
  if (e.code === 'KeyB' && !e.repeat && me) setShop(!shopOpen && !me.dead && Game.inShop(me));
});
const fullElement = () => document.fullscreenElement || document.webkitFullscreenElement;
function fsChanged() { $('fs').textContent = fullElement() || wantRotate ? 'Exit full screen' : 'Full screen'; resize(); }
$('fs').onclick = async () => {
  const el = document.documentElement, touch = matchMedia('(pointer:coarse)').matches;
  if (fullElement() || wantRotate) {
    wantRotate = false;
    if (fullElement()) await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
  } else {
    try { await (el.requestFullscreen || el.webkitRequestFullscreen).call(el); if (touch) await screen.orientation.lock('landscape'); }
    catch (e) { wantRotate = touch; }
  }
  fsChanged();
};
addEventListener('resize', resize);
document.addEventListener('fullscreenchange', fsChanged);
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
// Capture phase: runs before the aim controls, so a shop tap never fires a hook
$('hookBtn').addEventListener('pointerdown', e => {
  if (!$('hookBtn').classList.contains('shop')) return;
  e.preventDefault(); e.stopImmediatePropagation();
  setShop(!shopOpen);
}, true);
const chat = i => { if (Net.host) Net.host.send({ t: 'chat', i }); else Game.chat(Game.me(), i); };
$('chat').innerHTML = CFG.chats.map((c, i) => `<button data-i="${i}">${c}</button>`).join('');
$('chat').onpointerdown = e => { const b = e.target.closest('button'); if (b) chat(+b.dataset.i); };
addEventListener('keydown', e => { const i = ['Digit1', 'Digit2', 'Digit3'].indexOf(e.code); if (i >= 0 && Game.state === 'play') chat(i); });
// When the page is turned sideways (full screen on an upright phone) the browser scrolls along the wrong axis,
// so lists are dragged by hand. A drag must not also count as a tap on the button under the finger.
let swipe = null, swiped = false;
addEventListener('pointerdown', e => {
  swiped = false; swipe = null;
  if (!view.rot || e.pointerType === 'mouse') return;
  let el = e.target.closest('.screen *, .screen, #shopPanel *');
  while (el && !(el.scrollHeight > el.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(el).overflowY))) el = el.parentElement;
  if (el) swipe = { el, id: e.pointerId, x: e.clientX, top: el.scrollTop };
}, true);
addEventListener('pointermove', e => {
  if (!swipe || e.pointerId !== swipe.id) return;
  const moved = e.clientX - swipe.x; // screen "right" is "up" for the rotated page
  if (Math.abs(moved) > 8) swiped = true;
  if (swiped) swipe.el.scrollTop = swipe.top + moved;
}, true);
for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, () => swipe = null, true);
addEventListener('click', e => { if (swiped) { swiped = false; e.stopPropagation(); e.preventDefault(); } }, true);
ground = buildGround();
Sound.init();
Input.init();
resize();
requestAnimationFrame(loop);
