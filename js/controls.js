// Pointer events only, so a touch is never counted twice as a mouse click.
const view = { s: 1, ox: 0, oy: 0 };
const Input = {
  keys: {}, joy: { x: 0, y: 0 }, aim: 0, drag: 0, shot: null, aiming: false, cancelled: false, fire: false, use: false, dagger: false, potion: false, mouse: null,

  init() {
    const $ = id => document.getElementById(id);
    const joyZone = $('joyZone'), knob = $('knob');
    const drag = (zone, onMove, onEnd) => {
      let id = null, sx, sy;
      zone.addEventListener('pointerdown', e => {
        if (e.pointerType === 'mouse' || id !== null) return;
        id = e.pointerId; sx = e.clientX; sy = e.clientY;
        zone.setPointerCapture(id); e.preventDefault();
      });
      zone.addEventListener('pointermove', e => { if (e.pointerId === id) {
        const dx = e.clientX - sx, dy = e.clientY - sy;
        if (view.rot) onMove(dy, -dx); else onMove(dx, dy);
      } });
      const end = e => { if (e.pointerId === id) { id = null; if (onEnd) onEnd(); } };
      for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) zone.addEventListener(ev, end);
    };
    const point = e => view.rot ? { x: e.clientY, y: innerWidth - e.clientX } : { x: e.clientX, y: e.clientY };
    const setKnob = (x, y) => knob.style.transform = `translate(${x * 45}px,${y * 45}px)`;
    drag(joyZone, (dx, dy) => {
      const len = Math.max(45, Math.hypot(dx, dy));
      this.joy = { x: dx / len, y: dy / len };
      setKnob(this.joy.x, this.joy.y);
    }, () => { this.joy = { x: 0, y: 0 }; setKnob(0, 0); });

    // Drag from HOOK to aim, release to fire; release on the cancel circle to abort. Tap = nearest enemy.
    const hook = $('hookBtn'), cancel = $('cancel');
    let id = null, sx, sy, dragged = false;
    const stop = () => {
      id = null; this.aiming = this.cancelled = false;
      hook.classList.remove('aiming'); cancel.hidden = true; cancel.classList.remove('on');
    };
    hook.addEventListener('pointerdown', e => {
      e.preventDefault();
      if (id !== null || e.pointerType === 'mouse') return;
      id = e.pointerId; sx = e.clientX; sy = e.clientY; dragged = false;
      hook.setPointerCapture(id);
    });
    hook.addEventListener('pointermove', e => {
      if (e.pointerId !== id) return;
      const x = e.clientX - sx, y = e.clientY - sy;
      const dx = view.rot ? y : x, dy = view.rot ? -x : y;
      if (Math.hypot(dx, dy) > 14) {
        dragged = this.aiming = true; this.drag = Math.atan2(dy, dx);
        hook.classList.add('aiming'); cancel.hidden = false;
      }
      if (!dragged) return;
      const c = cancel.getBoundingClientRect();
      this.cancelled = e.clientX > c.left && e.clientX < c.right && e.clientY > c.top && e.clientY < c.bottom;
      cancel.classList.toggle('on', this.cancelled);
    });
    hook.addEventListener('pointerup', e => {
      if (e.pointerId !== id) return;
      if (!this.cancelled) { this.fire = true; this.shot = dragged ? this.drag : this.nearest(); }
      stop();
    });
    hook.addEventListener('pointercancel', stop);
    this.reset = () => { stop(); Object.assign(this, { aim: 0, shot: null, fire: false, keys: {} }); };

    $('useBtn').addEventListener('pointerdown', e => { e.preventDefault(); this.use = true; });
    $('daggerBtn').addEventListener('pointerdown', e => { e.preventDefault(); this.dagger = true; });
    $('gadgetBtn').addEventListener('pointerdown', e => { e.preventDefault(); this.gadget = true; });
    $('potionBtn').addEventListener('pointerdown', e => { e.preventDefault(); this.potion = true; });
    addEventListener('keydown', e => { this.keys[e.code] = true; if (e.code === 'Space') { e.preventDefault(); this.use = true; } if (e.code === 'KeyQ') this.dagger = true; if (e.code === 'KeyE') this.potion = true; if (e.code === 'KeyF') this.gadget = true; });
    addEventListener('keyup', e => this.keys[e.code] = false);
    addEventListener('blur', () => this.keys = {});
    addEventListener('pointermove', e => { if (e.pointerType === 'mouse') this.mouse = point(e); });
    addEventListener('pointerdown', e => {
      document.body.classList.toggle('desktop', e.pointerType === 'mouse');
      if (e.pointerType === 'mouse' && e.button === 0 && Game.state === 'play' && !e.target.closest('button,.screen,#shopPanel')) {
        this.mouse = point(e); this.shot = null; this.fire = true;
      }
    });
    if (matchMedia('(pointer:fine)').matches) document.body.classList.add('desktop');
    addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('gesturestart', e => e.preventDefault());
  },

  apply(p) {
    const k = this.keys;
    const x = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0), y = (k.KeyS ? 1 : 0) - (k.KeyW ? 1 : 0);
    const mx = x || this.joy.x, my = y || this.joy.y;
    if (this.mouse && document.body.classList.contains('desktop'))
      this.aim = Math.atan2((this.mouse.y - view.oy) / view.s - p.y, (this.mouse.x - view.ox) / view.s - p.x);
    else if (this.aiming) this.aim = this.drag;
    else if (mx || my) this.aim = Math.atan2(my, mx);
    if (this.fire && this.shot !== null) this.aim = this.shot;
    Object.assign(p.cmd, { mx, my, aim: this.aim, fire: this.fire });
    Object.assign(p.cmd, { use: this.use, dagger: this.dagger, potion: this.potion, gadget: this.gadget });
    this.fire = this.use = this.dagger = this.potion = this.gadget = false; this.shot = null;
  },

  // Auto-aim for a quick tap
  nearest() {
    const me = Game.me();
    if (!me) return null;
    const t = Game.players.filter(e => e.team !== me.team && !e.dead && !e.shield &&
      dist(me, e) < CFG.hookRange + CFG.radius && clearLine(me, e)).sort((a, b) => dist(me, a) - dist(me, b))[0];
    return t ? Math.atan2(t.y - me.y, t.x - me.x) : null;
  }
};
