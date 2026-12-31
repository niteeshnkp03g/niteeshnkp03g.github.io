/* Animated backdrop: big soft colour blobs that drift and blend (aurora), plus small
   dots that float upward like data packets. No lines. Plain canvas, theme-aware,
   paused when the tab is hidden, one still frame for reduced motion. */
(() => {
  const canvas = document.getElementById("bg3d");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const root = document.documentElement;
  let W = 0, H = 0, dpr = 1, px = 0, py = 0, tx = 0, ty = 0;

  const PALETTE = {
    light: { a: "232,160,46", b: "74,111,214", c: "47,168,154", d: "138,111,214", blob: .26, dot: .55 },
    dark:  { a: "242,178,77", b: "122,162,247", c: "76,195,138", d: "167,139,250", blob: .2,  dot: .6 },
  };
  // each blob: colour key, size (fraction of the larger side), drift centre, drift range, speed, phase
  const blobs = [
    { k: "a", r: .5,  x: .85, y: .12, ax: .08, ay: .06, s: .11, p: 0 },
    { k: "b", r: .55, x: .1,  y: .8,  ax: .09, ay: .07, s: .09, p: 2 },
    { k: "c", r: .42, x: .55, y: .45, ax: .18, ay: .12, s: .07, p: 4 },
    { k: "d", r: .38, x: .2,  y: .2,  ax: .1,  ay: .1,  s: .08, p: 1 },
  ];
  const dots = Array.from({ length: 46 }, (_, i) => ({
    x: Math.random(), y: Math.random(), r: .8 + Math.random() * 1.8,
    v: .006 + Math.random() * .014, sw: Math.random() * 6.28, k: "abcd"[i % 4],
  }));

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  let last = 0;
  function frame(now) {
    const t = reduce ? 3 : now / 1000, dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    const p = PALETTE[root.dataset.theme === "dark" ? "dark" : "light"];
    px += (tx - px) * .04; py += (ty - py) * .04;
    ctx.clearRect(0, 0, W, H);
    const big = Math.max(W, H);

    ctx.globalCompositeOperation = "source-over";
    for (const b of blobs) {
      const bx = (b.x + Math.sin(t * b.s + b.p) * b.ax + px * .02) * W;
      const by = (b.y + Math.cos(t * b.s * 1.3 + b.p) * b.ay + py * .02) * H;
      const rad = b.r * big * (1 + Math.sin(t * b.s * 2 + b.p) * .08);
      const g = ctx.createRadialGradient(bx, by, 0, bx, by, rad);
      g.addColorStop(0, `rgba(${p[b.k]},${p.blob})`);
      g.addColorStop(.55, `rgba(${p[b.k]},${p.blob * .35})`);
      g.addColorStop(1, `rgba(${p[b.k]},0)`);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }

    for (const d of dots) {
      if (!reduce) { d.y -= d.v * dt * 6; if (d.y < -.02) { d.y = 1.02; d.x = Math.random(); } }
      const x = (d.x + Math.sin(t * .3 + d.sw) * .012 + px * .01) * W, y = d.y * H;
      const tw = .55 + .45 * Math.sin(t * 1.4 + d.sw);
      ctx.fillStyle = `rgba(${p[d.k]},${p.dot * tw})`;
      ctx.beginPath(); ctx.arc(x, y, d.r, 0, 6.2832); ctx.fill();
    }
    if (!reduce) requestAnimationFrame(frame);
  }

  window.addEventListener("resize", () => { resize(); if (reduce) frame(0); });
  if (!reduce) window.addEventListener("pointermove", e => {
    tx = (e.clientX / window.innerWidth - .5) * 2; ty = (e.clientY / window.innerHeight - .5) * 2;
  }, { passive: true });
  if (reduce) new MutationObserver(() => frame(0)).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
  resize();
  requestAnimationFrame(frame);
})();
