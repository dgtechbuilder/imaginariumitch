// Controllers for the Unity WebGL build. The compiled game listens to the keyboard and the mouse, so this turns a
// controller into those: the left stick or D-pad holds the arrow keys, the right stick moves a pointer, and the buttons
// press the game's own keys (window.UNITY_PADS below sets them per game). pad.js reads the controllers and also moves
// through the web page's own screens (Get Started, the set-up form).
(function () {
  if (!window.Pad) return;
  const cfg = Object.assign({ canvas: '#unity-canvas', menu: () => null, a: 'KeyE', x: 'Space', y: 'Space', b: 'Escape', rows: [] }, window.UNITY_PADS);
  const canvas = () => document.querySelector(cfg.canvas);
  const KEYS = { KeyE: ['e', 69], Space: [' ', 32], Escape: ['Escape', 27], Enter: ['Enter', 13], KeyW: ['w', 87], KeyA: ['a', 65], KeyS: ['s', 83], KeyD: ['d', 68], KeyF: ['f', 70], KeyX: ['x', 88], ArrowUp: ['ArrowUp', 38], ArrowDown: ['ArrowDown', 40], ArrowLeft: ['ArrowLeft', 37], ArrowRight: ['ArrowRight', 39] };
  const down = new Set();
  const key = (type, code) => {
    const [k, n] = KEYS[code], e = new KeyboardEvent(type, { key: k, code, bubbles: true, cancelable: true });
    Object.defineProperty(e, 'keyCode', { value: n }); Object.defineProperty(e, 'which', { value: n });
    e.fromPad = true; (canvas() || document).dispatchEvent(e);
  };
  const hold = (code, on) => { if (on && !down.has(code)) { down.add(code); key('keydown', code); } else if (!on && down.has(code)) { down.delete(code); key('keyup', code); } };

  // the pointer: a drawn arrow, plus the mouse events the game expects
  const dot = document.createElement('div');
  dot.setAttribute('aria-hidden', 'true');
  dot.style.cssText = 'position:fixed;left:0;top:0;z-index:2147483000;width:30px;height:30px;margin:-3px 0 0 -3px;pointer-events:none;display:none;filter:drop-shadow(0 2px 3px rgba(0,0,0,.5))';
  dot.innerHTML = '<svg viewBox="0 0 24 24" width="30" height="30"><path d="M3 2l16 9-7 2-3 7z" fill="#fff" stroke="#111" stroke-width="1.8" stroke-linejoin="round"/></svg>';
  let px = null, py = null, shown = false, pressed = false, idle = 0;
  const mouse = (type, buttons) => {
    const c = canvas(); if (!c) return;
    const o = { clientX: px, clientY: py, screenX: px, screenY: py, bubbles: true, cancelable: true, view: window, button: 0, buttons };
    c.dispatchEvent(new PointerEvent('pointer' + type, Object.assign({ pointerId: 1, pointerType: 'mouse', isPrimary: true }, o)));
    c.dispatchEvent(new MouseEvent('mouse' + type, o));
  };
  const show = (on) => { if (on === shown) return; shown = on; dot.style.display = on ? 'block' : 'none'; if (on && !dot.isConnected) document.body.appendChild(dot); };
  const press = (on) => { if (on === pressed) return; pressed = on; mouse(on ? 'down' : 'up', on ? 1 : 0); };
  const letGo = () => { for (const c of [...down]) hold(c, false); press(false); };

  // The game's own code reads controllers too, and would walk about behind the set-up form or act twice on one press,
  // so only this file gets to see them.
  let source;
  if (navigator.getGamepads) {
    source = navigator.getGamepads.bind(navigator);
    try { Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [] }); } catch (e) { source = undefined; }
  }

  Pad.init({
    source,
    covered: true,
    menu: cfg.menu,
    first: cfg.first || [],
    onback: cfg.onback, onstart: cfg.onstart,
    onlost: letGo, onpanel: letGo,
    onmode: (on) => { letGo(); if (!on) show(false); },
    rows: [['Walk', 'Left stick or d-pad', 'WASD or arrow keys']].concat(cfg.rows, [['Move the pointer', 'Right stick', 'Mouse'], ['Click where the pointer is', '{7}, or {ok} while it shows', 'Mouse button'], ['Back', '{1}', 'Esc'], ['This list', '{8}', 'F2']]),
    frame(list, dt, root) {
      if (!list.length) return;
      if (root) { letGo(); show(false); return; }
      const c = canvas(); if (!c) return;
      const held = (i) => list.some((p) => p.held[i]), yes = list.some((p) => p.held[Pad.ok(p)]), no = list.some((p) => p.held[Pad.back(p)]);
      let x = 0, y = 0, rx = 0, ry = 0;
      for (const p of list) { x += p.x; y += p.y; rx += p.rx; ry += p.ry; }
      const r = c.getBoundingClientRect(), walking = Math.hypot(x, y) > 0.4;
      if (px === null) { px = r.left + r.width / 2; py = r.top + r.height / 2; }
      if (Math.hypot(rx, ry) > 0.12) {
        const speed = Math.max(r.width, r.height) * 0.75 * dt, m = Math.hypot(rx, ry);
        px = Math.min(r.right - 2, Math.max(r.left + 1, px + rx * m * speed)); py = Math.min(r.bottom - 2, Math.max(r.top + 1, py + ry * m * speed));
        show(true); idle = 0; mouse('move', pressed ? 1 : 0);
      } else if (shown && (walking || (idle += dt) > 12) && !pressed) show(false);
      if (shown) dot.style.transform = 'translate(' + px + 'px,' + py + 'px)';
      hold('ArrowLeft', x < -0.4); hold('ArrowRight', x > 0.4); hold('ArrowUp', y < -0.4); hold('ArrowDown', y > 0.4);
      const fire = !!cfg.fire && (held(cfg.fire[0]) || held(7)); // games where a click anywhere is an action
      const click = fire || (!cfg.fire && held(7)) || (shown && (yes || held(7))) || (pressed && yes);
      if (fire && !shown && !pressed) { px = r.left + r.width / 2; py = r.top + r.height / 2; mouse('move', 0); } // the middle, clear of any button
      if (click && !fire && !shown) { show(true); idle = 0; mouse('move', 0); }
      press(click); if (click) idle = 0;
      const want = { [cfg.a]: held(0) && !click && !shown };
      for (const [i, code] of [[2, cfg.x], [3, cfg.y]]) if (code && !(cfg.fire && cfg.fire[0] === i)) want[code] = want[code] || held(i);
      if (cfg.b) want[cfg.b] = shown ? no : held(1);
      for (const code in want) if (!code.startsWith('Arrow') || want[code] || !walking) hold(code, want[code] || (code === 'ArrowUp' && y < -0.4));
    },
  });
})();
