// Lit 3D layer: a humanoid that flies from a random edge into the center, plus a few drones.
window.makeScene = (canvas) => {
  const T = window.THREE, R = Math.random;
  if (!T) return null;
  let gl;
  try { gl = new T.WebGLRenderer({ canvas, alpha: true, antialias: true }); } catch { return null; }
  gl.outputEncoding = T.sRGBEncoding;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(45, 1, .1, 200), half = Math.tan(Math.PI / 8);
  scene.add(new T.HemisphereLight(0xdfe8f5, 0x0c0f13, .5));
  const key = new T.DirectionalLight(0xffffff, 1.35); key.position.set(-4, 6, 5); scene.add(key);
  const rim = new T.DirectionalLight(0x7dffa0, .9); rim.position.set(6, -2, -3); scene.add(rim);

  const shell = new T.MeshStandardMaterial({ color: 0x69727d, roughness: .45, metalness: .25 });
  const dark = new T.MeshStandardMaterial({ color: 0x15181c, roughness: .55, metalness: .4 });
  const glow = new T.MeshBasicMaterial({ color: 0x4cc764 });
  const disc = new T.MeshBasicMaterial({ color: 0xcfd6de, transparent: true, opacity: .1, side: T.DoubleSide, depthWrite: false });
  const flame = new T.MeshBasicMaterial({ color: 0x8dffa6, transparent: true, opacity: .75, blending: T.AdditiveBlending, depthWrite: false });
  const put = (to, geo, mat, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); to.add(m); return m; };
  const ball = new T.SphereGeometry(1, 28, 20), cap = (r, l) => new T.CapsuleGeometry(r, l, 8, 20), cyl = (a, b, h) => new T.CylinderGeometry(a, b, h, 24);

  // humanoid: head up +y, back toward the camera (+z)
  const bot = new T.Group(), body = new T.Group(); bot.add(body); scene.add(bot);
  put(body, cap(.2, .2), shell, 0, .3, 0, 1.55, 1, .95);            // chest
  put(body, cyl(.17, .15, .3), dark, 0, -.02, 0, 1.1, 1, .85);      // waist
  put(body, cap(.13, .08), shell, 0, -.22, 0, 1.45, 1, 1.05);       // pelvis
  put(body, cyl(.07, .08, .16), dark, 0, .66, 0);                   // neck
  put(body, ball, shell, 0, .85, 0, .15, .185, .17);                // head
  put(body, ball, dark, 0, .85, -.045, .13, .13, .142);             // visor
  put(body, ball, dark, .148, .85, 0, .03, .055, .055); put(body, ball, dark, -.148, .85, 0, .03, .055, .055);
  put(body, cap(.12, .2), dark, 0, .32, .2, 1.35, 1, .7);           // backpack
  put(body, cyl(.045, .045, .02), glow, 0, .4, .29).rotation.x = Math.PI / 2;
  const flames = [];
  const jet = (to, x, y, z, s) => { put(to, cyl(.05 * s, .07 * s, .09), dark, x, y, z); const f = put(to, new T.ConeGeometry(.055 * s, .5, 18, 1, true), flame, x, y - .3, z); f.rotation.x = Math.PI; flames.push(f); };
  jet(body, -.1, .06, .23, 1); jet(body, .1, .06, .23, 1);
  const limb = (x, y, up, low, r, foot) => {
    const a = new T.Group(); a.position.set(x, y, 0); body.add(a);
    put(a, ball, dark, 0, 0, 0, r * 1.15, r * 1.15, r * 1.15);
    put(a, cap(r, up - r * 1.6), shell, 0, -up / 2, 0);
    const b = new T.Group(); b.position.y = -up; a.add(b);
    put(b, ball, dark, 0, 0, 0, r * .95, r * .95, r * .95);
    put(b, cap(r * .82, low - r * 1.6), shell, 0, -low / 2, 0);
    if (foot) { put(b, cap(.06, .13), dark, 0, -low - .03, -.05, 1.1, 1, 1).rotation.x = 1.1; }
    else { put(b, ball, dark, 0, -low - .03, 0, .055, .085, .04); }
    return [a, b];
  };
  const [aL, eL] = limb(-.335, .45, .33, .32, .075), [aR, eR] = limb(.335, .45, .33, .32, .075);
  const [lL, kL] = limb(-.13, -.32, .43, .43, .1, 1), [lR, kR] = limb(.13, -.32, .43, .43, .1, 1);

  let trip, W = 1, H = 1;
  const up = new T.Vector3(0, 1, 0), v = new T.Vector3();
  const newTrip = (t0) => {
    const a = R() * Math.PI * 2, d = 5.4, hh = d * half, hw = hh * W / H;
    // project the random angle onto the edge of the screen, then step outside it
    const m = Math.min(1 / Math.max(.001, Math.abs(Math.cos(a))), 1 / Math.max(.001, Math.abs(Math.sin(a))));
    trip = { t0, x: Math.cos(a) * m * (hw + .9), y: Math.sin(a) * m * (hh + 1), z: -d, side: R() < .5 ? -1 : 1, bend: (R() - .5) * 2.6, time: 9 + R() * 3, spin: (R() - .5) * 1.6 };
  };
  const fly = (t) => {
    if (!trip) newTrip(t);
    let u = (t - trip.t0) / trip.time;
    if (u > 1.12) { newTrip(t); u = 0; }
    bot.visible = u >= 0 && u < 1; if (!bot.visible) return;
    const at = (q, o) => { const e = 1 - Math.pow(1 - q, 1.6), w = Math.sin(q * Math.PI) * trip.bend, z = trip.z - Math.pow(q, 1.9) * 75; return o.set((trip.x * (1 - e) - trip.y * w * .16) * (1 + q * 2.5), (trip.y * (1 - e) + trip.x * w * .16) * (1 + q * 2.5), z); };
    at(u, bot.position); at(Math.min(1, u + .02), v).sub(bot.position);
    v.z *= .22; v.normalize();
    bot.quaternion.setFromUnitVectors(up, v);
    body.rotation.y = trip.spin * (1 - u) + Math.sin(t * .9) * .25;
    bot.scale.setScalar(u > .9 ? (1 - u) * 10 : 1);
    const s = trip.side, k = Math.sin(t * 2.6) * .09, lead = s > 0 ? [aR, eR] : [aL, eL], rest = s > 0 ? [aL, eL] : [aR, eR];
    lead[0].rotation.set(-2.95, 0, s * .12); lead[1].rotation.set(.12, 0, 0);
    rest[0].rotation.set(.35 + k, 0, s * -.22); rest[1].rotation.set(-.45, 0, 0);
    lL.rotation.set(.2 + k, 0, -.05); lR.rotation.set(.1 - k, 0, .05); kL.rotation.x = .3 - k; kR.rotation.x = .5 + k;
    flames.forEach((f, i) => { f.scale.y = .85 + Math.sin(t * 47 + i * 2) * .2; });
  };

  // drones
  const makeDrone = (i) => {
    const g = new T.Group(), props = []; scene.add(g);
    // three arms carry one LED each, in a fixed colour: green, red, yellow. The fourth has none.
    const leds = [0x35e06a, 0xff3b30, 0xffc928].map(c => { const hex = new T.Color(c).convertSRGBToLinear(); return { hex, core: new T.MeshBasicMaterial(), halo: new T.MeshBasicMaterial({ color: hex, transparent: true, blending: T.AdditiveBlending, depthWrite: false }) }; });
    put(g, cap(.13, .16), shell, 0, .02, 0, 1, 1, .62).rotation.x = Math.PI / 2;
    put(g, new T.BoxGeometry(.2, .07, .26), dark, 0, -.08, 0);
    put(g, ball, dark, 0, -.06, .2, .055, .055, .055); put(g, ball, glow, 0, -.06, .245, .02, .02, .02);
    for (let n = 0; n < 4; n++) {
      const a = Math.PI / 4 + n * Math.PI / 2, x = Math.cos(a) * .42, z = Math.sin(a) * .42;
      const arm = put(g, cyl(.028, .035, .42), dark, x / 2, 0, z / 2); arm.rotation.set(0, -a, Math.PI / 2, 'YXZ');
      put(g, cyl(.055, .06, .1), shell, x, .03, z);
      const led = leds[n];
      if (led) { put(g, ball, led.core, x * 1.08, -.035, z * 1.08, .05, .05, .05); put(g, ball, led.halo, x * 1.08, -.035, z * 1.08, .13, .13, .13); }
      const p = new T.Group(); p.position.set(x, .1, z); g.add(p);
      put(p, new T.BoxGeometry(.5, .008, .04), dark); put(p, cyl(.25, .25, .004), disc); props.push(p);
    }
    return { g, props, leds, dir: 1, alert: 0, z: -9.5 - i * 2.4, a: R() * 9, b: R() * 9, sx: .13 + R() * .09, sy: .17 + R() * .1, vx: 0, vy: 0, x: 0, y: 0, ox: 0, oy: 0 };
  };
  const drones = [0, 1, 2, 3].map(makeDrone);
  const hover = (d, t, dt, px, py) => {
    const hh = -d.z * half, hw = hh * W / H, mx = (px / W * 2 - 1) * hw, my = -(py / H * 2 - 1) * hh;
    const tx = Math.sin(t * d.sx + d.a) * hw * .86, ty = Math.sin(t * d.sy + d.b) * hh * .72 + Math.sin(t * 1.9 + d.a) * .06;
    // LEDs: green blinks going up, red going down, yellow and red take turns while dodging the cursor
    const climb = Math.cos(t * d.sy + d.b); if (Math.abs(climb) > .12) d.dir = Math.sign(climb);
    const qx = d.x - mx, qy = d.y - my, q = Math.hypot(qx, qy) || 1, near = hh * .5;   // dodge the cursor
    const f = px > -900 && q < near ? (1 - q / near) * 26 : 0;
    if (f > 2) d.alert = t + .8;   // flash yellow and red while dodging
    d.vx += ((tx - d.x) * 2.2 - d.vx * 2.4 + qx / q * f) * dt; d.vy += ((ty - d.y) * 2.2 - d.vy * 2.4 + qy / q * f) * dt;
    d.x += d.vx * dt; d.y += d.vy * dt;
    if (!d.on) { d.on = 1; d.x = tx; d.y = ty; }
    const warn = t < d.alert, half2 = (t * 2.5) % 1 < .5, on = (t * .9 + d.a) % 1 < .55 || !dt;
    d.leds.forEach((l, n) => {   // n: 0 green, 1 red, 2 yellow
      const lit = warn ? (n === 1 ? half2 : n === 2 && !half2) : on && n === (d.dir > 0 ? 0 : 1);
      if (lit) l.core.color.copy(l.hex); else l.core.color.copy(l.hex).multiplyScalar(.12);
      l.halo.opacity = lit ? .5 : 0;
    });
    d.g.position.set(d.x, d.y, d.z);
    const c = (n) => Math.max(-.6, Math.min(.6, n));
    d.g.rotation.set(.38 + c(d.vy * .1), Math.sin(t * .25 + d.a) * .7, c(-d.vx * .28));
    d.props.forEach((p, n) => { p.rotation.y += (n % 2 ? 1 : -1) * 34 * dt; });
  };
  return {
    size(w, h) { W = w; H = h; gl.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); drones.forEach((d, i) => { d.g.visible = w > 760 || i % 2 === 1; }); },
    draw(t, dt, px, py) { fly(t); drones.forEach(d => { if (d.g.visible) hover(d, t, dt, px, py); }); gl.render(scene, cam); },
  };
};
