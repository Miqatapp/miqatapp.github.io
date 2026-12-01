// الإدخال: عصا تحكم باللمس + أزرار، وكيبورد للكمبيوتر.
export const input = {
  ax: 0, ay: 0,           // الاتجاه (-1..1)
  pressed: new Set(),     // أزرار ضُغطت هذا الإطار
  keys: new Set(),
  stick: { id: null, ox: 0, oy: 0, x: 0, y: 0 },
  enabled: true,
  hit(name) { return this.pressed.has(name); },
  endFrame() { this.pressed.clear(); },
};

const KEYMAP = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  Space: 'attack', KeyJ: 'attack', KeyZ: 'attack',
  KeyE: 'act', KeyK: 'act', KeyX: 'act', Enter: 'act',
  Escape: 'menu', KeyM: 'menu', KeyI: 'menu',
  KeyQ: 'potion', KeyH: 'potion',
};

function updateAxes() {
  if (input.stick.id !== null) return;
  const k = input.keys;
  let x = (k.has('right') ? 1 : 0) - (k.has('left') ? 1 : 0);
  let y = (k.has('down') ? 1 : 0) - (k.has('up') ? 1 : 0);
  if (x && y) { x *= 0.7071; y *= 0.7071; }
  input.ax = x; input.ay = y;
}

export function initInput() {
  addEventListener('keydown', e => {
    const a = KEYMAP[e.code];
    if (!a) return;
    e.preventDefault();
    if (!e.repeat) {
      input.pressed.add(a);
      if (a === 'up' || a === 'down') input.pressed.add(a === 'up' ? 'navUp' : 'navDown');
    }
    input.keys.add(a);
    updateAxes();
  });
  addEventListener('keyup', e => {
    const a = KEYMAP[e.code];
    if (!a) return;
    input.keys.delete(a);
    updateAxes();
  });
  addEventListener('blur', () => { input.keys.clear(); updateAxes(); });

  // عصا التحكم: تظهر حيث يلمس الإصبع في النصف الأيسر
  const zone = document.getElementById('stick-zone');
  const base = document.getElementById('stick');
  const knob = document.getElementById('knob');
  const R = 46;
  const place = () => {
    const s = input.stick;
    base.style.transform = `translate(${s.ox - 60}px, ${s.oy - 60}px)`;
    let dx = s.x - s.ox, dy = s.y - s.oy;
    const d = Math.hypot(dx, dy);
    if (d > R) { dx = dx / d * R; dy = dy / d * R; }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    if (d < 6) { input.ax = 0; input.ay = 0; return; }
    const m = Math.min(1, d / R), k = m < 0.5 ? m * 2 : 1;
    input.ax = dx / Math.hypot(dx, dy) * k;
    input.ay = dy / Math.hypot(dx, dy) * k;
  };
  zone.addEventListener('pointerdown', e => {
    if (input.stick.id !== null) return;
    e.preventDefault();
    zone.setPointerCapture(e.pointerId);
    const r = zone.getBoundingClientRect();
    Object.assign(input.stick, { id: e.pointerId, ox: e.clientX - r.left, oy: e.clientY - r.top, x: e.clientX - r.left, y: e.clientY - r.top });
    base.classList.add('on');
    place();
  });
  zone.addEventListener('pointermove', e => {
    if (e.pointerId !== input.stick.id) return;
    const r = zone.getBoundingClientRect();
    input.stick.x = e.clientX - r.left; input.stick.y = e.clientY - r.top;
    place();
  });
  const end = e => {
    if (e.pointerId !== input.stick.id) return;
    input.stick.id = null; input.ax = 0; input.ay = 0;
    base.classList.remove('on');
    knob.style.transform = '';
    updateAxes();
  };
  zone.addEventListener('pointerup', end);
  zone.addEventListener('pointercancel', end);

  // الأزرار
  for (const [id, act] of [['btn-attack', 'attack'], ['btn-act', 'act'], ['btn-potion', 'potion'], ['btn-menu', 'menu']]) {
    const b = document.getElementById(id);
    b.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation();
      input.pressed.add(act);
      b.classList.add('down');
      if (navigator.vibrate) try { navigator.vibrate(8); } catch (_) { /* ignore */ }
    });
    const up = () => b.classList.remove('down');
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up);
  }
  // منع التكبير والقائمة الطويلة
  document.addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('gesturestart', e => e.preventDefault());
}
