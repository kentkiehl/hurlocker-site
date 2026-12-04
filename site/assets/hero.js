/* Hero graphic: a runner on a bar crawl around a map of Albuquerque.
   The runner follows the cursor (or tours from stop to stop when left alone). At each neighbourhood stop a few little
   beers float up in bubbles and the counters go up; back at UNM, the home base, the bubbles are glasses of water,
   a nod to the lab's research on protective behavioral strategies (alternating alcohol with water is one of them).
   The map is a sketch: the Rio Grande, I-25, I-40, Central Avenue, the Sandia Mountains, the West Mesa volcanoes and the
   balloons over Balloon Fiesta Park. Stops are neighbourhoods, not particular businesses, and positions are approximate.
   Colour rule shared with the CANlab design: grey at rest, amber when active. */
(function () {
  const canvas = document.getElementById("hero-canvas");
  if (!canvas) return;
  const wrap = canvas.parentElement, ctx = canvas.getContext("2d");
  wrap.style.aspectRatio = "1.3 / 1"; wrap.style.maxWidth = "680px";
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ACC = "#0f7a80", INK = "#1a2332";

  // Map window (lon, lat) and a plain local projection: at this scale a cosine correction for longitude is enough.
  const B = { lon0: -106.8, lon1: -106.43, lat0: 34.99, lat1: 35.235 }, KX = Math.cos(35.1 * Math.PI / 180);
  // Hand-drawn features, all approximate.
  const CITY = [[-106.76,35.2],[-106.7,35.218],[-106.62,35.214],[-106.56,35.205],[-106.5,35.196],[-106.482,35.14],[-106.482,35.06],[-106.52,35.026],[-106.6,35.014],[-106.66,35.016],[-106.72,35.035],[-106.775,35.058],[-106.788,35.12]];
  const RIVER = [[-106.585,35.235],[-106.61,35.215],[-106.642,35.197],[-106.662,35.168],[-106.676,35.145],[-106.688,35.122],[-106.691,35.105],[-106.69,35.089],[-106.68,35.076],[-106.672,35.062],[-106.674,35.04],[-106.67,35.02],[-106.676,34.99]];
  const I25 = [[-106.572,35.235],[-106.588,35.21],[-106.6,35.185],[-106.612,35.15],[-106.626,35.122],[-106.629,35.106],[-106.636,35.09],[-106.64,35.072],[-106.632,35.05],[-106.628,35.03],[-106.636,34.99]];
  const I40 = [[-106.8,35.052],[-106.76,35.07],[-106.72,35.092],[-106.691,35.105],[-106.66,35.108],[-106.629,35.106],[-106.59,35.104],[-106.55,35.1],[-106.515,35.086],[-106.49,35.074],[-106.46,35.07],[-106.43,35.076]];
  const CENTRAL = [[-106.8,35.04],[-106.75,35.066],[-106.715,35.083],[-106.69,35.089],[-106.652,35.084],[-106.62,35.081],[-106.58,35.078],[-106.54,35.074],[-106.5,35.069],[-106.48,35.066]];
  const PEAKS = [[-106.452,35.228,9],[-106.447,35.21,13],[-106.452,35.19,10],[-106.448,35.168,12],[-106.455,35.147,9],[-106.45,35.126,11],[-106.457,35.104,8],[-106.452,35.05,8],[-106.458,35.03,9],[-106.453,35.008,7]];   // Sandia (north of I-40) and Manzanita ridges
  const VOLCANOES = [[-106.775,35.168],[-106.772,35.152],[-106.778,35.138]];
  const BALLOONS = [[-106.6,35.208,"#e9b949"],[-106.578,35.218,ACC],[-106.622,35.221,"#c8553d"]];
  // [name, lon, lat, options]: home = UNM, where the runner starts; left = label to the left of the marker; dy = label nudge;
  // minor = no fixed label, named in a tag only while it is the stop nearest the runner (used where stops crowd together)
  const STOPS = [["UNM", -106.62, 35.087, { home: 1, dy: -10 }], ["Nob Hill", -106.598, 35.079, { dy: 10 }], ["Downtown", -106.652, 35.084, { left: 1, dy: 2 }], ["EDo", -106.638, 35.079, { minor: 1 }],
    ["Old Town", -106.676, 35.093, { left: 1, dy: -2 }], ["Sawmill", -106.664, 35.1, { minor: 1 }], ["Brewery District", -106.644, 35.116, { left: 1, dy: -3 }], ["Barelas", -106.657, 35.066, { left: 1, dy: 3 }],
    ["Uptown", -106.571, 35.111, { dy: -4 }], ["Northeast Heights", -106.532, 35.142, { left: 1, dy: -9 }], ["Foothills", -106.497, 35.108, { left: 1, dy: -9 }], ["North Valley", -106.643, 35.162, { top: 1 }],
    ["North I-25", -106.596, 35.166, {}], ["Westside", -106.722, 35.138, { left: 1 }], ["South Valley", -106.69, 35.034, { left: 1 }]];

  let W = 0, H = 0, dpr = 1, k = 1, ox = 0, oy = 0, stops = [], dots = [], cityPath = null, lines = {}, peaks = [], volc = [], balloons = [];
  const runner = { x: 0, y: 0, vx: 0, vy: 0, dir: 1, ph: 0 };
  let mouse = null, lastMove = 0, target = 1, recent = [0], wait = 0, bubbles = [], trail = [], step = 0, nStops = 0, nBeers = 0, nWaters = 0, running = false, last = performance.now();
  const P = (lon, lat) => [ox + (lon - B.lon0) * KX * k, oy + (B.lat1 - lat) * k];

  // Smooth line through points (quadratic segments between midpoints)
  function smooth(pts) {
    const p = new Path2D(); p.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length - 1; i++) p.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
    p.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]); return p;
  }

  function build() {
    const r = wrap.getBoundingClientRect();
    W = Math.max(240, r.width); H = Math.max(150, r.height); dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = W * dpr; canvas.height = H * dpr; canvas.style.width = W + "px"; canvas.style.height = H + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const pad = 8, mw = (B.lon1 - B.lon0) * KX, mh = B.lat1 - B.lat0;
    k = Math.min((W - 2 * pad) / mw, (H - 2 * pad - 14) / mh); ox = (W - mw * k) / 2; oy = (H - 14 - mh * k) / 2;
    const M = a => a.map(p => P(p[0], p[1]));
    cityPath = new Path2D(); M(CITY).forEach((p, i) => i ? cityPath.lineTo(p[0], p[1]) : cityPath.moveTo(p[0], p[1])); cityPath.closePath();
    lines = { river: smooth(M(RIVER)), i25: smooth(M(I25)), i40: smooth(M(I40)), central: smooth(M(CENTRAL)), riverPts: M(RIVER), i25Pts: M(I25), i40Pts: M(I40), centralPts: M(CENTRAL) };
    peaks = PEAKS.map(p => { const q = P(p[0], p[1]); return { x: q[0], y: q[1], h: p[2] * k / 1900 }; });
    volc = M(VOLCANOES); balloons = BALLOONS.map(b => { const q = P(b[0], b[1]); return { x: q[0], y: q[1], c: b[2] }; });
    stops = STOPS.map(c => { const q = P(c[1], c[2]), o = c[3] || {}; return { name: c[0], x: q[0], y: q[1], home: !!o.home, left: !!o.left, top: !!o.top, dy: o.dy || 0, minor: !!o.minor, a: 0, cool: 0 }; });
    dots = []; const st = W < 420 ? 11 : 13;
    for (let y = st / 2; y < H; y += st) for (let x = (Math.round(y / st) % 2) * st / 2; x < W; x += st) if (ctx.isPointInPath(cityPath, x * dpr, y * dpr)) dots.push([x, y]);
    runner.x = stops[0].x; runner.y = stops[0].y;
  }

  // A little beer, drawn once on an offscreen canvas and reused in every bubble
  const beer = document.createElement("canvas"); beer.width = beer.height = 96;
  (function () {
    const c = beer.getContext("2d");
    c.fillStyle = "#fff8e6"; c.beginPath(); c.arc(48, 48, 48, 0, 6.283); c.fill();
    c.lineJoin = "round"; c.lineCap = "round";
    c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.moveTo(60, 42); c.bezierCurveTo(79, 40, 79, 68, 60, 66); c.stroke();          // handle
    c.strokeStyle = "#fff8e6"; c.lineWidth = 1.6; c.beginPath(); c.moveTo(61, 44.5); c.bezierCurveTo(75.5, 43.5, 75.5, 64.5, 61, 63.5); c.stroke();
    const g = c.createLinearGradient(0, 34, 0, 78); g.addColorStop(0, "#f6c443"); g.addColorStop(1, "#d98a0b");
    c.fillStyle = g; c.beginPath(); c.roundRect(27, 34, 34, 43, [2, 2, 7, 7]); c.fill();                                             // glass of beer
    c.fillStyle = "rgba(255,255,255,.38)"; c.fillRect(32, 42, 4, 28); c.fillRect(39, 42, 2, 28);                                     // shine
    c.fillStyle = "rgba(255,255,255,.75)"; [[47, 62, 1.6], [52, 54, 1.3], [45, 49, 1.1], [54, 68, 1.2]].forEach(b => { c.beginPath(); c.arc(b[0], b[1], b[2], 0, 6.283); c.fill(); });   // bubbles
    c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.roundRect(27, 34, 34, 43, [2, 2, 7, 7]); c.stroke();
    c.fillStyle = "#fffdf6"; c.beginPath(); [[30, 32, 7.5], [40, 27, 9], [51, 28, 8], [59, 33, 6.5], [44, 34, 8]].forEach(f => { c.moveTo(f[0] + f[2], f[1]); c.arc(f[0], f[1], f[2], 0, 6.283); }); c.fill();   // foam
    c.strokeStyle = INK; c.lineWidth = 2.4; c.beginPath(); c.arc(30, 32, 7.5, 1.9, 4.6); c.arc(40, 27, 9, 3.5, 5.5); c.arc(51, 28, 8, 4.1, 5.9); c.arc(59, 33, 6.5, 4.9, 1.2); c.stroke();
    c.fillStyle = "#fffdf6"; c.beginPath(); c.roundRect(29.5, 36, 5, 11, 2.5); c.fill();                                              // a drip of foam
    c.globalCompositeOperation = "destination-in"; c.beginPath(); c.arc(48, 48, 47, 0, 6.283); c.fill();
  })();

  // A glass of water with ice, for the stop at UNM
  const water = document.createElement("canvas"); water.width = water.height = 96;
  (function () {
    const c = water.getContext("2d");
    c.fillStyle = "#eef6fb"; c.beginPath(); c.arc(48, 48, 48, 0, 6.283); c.fill();
    c.lineJoin = "round"; c.lineCap = "round";
    const glass = () => { c.beginPath(); c.moveTo(30, 22); c.lineTo(66, 22); c.lineTo(61, 78); c.lineTo(35, 78); c.closePath(); };
    c.save(); glass(); c.clip(); c.fillStyle = "#bfe0f2"; c.fillRect(20, 36, 56, 50);
    c.fillStyle = "rgba(255,255,255,.8)"; c.strokeStyle = "rgba(63,99,144,.55)"; c.lineWidth = 1.6;
    [[38, 40, -0.3], [51, 44, 0.35]].forEach(i => { c.save(); c.translate(i[0], i[1]); c.rotate(i[2]); c.beginPath(); c.roundRect(-6, -6, 12, 12, 2); c.fill(); c.stroke(); c.restore(); });   // ice
    c.restore();
    c.strokeStyle = ACC; c.lineWidth = 3; c.beginPath(); c.moveTo(56, 70); c.lineTo(64, 12); c.stroke();                               // straw
    c.strokeStyle = INK; c.lineWidth = 3; glass(); c.stroke();
    c.globalCompositeOperation = "destination-in"; c.beginPath(); c.arc(48, 48, 47, 0, 6.283); c.fill();
  })();

  function arrive(c) {
    c.a = 1; c.cool = 5; const nB = c.home ? 2 : 3 + Math.floor(Math.random() * 3);
    if (c.home) nWaters += nB; else { nBeers += nB; nStops += 1; }
    for (let i = 0; i < nB; i++) { const a = -Math.PI / 2 + (i - (nB - 1) / 2) * 0.5 + (Math.random() - 0.5) * 0.3, sp = 34 + Math.random() * 26;
      bubbles.push({ x: c.x, y: c.y - 26, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: (W < 420 ? 10 : 13) + Math.random() * 5, t: -i * 0.09, life: 2.6 + Math.random() * 0.8, ph: Math.random() * 6.28, water: c.home }); }
  }

  // The runner: a small figure whose legs and arms swing while it moves. (x, y) is the ground under its feet.
  function drawRunner(x, y, dir, speed) {
    const s = Math.max(0.95, Math.min(1.35, W / 480)), moving = speed > 8, ph = runner.ph, sw = moving ? Math.sin(ph) : 0;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = "rgba(26,35,50,.18)"; ctx.beginPath(); ctx.ellipse(0, 0.5, 7.5, 2.2, 0, 0, 6.283); ctx.fill();                    // shadow
    ctx.translate(0, moving ? -Math.abs(Math.cos(ph)) * 1.8 : 0); ctx.scale(dir, 1);
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    const lean = moving ? 0.22 : 0, hipX = 0, hipY = -11, shX = hipX + Math.sin(lean) * 8.5, shY = hipY - Math.cos(lean) * 8.5;
    const limb = (x0, y0, a, bend, l1, l2, col, w) => { const kx = x0 + Math.sin(a) * l1, ky = y0 + Math.cos(a) * l1, fx = kx + Math.sin(a + bend) * l2, fy = ky + Math.cos(a + bend) * l2;
      ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(kx, ky); ctx.lineTo(fx, fy); ctx.stroke(); return [fx, fy]; };
    const leg = (a, back) => { const f = limb(hipX, hipY, a, moving ? -(0.35 + 0.75 * Math.max(0, back)) : 0, 5.6, 5.6, INK, 2.3); ctx.fillStyle = "#e9b949"; ctx.beginPath(); ctx.ellipse(f[0] + 1.1, f[1], 2.2, 1.3, 0, 0, 6.283); ctx.fill(); };
    limb(shX, shY + 1, -sw * 1.05 + 0.1, moving ? 1.25 : 0.12, 4.4, 4.2, "#c9a27c", 2);                                                // far arm
    leg(-sw * 0.85, sw);                                                                                                              // far leg
    ctx.strokeStyle = ACC; ctx.lineWidth = 5.2; ctx.beginPath(); ctx.moveTo(hipX, hipY - 1.5); ctx.lineTo(shX, shY + 1.2); ctx.stroke();   // shirt
    ctx.strokeStyle = INK; ctx.lineWidth = 5.2; ctx.beginPath(); ctx.moveTo(hipX, hipY - 0.6); ctx.lineTo(hipX, hipY + 0.2); ctx.stroke();  // shorts
    leg(sw * 0.85, -sw);                                                                                                              // near leg
    limb(shX, shY + 1, sw * 1.05 - 0.1, moving ? 1.25 : 0.12, 4.4, 4.2, "#d9b38c", 2);                                                 // near arm
    const hx = shX + Math.sin(lean) * 4.4, hy = shY - Math.cos(lean) * 4.4;
    ctx.fillStyle = "#d9b38c"; ctx.beginPath(); ctx.arc(hx, hy, 3.5, 0, 6.283); ctx.fill();                                           // head
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(hx - 0.5, hy - 0.9, 3.6, Math.PI * 0.95, Math.PI * 1.98); ctx.fill();                // hair
    ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(hx - 3.2, hy - 1); ctx.quadraticCurveTo(hx - 6.6, hy - 0.6 + (moving ? Math.sin(ph * 2) * 1.2 : 0), hx - 7, hy + 2.6); ctx.stroke();   // ponytail
    ctx.restore();
  }

  function shield(x, y, txt) {
    ctx.font = "600 8px Inter, system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillStyle = "rgba(111,143,176,.95)"; ctx.beginPath(); ctx.roundRect(x - 8.5, y - 6, 17, 12, [3, 3, 6, 6]); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.fillText(txt, x, y + 0.5);
  }

  function drawMap(t) {
    ctx.fillStyle = "rgba(128,135,147,.3)"; for (const p of dots) { ctx.beginPath(); ctx.arc(p[0], p[1], 1.2, 0, 6.283); ctx.fill(); }
    ctx.strokeStyle = "rgba(100,107,117,.45)"; ctx.lineWidth = 1.1; ctx.lineJoin = "round"; ctx.setLineDash([5, 4]); ctx.stroke(cityPath); ctx.setLineDash([]);
    ctx.lineCap = "round";
    ctx.strokeStyle = "rgba(111,143,176,.28)"; ctx.lineWidth = 9; ctx.stroke(lines.river);                                             // the bosque
    ctx.strokeStyle = "rgba(111,143,176,.9)"; ctx.lineWidth = 2.6; ctx.stroke(lines.river);
    ctx.strokeStyle = "rgba(100,107,117,.55)"; ctx.lineWidth = 3.4; ctx.stroke(lines.i25); ctx.stroke(lines.i40);
    ctx.strokeStyle = "rgba(250,248,244,.9)"; ctx.lineWidth = 1; ctx.stroke(lines.i25); ctx.stroke(lines.i40);
    ctx.strokeStyle = "rgba(199,147,26,.75)"; ctx.lineWidth = 1.6; ctx.setLineDash([6, 4]); ctx.stroke(lines.central); ctx.setLineDash([]);
    const small = W < 420;
    for (const p of peaks) { const h = Math.max(7, p.h * 1.5), w = h * 0.95;                                                          // mountains, pink at the top like a Sandia sunset
      ctx.fillStyle = "rgba(128,135,147,.28)"; ctx.beginPath(); ctx.moveTo(p.x - w, p.y + h * 0.5); ctx.lineTo(p.x, p.y - h * 0.5); ctx.lineTo(p.x + w, p.y + h * 0.5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "rgba(214,110,120,.5)"; ctx.beginPath(); ctx.moveTo(p.x - w * 0.42, p.y - h * 0.08); ctx.lineTo(p.x, p.y - h * 0.5); ctx.lineTo(p.x + w * 0.42, p.y - h * 0.08); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgba(100,107,117,.7)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p.x - w, p.y + h * 0.5); ctx.lineTo(p.x, p.y - h * 0.5); ctx.lineTo(p.x + w, p.y + h * 0.5); ctx.stroke(); }
    for (const v of volc) { ctx.fillStyle = "rgba(100,107,117,.55)"; ctx.beginPath(); ctx.moveTo(v[0] - 5, v[1] + 3); ctx.lineTo(v[0] - 1.5, v[1] - 3); ctx.lineTo(v[0] + 1.5, v[1] - 3); ctx.lineTo(v[0] + 5, v[1] + 3); ctx.closePath(); ctx.fill(); }
    balloons.forEach((b, i) => { const by = b.y + (reduce ? 0 : Math.sin(t * 0.7 + i * 2.1) * 3), bx = b.x + (reduce ? 0 : Math.sin(t * 0.31 + i) * 2), r = small ? 5 : 6.5;
      ctx.strokeStyle = "rgba(26,35,50,.5)"; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(bx - r * 0.55, by + r * 0.8); ctx.lineTo(bx - 1.3, by + r * 1.75); ctx.moveTo(bx + r * 0.55, by + r * 0.8); ctx.lineTo(bx + 1.3, by + r * 1.75); ctx.stroke();
      ctx.fillStyle = b.c; ctx.beginPath(); ctx.moveTo(bx, by + r * 1.25); ctx.bezierCurveTo(bx - r * 1.5, by + r * 0.3, bx - r * 1.1, by - r, bx, by - r); ctx.bezierCurveTo(bx + r * 1.1, by - r, bx + r * 1.5, by + r * 0.3, bx, by + r * 1.25); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,.75)"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(bx, by - r); ctx.lineTo(bx, by + r * 1.2); ctx.stroke(); ctx.strokeStyle = "rgba(26,35,50,.55)"; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(bx, by + r * 1.25); ctx.bezierCurveTo(bx - r * 1.5, by + r * 0.3, bx - r * 1.1, by - r, bx, by - r); ctx.bezierCurveTo(bx + r * 1.1, by - r, bx + r * 1.5, by + r * 0.3, bx, by + r * 1.25); ctx.stroke();
      ctx.fillStyle = "#6b4a2b"; ctx.fillRect(bx - 1.7, by + r * 1.7, 3.4, 2.6); });
    // labels for the landmarks
    ctx.fillStyle = "rgba(63,99,144,.95)"; ctx.font = `italic ${small ? 8 : 9.5}px Inter, system-ui, sans-serif`; ctx.textAlign = "left"; ctx.textBaseline = "middle";
    { const a = lines.riverPts[10]; ctx.save(); ctx.translate(a[0] + 11, a[1] - 4); ctx.rotate(Math.PI / 2); ctx.textAlign = "center"; ctx.fillText("Rio Grande", 0, 0); ctx.restore(); }
    ctx.fillStyle = "rgba(100,107,117,.95)"; ctx.font = `${small ? 8 : 9.5}px Inter, system-ui, sans-serif`;
    { const m = peaks[3]; ctx.save(); ctx.translate(Math.min(W - 6, m.x + 14), m.y); ctx.rotate(Math.PI / 2); ctx.textAlign = "center"; ctx.fillText("Sandia Mountains", 0, 0); ctx.restore(); }
    if (!small) { ctx.textAlign = "left"; ctx.fillText("Balloon Fiesta Park", balloons[0].x + 42, balloons[0].y + 6); ctx.fillText("Volcanoes", volc[2][0] - 14, volc[2][1] + 13);
      const c = lines.centralPts[7]; ctx.fillStyle = "rgba(160,117,16,.95)"; ctx.fillText("Central Ave · Route 66", c[0] - 44, c[1] + 12); }
    shield(lines.i25Pts[2][0] + 1, lines.i25Pts[2][1], "25"); shield(lines.i25Pts[9][0], lines.i25Pts[9][1], "25"); shield(lines.i40Pts[1][0], lines.i40Pts[1][1], "40"); shield(lines.i40Pts[8][0], lines.i40Pts[8][1] + 1, "40");
  }

  // A stop: a tiny pint (UNM gets a ring in the accent colour)
  function drawStop(c) {
    if (c.a > 0) { ctx.strokeStyle = `rgba(233,185,73,${c.a})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(c.x, c.y, 6 + (1 - c.a) * 22, 0, 6.283); ctx.stroke(); }
    if (c.home) { ctx.fillStyle = ACC; ctx.beginPath(); ctx.arc(c.x, c.y, 4.6, 0, 6.283); ctx.fill(); ctx.strokeStyle = "rgba(250,248,244,.95)"; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.strokeStyle = ACC; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(c.x, c.y, 7.4, 0, 6.283); ctx.stroke(); return; }
    const s = c.minor ? 0.8 : 1, hot = c.a > 0.05;
    ctx.save(); ctx.translate(c.x, c.y); ctx.scale(s, s);
    ctx.fillStyle = "rgba(250,248,244,.95)"; ctx.beginPath(); ctx.arc(0, 0, 6.6, 0, 6.283); ctx.fill();
    ctx.strokeStyle = hot ? "#c7931a" : "rgba(100,107,117,.9)"; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = hot ? "#e9b949" : "rgba(128,135,147,.9)"; ctx.beginPath(); ctx.roundRect(-2.8, -1.6, 4.8, 5.4, [0, 0, 1.2, 1.2]); ctx.fill();               // glass
    ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(2.2, 1, 1.7, -1.3, 1.3); ctx.stroke();                                   // handle
    ctx.fillStyle = hot ? "#fff" : "rgba(250,248,244,1)"; ctx.strokeStyle = hot ? "#c7931a" : "rgba(100,107,117,.9)"; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.roundRect(-3.3, -3.6, 5.8, 2.3, 1.1); ctx.fill(); ctx.stroke();   // foam
    ctx.restore();
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; const t = now / 1000;
    // where is the runner heading? the cursor, or the next stop of its own crawl
    let tx, ty; const led = mouse && now - lastMove < 6000;
    if (led) { tx = mouse.x; ty = mouse.y; }
    else { const c = stops[target]; tx = c.x; ty = c.y;
      if (Math.hypot(tx - runner.x, ty - runner.y) < 5 && (wait += dt) > 2.2) {   // after a pause at the bar: on to one of the nearest stops not visited lately; every fifth stop, back to UNM for water
        const here = target, near = stops.map((s, i) => [Math.hypot(s.x - c.x, s.y - c.y), i]).filter(e => e[1] && e[1] !== here && !recent.includes(e[1])).sort((a, b) => a[0] - b[0]).slice(0, 3);
        recent.push(here); if (recent.length > 6) recent.shift(); step += 1; wait = 0;
        target = step % 5 === 0 && here ? 0 : near[Math.floor(Math.random() * near.length)][1]; } }
    const dx = tx - runner.x, dy = ty - runner.y, d = Math.hypot(dx, dy), max = Math.max(48, W * 0.14);
    const want = Math.min(max, d * 2.2), ax = d > 0.5 ? dx / d * want : 0, ay = d > 0.5 ? dy / d * want : 0;
    runner.vx += (ax - runner.vx) * Math.min(1, dt * 6); runner.vy += (ay - runner.vy) * Math.min(1, dt * 6);
    runner.x += runner.vx * dt; runner.y += runner.vy * dt;
    if (Math.abs(runner.vx) > 5) runner.dir = runner.vx > 0 ? 1 : -1;
    const speed = Math.hypot(runner.vx, runner.vy); runner.ph += dt * (6 + speed * 0.09);
    if (speed > 12 && (!trail.length || Math.hypot(trail[trail.length - 1].x - runner.x, trail[trail.length - 1].y - runner.y) > 6)) { const n = trail.length ? trail[trail.length - 1].n + 1 : 0, nx = -runner.vy / speed, ny = runner.vx / speed, o = n % 2 ? 1.7 : -1.7; trail.push({ x: runner.x + nx * o, y: runner.y + ny * o, a: 1, n }); }
    trail.forEach(p => p.a -= dt * 0.5); trail = trail.filter(p => p.a > 0);
    for (const c of stops) { c.a = Math.max(0, c.a - dt * 0.5); c.cool = Math.max(0, c.cool - dt); if (!c.cool && Math.hypot(c.x - runner.x, c.y - runner.y) < 13) arrive(c); }

    ctx.clearRect(0, 0, W, H);
    drawMap(t);
    for (const p of trail) { ctx.fillStyle = `rgba(15,122,128,${0.55 * p.a})`; ctx.beginPath(); ctx.arc(p.x, p.y, 1.4, 0, 6.283); ctx.fill(); }   // footprints
    ctx.textBaseline = "middle";
    for (const c of stops) {
      drawStop(c);
      if ((W >= 360 || c.home) && !c.minor) { ctx.font = `${c.home ? "600 " : ""}${W < 420 ? 8.5 : 10.5}px Inter, system-ui, sans-serif`; ctx.fillStyle = c.home ? ACC : "rgba(74,80,90,.98)"; ctx.textAlign = c.top ? "center" : c.left ? "right" : "left";
        const lx = c.x + (c.top ? 0 : c.left ? -10 : 10), ly = c.y + (c.top ? -14 : c.dy);
        ctx.strokeStyle = "rgba(250,248,244,.85)"; ctx.lineWidth = 2.6; ctx.lineJoin = "round"; ctx.strokeText(c.name, lx, ly); ctx.fillText(c.name, lx, ly); }
    }
    drawRunner(runner.x, runner.y + 5, runner.dir, speed);
    bubbles = bubbles.filter(b => b.t < b.life);
    for (const b of bubbles) {
      b.t += dt; if (b.t < 0) continue;
      b.vx *= 1 - dt * 1.4; b.vy = b.vy * (1 - dt * 1.4) - dt * 9; b.x += (b.vx + Math.sin(t * 2 + b.ph) * 6) * dt; b.y += b.vy * dt;
      const u = b.t / b.life, pop = Math.min(1, b.t / 0.22), r = b.r * (pop < 1 ? 0.3 + 0.7 * (1 - (1 - pop) ** 3) * 1.08 : 1), al = u > 0.72 ? Math.max(0, 1 - (u - 0.72) / 0.28) : 1;
      ctx.globalAlpha = al; ctx.drawImage(b.water ? water : beer, b.x - r, b.y - r, r * 2, r * 2);
      ctx.strokeStyle = b.water ? "rgba(111,143,176,.95)" : "rgba(233,185,73,.95)"; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(b.x, b.y, r + 1, 0, 6.283); ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,.55)"; ctx.beginPath(); ctx.ellipse(b.x - r * 0.5, b.y - r * 0.56, r * 0.2, r * 0.1, -0.7, 0, 6.283); ctx.fill();
      ctx.globalAlpha = 1;
    }
    { let best = null, bd = 26; for (const c of stops) if (c.minor || W < 360) { const dd = Math.hypot(c.x - runner.x, c.y - runner.y); if (dd < bd) { bd = dd; best = c; } }   // name tag for the nearest unlabelled stop
      if (best) { ctx.font = "600 10.5px Inter, system-ui, sans-serif"; const tw = ctx.measureText(best.name).width + 14, bx = Math.min(W - tw - 4, Math.max(4, best.x - tw / 2)), by = Math.max(4, best.y - 52);
        ctx.fillStyle = "rgba(26,35,50,.92)"; ctx.beginPath(); ctx.roundRect(bx, by, tw, 19, 9.5); ctx.fill(); ctx.strokeStyle = "rgba(26,35,50,.6)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(best.x, by + 19); ctx.lineTo(best.x, best.y - 28); ctx.stroke();
        ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(best.name, bx + tw / 2, by + 10); } }
    ctx.fillStyle = "rgba(100,107,117,.95)"; ctx.textAlign = "left"; ctx.textBaseline = "alphabetic"; ctx.font = `500 ${W < 420 ? 9.5 : 11}px 'JetBrains Mono', ui-monospace, monospace`;
    const z = n => String(n).padStart(3, "0"); ctx.fillText(`bars: ${z(nStops)} · beers: ${z(nBeers)} · waters: ${z(nWaters)}`, 10, H - 6);
    if (running) requestAnimationFrame(frame);
  }
  function start() { if (running) return; running = true; last = performance.now(); requestAnimationFrame(frame); }
  function stop() { running = false; }

  build();
  if (reduce) { [stops[0], stops[1], stops[6], stops[8]].forEach(arrive); bubbles.forEach(b => { b.t = 0.5; b.x += b.vx * 0.7; b.y += b.vy * 0.7; b.vx = b.vy = 0; }); nStops = nBeers = nWaters = 0; last = performance.now(); frame(last); }
  else if ("IntersectionObserver" in window) new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? start() : stop())).observe(canvas);
  else start();
  const pos = e => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  canvas.addEventListener("pointermove", e => { mouse = pos(e); lastMove = performance.now(); });
  canvas.addEventListener("pointerdown", e => { mouse = pos(e); lastMove = performance.now(); });
  canvas.addEventListener("pointerleave", () => { lastMove = performance.now() - 4500; });
  window.addEventListener("pageshow", () => { if (!reduce && !document.hidden) start(); });
  let rt; window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { build(); if (reduce) frame(performance.now()); }, 150); });
  document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); else if (!reduce) start(); });
})();
