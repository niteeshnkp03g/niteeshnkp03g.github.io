/* Backdrop: soft colour blobs (aurora) plus a field of small particles that drift on a
   gentle flow, back away from the pointer and ripple outward on click. 2D canvas only,
   no libraries. Fewer particles on small screens, theme-aware, paused when the tab is
   hidden, and one still frame for visitors who prefer reduced motion. */
(() => {
  const canvas = document.getElementById("bg3d");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const root = document.documentElement;
  const small = window.innerWidth <= 768;
  const COUNT = reduce ? 900 : small ? 1200 : 2800;
  let W = 0, H = 0, dpr = 1, px = 0, py = 0, tx = 0, ty = 0;
  const mouse = { x: -9999, y: -9999, on: false };
  const ripples = [];

  const PALETTE = {
    light: { a: "232,160,46", b: "74,111,214", c: "47,168,154", d: "138,111,214", blob: .24, dot: .6 },
    dark:  { a: "242,178,77", b: "122,162,247", c: "76,195,138", d: "167,139,250", blob: .2,  dot: .65 },
  };
  const KEYS = ["a", "b", "c", "d"];
  const blobs = [
    { k: "a", r: .5,  x: .85, y: .12, ax: .08, ay: .06, s: .11, p: 0 },
    { k: "b", r: .55, x: .1,  y: .8,  ax: .09, ay: .07, s: .09, p: 2 },
    { k: "c", r: .42, x: .55, y: .45, ax: .18, ay: .12, s: .07, p: 4 },
    { k: "d", r: .38, x: .2,  y: .2,  ax: .1,  ay: .1,  s: .08, p: 1 },
  ];
  // particles: position, velocity from repel/ripple, size, colour group, drift phase
  const P = Array.from({ length: COUNT }, (_, i) => ({
    x: Math.random(), y: Math.random(), vx: 0, vy: 0,
    s: .7 + Math.random() * 1.5, g: i % 4, ph: Math.random() * 6.28, a: .35 + Math.random() * .65,
  }));

  const G = [0, 1, 2, 3].map(g => P.filter(p => p.g === g));

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  let last = 0;
  function frame(now) {
    const t = reduce ? 3 : now / 1000, dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
    const pal = PALETTE[root.dataset.theme === "dark" ? "dark" : "light"];
    px += (tx - px) * .04; py += (ty - py) * .04;
    ctx.clearRect(0, 0, W, H);
    const big = Math.max(W, H);

    for (const b of blobs) {
      const bx = (b.x + Math.sin(t * b.s + b.p) * b.ax + px * .02) * W;
      const by = (b.y + Math.cos(t * b.s * 1.3 + b.p) * b.ay + py * .02) * H;
      const rad = b.r * big * (1 + Math.sin(t * b.s * 2 + b.p) * .08);
      const g = ctx.createRadialGradient(bx, by, 0, bx, by, rad);
      g.addColorStop(0, `rgba(${pal[b.k]},${pal.blob})`);
      g.addColorStop(.55, `rgba(${pal[b.k]},${pal.blob * .35})`);
      g.addColorStop(1, `rgba(${pal[b.k]},0)`);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }

    // age ripples
    for (let i = ripples.length - 1; i >= 0; i--) { ripples[i].age += dt; if (ripples[i].age > 1.6) ripples.splice(i, 1); }

    const R = 130, R2 = R * R, scrollDrift = (window.scrollY || 0) * .00004;
    for (const p of P) {
      let x = p.x * W, y = p.y * H;
      if (!reduce) {
        // slow flow field
        p.x += (Math.sin(t * .25 + p.ph + p.y * 4) * .006 + p.vx) * dt;
        p.y += (Math.cos(t * .22 + p.ph + p.x * 4) * .006 - .004 - scrollDrift * 0 + p.vy) * dt;
        // cursor repel
        if (mouse.on) {
          const dx = x - mouse.x, dy = y - mouse.y, d2 = dx * dx + dy * dy;
          if (d2 < R2 && d2 > 1) { const d = Math.sqrt(d2), f = (1 - d / R) * 1.6; p.vx += dx / d * f * dt * 3; p.vy += dy / d * f * dt * 3; }
        }
        // click ripples: a ring expanding outward pushes particles near its edge
        if (ripples.length) for (const r of ripples) {
          const dx = x - r.x, dy = y - r.y, d = Math.sqrt(dx * dx + dy * dy), ring = r.age * 520;
          const edge = Math.abs(d - ring);
          if (edge < 40 && d > 1) { const f = (1 - edge / 40) * (1 - r.age / 1.6) * 6; p.vx += dx / d * f * dt; p.vy += dy / d * f * dt; }
        }
        p.vx *= .94; p.vy *= .94;
        if (p.x < -.02) p.x += 1.04; else if (p.x > 1.02) p.x -= 1.04;
        if (p.y < -.02) p.y += 1.04; else if (p.y > 1.02) p.y -= 1.04;
      }
    }
    // draw batched by colour group (4 fills instead of thousands)
    for (let g = 0; g < 4; g++) {
      ctx.fillStyle = `rgba(${pal[KEYS[g]]},${pal.dot * .55})`;
      ctx.beginPath();
      for (const p of G[g]) {
        const x = p.x * W + px * 6 * p.s, y = p.y * H + py * 6 * p.s;
        ctx.rect(x, y, p.s, p.s);
      }
      ctx.fill();
    }
    if (!reduce) requestAnimationFrame(frame);
  }

  window.addEventListener("resize", () => { resize(); if (reduce) frame(0); });
  if (!reduce) {
    window.addEventListener("pointermove", e => {
      tx = (e.clientX / window.innerWidth - .5) * 2; ty = (e.clientY / window.innerHeight - .5) * 2;
      mouse.x = e.clientX; mouse.y = e.clientY; mouse.on = e.pointerType !== "touch";
    }, { passive: true });
    document.addEventListener("pointerleave", () => { mouse.on = false; });
    window.addEventListener("pointerdown", e => { ripples.push({ x: e.clientX, y: e.clientY, age: 0 }); if (ripples.length > 4) ripples.shift(); }, { passive: true });
  }
  if (reduce) new MutationObserver(() => frame(0)).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
  resize();
  requestAnimationFrame(frame);
})();
