/** Floating virtual stick plus two thumb buttons. Writes into the shared Input. */
export function setupTouch(input) {
  const setMode = (touch) => document.body.classList.toggle('touch', touch);
  setMode(matchMedia('(pointer: coarse)').matches);
  // Hybrid laptops: follow whatever was used last.
  window.addEventListener('pointerdown', (e) => e.pointerType !== 'mouse' && setMode(true), true);
  // Only real keyboard keys: phones also report volume and other side buttons as keys.
  window.addEventListener('keydown', (e) => /^(Key|Arrow|Digit|Escape|Enter|Space|Tab)/.test(e.code) && setMode(false), true);

  const zone = document.querySelector('.stick-zone');
  const stick = zone.querySelector('.stick');
  const knob = stick.querySelector('i');
  const R = 46;
  let id = null;
  let ox = 0;
  let oy = 0;

  zone.addEventListener('pointerdown', (e) => {
    if (id !== null) return;
    id = e.pointerId;
    zone.setPointerCapture(id);
    const b = zone.getBoundingClientRect();
    ox = e.clientX;
    oy = e.clientY;
    stick.style.left = `${Math.max(2, ox - b.left - 58)}px`;
    stick.style.top = `${Math.min(b.height - 118, oy - b.top - 58)}px`;
    stick.style.bottom = 'auto';
    stick.classList.add('on');
  });
  zone.addEventListener('pointermove', (e) => {
    if (e.pointerId !== id) return;
    let dx = e.clientX - ox;
    let dy = e.clientY - oy;
    const d = Math.hypot(dx, dy);
    if (d > R) {
      dx *= R / d;
      dy *= R / d;
    }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    const k = Math.min(1, d / R);
    const live = k < 0.18 ? 0 : 1 / R;
    input.stick.x = dx * live;
    input.stick.y = dy * live;
  });
  const end = (e) => {
    if (e.pointerId !== id) return;
    id = null;
    input.stick.x = input.stick.y = 0;
    knob.style.transform = '';
    stick.removeAttribute('style');
    stick.classList.remove('on');
  };
  // On the window, because the stick may be hidden (cutscene, phone) before the thumb lifts.
  window.addEventListener('pointerup', end);
  window.addEventListener('pointercancel', end);

  const press = (sel, name) =>
    document.querySelector(sel).addEventListener('pointerdown', (e) => {
      e.preventDefault();
      input.emit(name);
    });
  press('#t-use', 'interact');
  press('#t-crouch', 'crouch');

  // Browsers send no click for a tap made while another finger is down, so with a thumb on
  // the stick every other button would be dead. Press those ourselves.
  const taps = new Map();
  let pressed = null;
  window.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'touch') return;
    taps.set(e.pointerId, { button: e.target.closest?.('button'), x: e.clientX, y: e.clientY, shared: false });
    if (taps.size > 1) for (const t of taps.values()) t.shared = true;
  }, true);
  window.addEventListener('pointerup', (e) => {
    const t = taps.get(e.pointerId);
    taps.delete(e.pointerId);
    if (!t?.shared || !t.button || Math.hypot(e.clientX - t.x, e.clientY - t.y) > 24) return;
    pressed = { button: t.button, at: performance.now() };
    t.button.click();
  }, true);
  window.addEventListener('pointercancel', (e) => taps.delete(e.pointerId), true);
  // Should a browser send its own click as well, one press stays one press.
  window.addEventListener('click', (e) => {
    if (!e.isTrusted || !pressed || performance.now() - pressed.at > 500 || !pressed.button.contains(e.target)) return;
    pressed = null;
    e.preventDefault();
    e.stopImmediatePropagation();
  }, true);

  // iOS Safari ignores user-scalable=no; stop pinch and double-tap zoom here.
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  document.addEventListener('contextmenu', (e) => e.preventDefault());
}
