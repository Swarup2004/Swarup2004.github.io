// Small live sketches for the projects list, one per project, drawn in grains.
// makeSketch(canvas) returns {set(name), size(), draw(dt, pointerX, pointerY)}
window.makeSketch = canvas => {
  const g = canvas.getContext('2d'), { sin, cos, hypot, atan2, max, min, PI, random: R } = Math;
  const INK = '#e6e8ea', DIM = '#6b727b', GO = '#4cc764', RED = '#ff5a4d', SUN = '#ffc928';
  let W = 1, H = 1, S = 1, t = 0, born = 0, now = null, P = null;   // units: height is 2, centre is 0,0
  const dot = (x, y, c, s = 2, a = 1) => { g.globalAlpha = a * min(1, born * 2.5); g.fillStyle = c; g.fillRect(W / 2 + x * S - s / 2, H / 2 + y * S - s / 2, s, s); };
  const line = (x, y, u, v, c, s, a, gap = 6) => { const n = max(1, hypot(u - x, v - y) * S / gap | 0); for (let i = 0; i <= n; i++) dot(x + (u - x) * i / n, y + (v - y) * i / n, c, s, a); };
  const ring = (x, y, r, c, s, a, gap = 6, flat = 1) => { const n = max(6, r * S * 6.283 / gap | 0); for (let i = 0; i < n; i++) dot(x + cos(i / n * 6.283) * r, y + sin(i / n * 6.283) * r * flat, c, s, a); };
  const wide = () => W / 2 / S, ease = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), clamp = (v, a, b) => max(a, min(b, v));

  const all = {
    // a quadrotor loses most of one motor, drops, then settles back on its target
    fault() {
      let y = 0, vy = 0, roll = 0, vr = 0, x = 0, vx = 0, was = false; const push = [1, 1, 1, 1], rain = Array.from({ length: 170 }, () => ({ m: R() * 4 | 0, k: R(), o: R() - .5, w: R() }));
      return dt => {
        const bad = t % 9 > 2.5; if (bad && !was) { vy += 1.5; vr += 2.4; vx -= .5; } was = bad;
        if (P) { const dx = x - P.x, dy = y - P.y, q = hypot(dx, dy) || 1; if (q < .7) { vx += dx / q * 5 * dt; vy += dy / q * 5 * dt; vr += dx / q * 6 * dt; } }
        vy += (-y * 7 - vy * 3) * dt; y += vy * dt; vx += (-x * 5 - vx * 2.6) * dt; x += vx * dt; vr += (-roll * 16 - vr * 3.4) * dt; roll += vr * dt;
        const c = cos(roll), s = sin(roll), at = (a, b, h = 0) => [x + a * c - h * s, y + b * .34 + a * s + h * c];
        ring(0, 0, 1.12, DIM, 2, .7, 11, .34); line(-.07, 0, .07, 0, DIM, 2, .9); line(0, -.07, 0, .07, DIM, 2, .9);
        const arms = [[-.68, -.68], [.68, -.68], [-.68, .68], [.68, .68]];
        push.forEach((v, i) => push[i] = ease(v, bad ? (i === 3 ? .42 : 1.2) : 1, 6, dt));
        for (const r of rain) { r.k += dt * (.9 + r.w * .5); if (r.k > 1) r.k = 0; const [u, v] = at(...arms[r.m]), n = push[r.m]; dot(u + r.o * .34 * (1 - r.k * .4), v + .05 + r.k * .62 * n * n, bad && r.m === 3 ? RED : GO, 2, (1 - r.k) * .9); }
        arms.forEach(([a, b], i) => { const [u, v] = at(a, b), [o, q] = at(a * .16, b * .16); line(o, q, u, v, INK, 2.4, 1, 5); const col = bad && i === 3 ? RED : INK; for (let k = 0; k < 40; k++) { const w = k / 40 * 6.283, [e, f] = at(a + cos(w) * .33, b + sin(w) * .33, -.03); dot(e, f, col, 2.2, .35 + .65 * ((k / 40 * 2 + t * 5 * push[i]) % 1)); } });
        ring(x, y, .13, INK, 2.6, 1, 4, .6); ring(x, y, .06, GO, 2.6, 1, 4, .6);
      };
    },
    // seven joints reach for a point and keep every link out of the obstacles
    arm() {
      const n = 7, L = .3, bx = -.75, by = .9, J = Array.from({ length: n + 1 }, (_, i) => [bx + i * .03, by - i * L]), trail = [], O = [[-.05, .12, .24], [.62, -.42, .22], [-.72, -.5, .18]], goals = [[.55, .3], [.15, -.6], [1.05, -.15], [-.35, -.35], [.3, .62]];
      let k = 0, wait = 0, gx = .3, gy = -.3;
      return dt => {
        wait += dt; if (wait > 3.2) { wait = 0; k = (k + 1) % goals.length; }
        let [ax, ay] = P ? [P.x, P.y] : goals[k]; const far = hypot(ax - bx, ay - by); if (far > 1.95) { ax = bx + (ax - bx) / far * 1.95; ay = by + (ay - by) / far * 1.95; } ay = min(ay, .84);
        for (const [x, y, r] of O) { const d = hypot(ax - x, ay - y) || 1, m = r + .1; if (d < m) { ax = x + (ax - x) / d * m; ay = y + (ay - y) / d * m; } }
        gx = ease(gx, ax, 2.4, dt); gy = ease(gy, ay, 2.4, dt);
        for (const [x, y, r] of O) { const d = hypot(gx - x, gy - y) || 1, m = r + .07; if (d < m) { gx = x + (gx - x) / d * m; gy = y + (gy - y) / d * m; } }
        const pull = (a, b) => { const d = hypot(b[0] - a[0], b[1] - a[1]) || 1; b[0] = a[0] + (b[0] - a[0]) / d * L; b[1] = a[1] + (b[1] - a[1]) / d * L; };
        for (let it = 0; it < 14; it++) {
          J[n][0] = gx; J[n][1] = gy; for (let i = n - 1; i >= 0; i--) pull(J[i + 1], J[i]);
          for (let i = 1; i < n; i++) { for (const [x, y, r] of O) { const d = hypot(J[i][0] - x, J[i][1] - y) || 1, m = r + .1; if (d < m) { J[i][0] = x + (J[i][0] - x) / d * m; J[i][1] = y + (J[i][1] - y) / d * m; } } J[i][1] = min(J[i][1], .84); }
          J[0][0] = bx; J[0][1] = by; for (let i = 0; i < n; i++) pull(J[i], J[i + 1]);
        }
        for (const [x, y, r] of O) for (let q = r; q > .02; q -= .055) ring(x, y, q, DIM, 2, q === r ? 1 : .45, 7);
        const e = J[n]; trail.push([...e]); if (trail.length > 150) trail.shift(); trail.forEach((p, i) => i % 2 || dot(p[0], p[1], GO, 2, i / 170));
        line(-1.25, .93, 1.25, .93, DIM, 2, .8, 9); ring(ax, ay, .075, GO, 2.4, 1, 5);
        for (let i = 0; i < n; i++) { const [a, b] = J[i], [c, d] = J[i + 1], l = hypot(c - a, d - b) || 1, ox = -(d - b) / l * .022, oy = (c - a) / l * .022; line(a + ox, b + oy, c + ox, d + oy, INK, 2.2, 1, 5); line(a - ox, b - oy, c - ox, d - oy, INK, 2.2, 1, 5); }
        for (let i = 0; i < n; i++) ring(J[i][0], J[i][1], .05, INK, 2.6, 1, 4); ring(e[0], e[1], .035, GO, 3, 1, 4);
      };
    },
    // four drones change formation and never touch
    swarm() {
      const F = [[[-.9, 0], [-.3, 0], [.3, 0], [.9, 0]], [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]], [[0, -.75], [.75, 0], [0, .75], [-.75, 0]], [[0, -.55], [-.45, 0], [.45, 0], [.9, .55]], [[0, -.65], [-.7, .5], [.7, .5], [0, .1]]];
      const D = F[0].map(p => ({ x: p[0], y: p[1], vx: 0, vy: 0, tail: [] })); let slot = [0, 1, 2, 3], k = -1;
      return dt => {
        const n = (t / 3.6 | 0) % 5; if (n !== k) { k = n; const free = [0, 1, 2, 3]; slot = D.map(d => { let b = 0; free.forEach((q, i) => { if (hypot(F[k][q][0] - d.x, F[k][q][1] - d.y) < hypot(F[k][free[b]][0] - d.x, F[k][free[b]][1] - d.y)) b = i; }); return free.splice(b, 1)[0]; }); }
        D.forEach((d, i) => { const [a, b] = F[k][slot[i]]; let fx = (a - d.x) * 7 - d.vx * 4, fy = (b - d.y) * 7 - d.vy * 4; const shy = (x, y, r, f) => { const q = hypot(d.x - x, d.y - y) || 1; if (q < r) { fx += (d.x - x) / q * (1 - q / r) * f; fy += (d.y - y) / q * (1 - q / r) * f; } }; D.forEach(o => o !== d && shy(o.x, o.y, .5, 16)); if (P) shy(P.x, P.y, .6, 26); d.vx += fx * dt; d.vy += fy * dt; });
        F[k].forEach(p => ring(p[0], p[1], .05, DIM, 2, .9, 6));
        for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) line(D[i].x, D[i].y, D[j].x, D[j].y, DIM, 1.6, .55, 11);
        D.forEach(d => { d.x += d.vx * dt; d.y += d.vy * dt; d.tail.push([d.x, d.y]); if (d.tail.length > 60) d.tail.shift(); d.tail.forEach((p, i) => i % 2 || dot(p[0], p[1], GO, 2, i / 75)); });
        D.forEach(d => { ring(d.x, d.y, .25, GO, 1.8, .4, 9); for (let m = 0; m < 4; m++) { const a = m * PI / 2 + PI / 4 + d.vx * .3, u = d.x + cos(a) * .13, v = d.y + sin(a) * .13; line(d.x, d.y, u, v, INK, 2.2, 1, 4); ring(u, v, .055, INK, 2, .9, 4); } dot(d.x, d.y, GO, 5); });
      };
    },
    // three searchers share out a room and light up what they have covered
    search() {
      const N = 22, M = 14, C = .125, cx = i => (i - N / 2 + .5) * C, cy = j => (j - M / 2 + .5) * C; let seen, A, end;
      const reset = () => { seen = new Float32Array(N * M); end = 0; A = [[1, 1], [N - 2, 1], [N / 2, M - 2]].map(([i, j]) => ({ x: cx(i), y: cy(j), a: 0, go: -1, tail: [] })); }; reset();
      return dt => {
        let left = 0; for (let i = 0; i < N * M; i++) if (!seen[i]) left++;
        if (!left && (end += dt) > 1.6) reset();
        A.forEach((d, n) => {
          if (left && (d.go < 0 || seen[d.go])) { let best = 1e9; for (let i = 0; i < N * M; i++) if (!seen[i]) { const x = cx(i % N), y = cy(i / N | 0); let s = hypot(x - d.x, y - d.y); A.forEach((o, m) => { if (m !== n) s += max(0, .9 - hypot(x - o.x, y - o.y)) * .8; }); if (s < best) { best = s; d.go = i; } } }
          let a = d.x, b = d.y; if (left) { a = cx(d.go % N); b = cy(d.go / N | 0); } const q = hypot(a - d.x, b - d.y);
          if (q > .01) { const w = atan2(b - d.y, a - d.x); d.a += atan2(sin(w - d.a), cos(w - d.a)) * min(1, dt * 7); const v = min(.62 * dt, q); d.x += (a - d.x) / q * v; d.y += (b - d.y) / q * v; }
          for (let i = 0; i < N * M; i++) if (!seen[i] && hypot(cx(i % N) - d.x, cy(i / N | 0) - d.y) < .2) seen[i] = .01;
          d.tail.push([d.x, d.y]); if (d.tail.length > 110) d.tail.shift();
        });
        for (let i = 0; i < N * M; i++) { if (seen[i]) seen[i] = min(1, seen[i] + dt * 2.5); const s = seen[i]; dot(cx(i % N), cy(i / N | 0), s ? GO : DIM, s ? 3 + (1 - s) * 5 : 2, s ? .32 + (1 - s) * .6 : .6); }
        const w = N / 2 * C + .06, h = M / 2 * C + .06; line(-w, -h, w, -h, INK, 2, .8); line(w, -h, w, h, INK, 2, .8); line(w, h, -w, h, INK, 2, .8); line(-w, h, -w, -h, INK, 2, .8);
        A.forEach(d => { d.tail.forEach((p, i) => i % 3 || dot(p[0], p[1], INK, 2, i / 150)); ring(d.x, d.y, .07, INK, 2.8, 1, 4); ring(d.x, d.y, .2, GO, 2, .9, 7); line(d.x, d.y, d.x + cos(d.a) * .13, d.y + sin(d.a) * .13, INK, 2.8, 1, 4); });
      };
    },
    // a photo and a few lines of text flow together and come out as one price
    price() {
      const px = 9, bitsN = 190, flow = Array.from({ length: bitsN }, () => ({ k: R(), a: R(), b: R(), top: R() < .5, o: R() - .5 })); let img = [], txt = [], k = -1, lvl = .5;
      return dt => {
        const n = t / 5 | 0; if (n !== k) { k = n; const u = 2 + R() * 4, v = 2 + R() * 4, r = 1.8 + R() * 1.8; img = Array.from({ length: px * px }, (_, i) => max(.12, 1 - hypot(i % px - u - 1, (i / px | 0) - v - 1) / r) * (.75 + R() * .25)); txt = [0, 1, 2, 3].map(() => .35 + R() * .6); }
        const x0 = -1.3, y0 = -.82; for (let i = 0; i < px * px; i++) dot(x0 + (i % px) * .085, y0 + (i / px | 0) * .085, INK, 5.5, .14 + img[i] * .86);
        txt.forEach((l, i) => line(x0, .26 + i * .14, x0 + l * .72, .26 + i * .14, INK, 3, .85, 7));
        const sx = -.5; for (const f of flow) { f.k += dt * (.28 + f.a * .16); if (f.k > 1) { f.k = 0; f.b = R(); } const q = f.k, m = .62; let x, y; if (q < m) { const e = q / m, s = e * e * (3 - 2 * e), y1 = f.top ? y0 + f.b * .7 : .26 + f.b * .45; x = sx + e * .72; y = y1 + (f.o * .3 - y1) * s; } else { const e = (q - m) / (1 - m); x = .22 + e * .5; y = f.o * .3 * (1 - e); } dot(x, y, q < m ? INK : GO, 2.2, .35 + .65 * sin(q * PI)); }
        for (let r = .07; r < .25; r += .055) ring(.22, 0, r, GO, 2.2, .4 + .5 * (sin(t * 4 - r * 26) * .5 + .5), 6);
        const tag = [[.78, 0], [.98, -.24], [1.4, -.24], [1.4, .24], [.98, .24]]; tag.forEach((p, i) => { const q = tag[(i + 1) % 5]; line(p[0], p[1], q[0], q[1], INK, 2.6, 1, 5); }); ring(.94, 0, .03, INK, 2, 1, 4);
        g.globalAlpha = min(1, born * 2.5); g.fillStyle = GO; g.font = `600 ${.26 * S}px Geist,system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('$', W / 2 + 1.19 * S, H / 2 + .01 * S);
      };
    },
    // a two-wheeled robot drives to a position and turns to the asked heading
    wheels() {
      const goals = [[.8, -.45, -1.2], [-.7, -.5, 2.6], [.1, .55, 0], [-.9, .4, -2], [.9, .35, 1.2]]; let k = 0, x = -.9, y = .5, a = -.3, wl = 0, wr = 0, rest = 0; const trail = [];
      return dt => {
        const [u, v, h] = P ? [clamp(P.x, -1.2, 1.2), clamp(P.y, -.85, .85), atan2(P.y - y, P.x - x)] : goals[k], r = hypot(u - x, v - y), wrap = q => atan2(sin(q), cos(q)); let sp = 0, w = 0;
        if (r > .05) { const al = wrap(atan2(v - y, u - x) - a), be = P ? 0 : wrap(h - a - al); sp = min(.75, 1.5 * r) * max(0, cos(al)); w = 4.2 * al - 1.1 * be * min(1, r * 3); rest = 0; } else if (!P) { const e = wrap(h - a); w = 4 * e; if (Math.abs(e) < .05 && (rest += dt) > .7) { rest = 0; k = (k + 1) % goals.length; } }
        w = clamp(w, -3.5, 3.5); x += cos(a) * sp * dt; y += sin(a) * sp * dt; a += w * dt; wl += (sp + w * .14) * dt; wr += (sp - w * .14) * dt;
        for (let i = -10; i <= 10; i++) for (let j = -6; j <= 6; j++) dot(i * .14, j * .14, DIM, 1.8, .5);
        if (sp > .02 && (!trail.length || hypot(trail.at(-1)[0] - x, trail.at(-1)[1] - y) > .025)) trail.push([x, y]); if (trail.length > 130) trail.shift(); trail.forEach((p, i) => dot(p[0], p[1], GO, 2.4, i / trail.length));
        ring(u, v, .1, GO, 2.6, 1, 5); if (!P) { const e = [u + cos(h) * .27, v + sin(h) * .27]; line(u, v, ...e, GO, 2.6, 1, 5); for (const s of [2.6, -2.6]) line(...e, e[0] + cos(h + s) * .08, e[1] + sin(h + s) * .08, GO, 2.6, 1, 4); }
        const at = (p, q) => [x + p * cos(a) - q * sin(a), y + p * sin(a) + q * cos(a)]; ring(x, y, .15, INK, 2.6, 1, 4); line(x, y, ...at(.15, 0), INK, 2.6, 1, 4);
        [[-.19, wl], [.19, wr]].forEach(([q, roll]) => { for (let i = 0; i < 9; i++) { const f = ((i / 9 + roll * 5) % 1 + 1) % 1; dot(...at(f * .2 - .1, q), INK, 4, .45 + (i % 3 ? 0 : .55)); } });
      };
    },
    // values between a few measured points on a river, filled in along its length
    river() {
      const mid = x => sin(x * 2.3) * .36 + sin(x * 4.7 + 1) * .1, posts = [[-1.25, .15], [-.72, .5], [-.2, .92], [.35, .7], [.85, .35], [1.25, .2]].map(([x, v]) => ({ x, y: mid(x), v }));
      const mix = (a, b, f) => a.map((q, i) => q + (b[i] - q) * f), A = [76, 199, 100], B = [255, 201, 40], C = [255, 90, 77], col = v => `rgb(${(v < .5 ? mix(A, B, v * 2) : mix(B, C, v * 2 - 1)).map(q => q | 0)})`;
      const guess = x => { let s = 0, w = 0; for (const p of posts) { const k = 1 / ((x - p.x) ** 2 + .004); s += k * p.v; w += k; } return s / w; }, G = Array.from({ length: 900 }, () => ({ x: R() * 2.9 - 1.45, o: (R() + R() - 1) * .24, s: .05 + R() * .07 }));
      return dt => {
        for (const p of G) { p.x += p.s * dt; if (p.x > 1.45) p.x = -1.45; const e = 1 - Math.abs(p.o) / .26; dot(p.x, mid(p.x) + p.o, col(guess(p.x)), 2.6, .35 + e * .65); }
        for (const s of [-1, 1]) for (let i = 0; i < 150; i++) { const x = -1.45 + i / 149 * 2.9; dot(x, mid(x) + s * .29, DIM, 2, .9); }
        for (const p of posts) { line(p.x, p.y, p.x, p.y - .5, INK, 2, .8, 6); ring(p.x, p.y - .57, .07, INK, 2.6, 1, 4); ring(p.x, p.y - .57, .03, col(p.v), 4, 1, 4); }
        const x = P ? clamp(P.x, -1.4, 1.4) : sin(t * .35) * 1.3, y = mid(x), c = col(guess(x)); posts.map(p => [Math.abs(p.x - x), p]).sort((a, b) => a[0] - b[0]).slice(0, 2).forEach(([, p]) => line(x, y, p.x, p.y, INK, 2, .9, 8)); ring(x, y, .1, INK, 3, 1, 5); for (let r = .02; r < .08; r += .025) ring(x, y, r, c, 3, 1, 4);
      };
    },
  };
  return {
    set(name) { t = 0; born = 0; now = all[name](); },
    size() { const r = canvas.getBoundingClientRect(), d = min(devicePixelRatio || 1, 2); W = r.width || 1; H = r.height || 1; canvas.width = W * d; canvas.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); S = min(H / 2.08, W / 2.96); },
    draw(dt, px, py) { P = px == null ? null : { x: (px - W / 2) / S, y: (py - H / 2) / S }; t += dt; born += dt; g.clearRect(0, 0, W, H); now?.(dt); g.globalAlpha = 1; },
  };
};
