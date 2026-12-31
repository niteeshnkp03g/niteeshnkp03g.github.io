/* 3D backdrop: a perspective floor grid that drifts toward the viewer and a few
   slowly turning wireframe boxes (servers). Plain canvas, no libraries.
   Reads the theme each frame, pauses when the tab is hidden, and draws one still
   frame for visitors who prefer reduced motion. */
(() => {
  const canvas = document.getElementById("bg3d");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const root = document.documentElement;
  let W = 0, H = 0, dpr = 1, px = 0, py = 0, tx = 0, ty = 0;

  const PALETTE = {
    light: { grid: "70,86,120", gridA: .3, warm: "232,160,46", cool: "74,111,214", washW: .24, washC: .18, box: .85 },
    dark:  { grid: "163,169,184", gridA: .22, warm: "242,178,77", cool: "122,162,247", washW: .14, washC: .14, box: .8 },
  };

  const boxes = [
    { x: -11.2, y: 2.0, z: 12, s: .9, sy: 1.3, a: 0.4, v: .12, tone: "warm" },
    { x: 11.9, y: 3.0, z: 13, s: 1.0, sy: 1.5, a: 1.2, v: -.09, tone: "cool" },
    { x: -15.4, y: 4.4, z: 17, s: .9, sy: 1.2, a: 2.1, v: .07, tone: "cool" },
    { x: 15.4, y: 1.2, z: 11, s: .8, sy: 1.1, a: 0.2, v: -.14, tone: "warm" },
    { x: 9.1, y: 5.6, z: 18, s: 1.1, sy: 1.0, a: 2.8, v: .08, tone: "warm" },
    { x: -8.4, y: 5.2, z: 16, s: .8, sy: 1.0, a: 1.6, v: -.11, tone: "cool" },
  ];
  const EDGES = [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function frame(now) {
    const t = reduce ? 0 : now / 1000;
    const p = PALETTE[root.dataset.theme === "dark" ? "dark" : "light"];
    px += (tx - px) * .05; py += (ty - py) * .05;
    ctx.clearRect(0, 0, W, H);

    const f = Math.min(W, H * 1.4) * .9;           // focal length
    const cx = W * .5 + px * 40, hy = H * .6 + py * 24; // vanishing point
    const camH = 2.2;                               // camera height above the floor

    // soft colour in the corners so the light theme is not only black and white
    let g = ctx.createRadialGradient(W * .88, H * .1, 0, W * .88, H * .1, Math.max(W, H) * .55);
    g.addColorStop(0, `rgba(${p.warm},${p.washW})`); g.addColorStop(1, `rgba(${p.warm},0)`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    g = ctx.createRadialGradient(W * .08, H * .85, 0, W * .08, H * .85, Math.max(W, H) * .6);
    g.addColorStop(0, `rgba(${p.cool},${p.washC})`); g.addColorStop(1, `rgba(${p.cool},0)`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    // floor grid: rows slide toward the viewer, columns fan out from the horizon
    const scroll = (window.scrollY || 0) * .0016;
    const move = (t * .35 + scroll) % 1;
    const zNear = 1.4, zFar = 26;
    for (let i = 0; i < 26; i++) {
      const z = zNear + ((i + 1 - move) / 26) * (zFar - zNear) * (1 + (i / 26));
      if (z > zFar || z < zNear) continue;
      const y = hy + (camH * f) / z;
      if (y > H) continue;
      const a = p.gridA * Math.min(1, (y - hy) / (H * .12)) * (1 - z / zFar * .4);
      ctx.strokeStyle = `rgba(${p.grid},${a})`; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }
    for (let j = -16; j <= 16; j++) {
      const wx = j * 1.6;
      const x1 = cx + (wx * f) / zFar, y1 = hy + (camH * f) / zFar;
      const x2 = cx + (wx * f) / zNear, y2 = hy + (camH * f) / zNear;
      const lg = ctx.createLinearGradient(x1, y1, x2, y2);
      lg.addColorStop(0, `rgba(${p.grid},0)`); lg.addColorStop(1, `rgba(${p.grid},${p.gridA})`);
      ctx.strokeStyle = lg; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    }

    // wireframe boxes, far to near so near ones draw on top
    const list = boxes.map(b => {
      const ang = b.a + t * b.v + px * .15;
      const yy = b.y + Math.sin(t * .5 + b.a * 3) * .25;
      return { b, ang, yy };
    }).sort((m, n) => n.b.z - m.b.z);
    for (const { b, ang, yy } of list) {
      const c = Math.cos(ang), s = Math.sin(ang);
      const pts = [];
      for (let k = 0; k < 8; k++) {
        const lx = (k & 1 ? 1 : -1) * b.s, ly = (k & 2 ? 1 : -1) * b.sy, lz = (k & 4 ? 1 : -1) * b.s;
        const X = lx * c - lz * s + b.x, Z = lx * s + lz * c + b.z, Y = ly + yy - camH;
        const k2 = f / Z;
        pts.push([cx + X * k2, hy - Y * k2]);
      }
      const depth = Math.max(.4, 1 - b.z / 26);
      ctx.strokeStyle = `rgba(${p[b.tone]},${p.box * depth})`; ctx.lineWidth = 1.25;
      ctx.beginPath();
      for (const [i, j] of EDGES) { ctx.moveTo(pts[i][0], pts[i][1]); ctx.lineTo(pts[j][0], pts[j][1]); }
      ctx.stroke();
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
