// Glacier Mail Run — chase-view renderer: alpine noon, high contrast, big readable HUD.
import { RINGS, CARGO, RUNWAY, RING_RADIUS, valleyAt, weatherAt, ridge } from "./world.js";

const ORANGE = "#ff6a00", INK = "#0b2239", PAPER = "#ffffff";

function project(s, W, H, x, alt, z) {
  const dz = z - s.z;
  if (dz < 12) return null;
  const focal = H * 1.15;
  return {
    x: W / 2 + ((x - s.x) / dz) * focal,
    y: H * 0.46 - ((alt - s.alt) / dz) * focal,
    scale: focal / dz, dz,
  };
}
function poly(ctx, pts, fill) {
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}
function roundRect(ctx, x, y, w, h, r, fill) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fillStyle = fill; ctx.fill();
}
function label(ctx, text, x, y, size, color, align = "left", weight = 800) {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = "middle";
  ctx.fillStyle = color; ctx.fillText(text, x, y);
}

export function drawSky(ctx, W, H, s) {
  const g = ctx.createLinearGradient(0, 0, 0, H * 0.62);
  g.addColorStop(0, "#2f9be8"); g.addColorStop(0.55, "#8fd4ff"); g.addColorStop(1, "#eaf9ff");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // Sun with halo, upper right.
  const sun = ctx.createRadialGradient(W * 0.84, H * 0.13, 8, W * 0.84, H * 0.13, 150);
  sun.addColorStop(0, "rgba(255,244,180,0.95)"); sun.addColorStop(1, "rgba(255,244,180,0)");
  ctx.fillStyle = sun; ctx.fillRect(W * 0.6, 0, W * 0.4, H * 0.42);
  ctx.beginPath(); ctx.arc(W * 0.84, H * 0.13, 34, 0, 7); ctx.fillStyle = "#fff3b0"; ctx.fill();
  // Clouds drift with course distance (parallax).
  ctx.fillStyle = "rgba(255,255,255,0.92)";
  for (let i = 0; i < 9; i++) {
    const cx = ((i * 317 - s.z * (0.012 + i * 0.002)) % (W + 320) + W + 320) % (W + 320) - 160;
    const cy = 46 + (i % 4) * 44, r = 26 + (i % 3) * 13;
    for (const [dx, dy, rr] of [[0, 0, r], [r, 6, r * 0.75], [-r, 8, r * 0.7], [r * 0.4, -r * 0.45, r * 0.65]]) {
      ctx.beginPath(); ctx.arc(cx + dx, cy + dy, rr, 0, 7); ctx.fill();
    }
  }
}

export function drawMountains(ctx, W, H, s) {
  const layers = [
    { base: H * 0.5, amp: H * 0.3, seed: 3, fill: "#7fb6d9", snow: "#ffffff", par: 0.004 },
    { base: H * 0.56, amp: H * 0.34, seed: 7, fill: "#3d7ca8", snow: "#f4fbff", par: 0.009 },
    { base: H * 0.64, amp: H * 0.3, seed: 11, fill: "#1d5c7a", snow: "#eaf7ff", par: 0.016 },
  ];
  for (const L of layers) {
    const pts = [[-40, H]];
    for (let x = -40; x <= W + 40; x += 46) {
      const t = x / W * 3 + s.z * L.par + s.x * 0.0006;
      pts.push([x, L.base - Math.abs(ridge(L.seed, t)) * L.amp - L.amp * 0.25]);
    }
    pts.push([W + 40, H]);
    poly(ctx, pts, L.fill);
    // Snow caps on the sharpest peaks of this layer.
    ctx.fillStyle = L.snow;
    for (let i = 1; i < pts.length - 1; i++) {
      const [x, y] = pts[i];
      if (y < pts[i - 1][1] - 18 && y < pts[i + 1][1] - 18) {
        poly(ctx, [[x - 30, y + 42], [x, y], [x + 30, y + 42], [x + 10, y + 30], [x, y + 44], [x - 12, y + 30]], L.snow);
      }
    }
  }
}

export function drawValleyFloor(ctx, W, H, s) {
  const v = valleyAt(s.z);
  const g = ctx.createLinearGradient(0, H * 0.46, 0, H);
  g.addColorStop(0, v.tint); g.addColorStop(0.5, "#bfe8d8"); g.addColorStop(1, "#57b06e");
  ctx.fillStyle = g; ctx.fillRect(0, H * 0.46, W, H * 0.54);
  // Winding glacier river down the middle, narrowing to the horizon.
  ctx.beginPath();
  for (let i = 0; i <= 24; i++) {
    const dz = 60 + i * 190, z = s.z + dz;
    const rx = Math.sin(z * 0.0009) * 190;
    const p = project(s, W, H, rx, 185, z);
    if (!p) continue;
    const wdt = Math.max(2, 120 * p.scale);
    if (i === 0) ctx.moveTo(p.x - wdt, H + 10); else ctx.lineTo(p.x - wdt, p.y);
  }
  for (let i = 24; i >= 0; i--) {
    const dz = 60 + i * 190, z = s.z + dz;
    const rx = Math.sin(z * 0.0009) * 190;
    const p = project(s, W, H, rx, 185, z);
    if (!p) continue;
    ctx.lineTo(p.x + Math.max(2, 120 * p.scale), p.y);
  }
  ctx.closePath(); ctx.fillStyle = "#37b6e8"; ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.75)"; ctx.lineWidth = 3; ctx.stroke();
  drawGroundDetails(ctx, W, H, s);
}

function drawGroundDetails(ctx, W, H, s) {
  // Pine trees and red-roof cabins at deterministic spots either side of the river.
  const first = Math.floor(s.z / 260);
  for (let i = first; i < first + 26; i++) {
    const z = i * 260 + ((i * 137) % 170);
    for (const side of [-1, 1]) {
      const x = side * (330 + ((i * 89 + (side > 0 ? 140 : 0)) % 520));
      const p = project(s, W, H, x, 195, z);
      if (!p || p.x < -80 || p.x > W + 80) continue;
      const h = Math.min(120, 46 * p.scale);
      if (h < 5) continue;
      if ((i + (side > 0 ? 1 : 0)) % 6 === 0) {
        ctx.fillStyle = "#fff7e8"; ctx.fillRect(p.x - h * 0.42, p.y - h * 0.5, h * 0.84, h * 0.5);
        poly(ctx, [[p.x - h * 0.55, p.y - h * 0.5], [p.x, p.y - h * 0.92], [p.x + h * 0.55, p.y - h * 0.5]], "#c0392b");
        ctx.fillStyle = "#ffd166"; ctx.fillRect(p.x - h * 0.1, p.y - h * 0.34, h * 0.2, h * 0.2);
      } else {
        poly(ctx, [[p.x - h * 0.3, p.y], [p.x, p.y - h], [p.x + h * 0.3, p.y]], "#14663f");
        poly(ctx, [[p.x - h * 0.22, p.y - h * 0.4], [p.x, p.y - h * 1.18], [p.x + h * 0.22, p.y - h * 0.4]], "#1b7f4d");
        ctx.fillStyle = "#ffffff";
        poly(ctx, [[p.x - h * 0.1, p.y - h * 0.98], [p.x, p.y - h * 1.18], [p.x + h * 0.1, p.y - h * 0.98]], "#ffffff");
      }
    }
  }
}

export function drawRunway(ctx, W, H, s, x, z0, z1, labelText) {
  const a = project(s, W, H, x - RUNWAY.width / 2, 190, z0);
  const b = project(s, W, H, x + RUNWAY.width / 2, 190, z0);
  const c = project(s, W, H, x + RUNWAY.width / 2, 190, z1);
  const d = project(s, W, H, x - RUNWAY.width / 2, 190, z1);
  if (!a || !b || !c || !d) return;
  poly(ctx, [[a.x, a.y], [b.x, b.y], [c.x, c.y], [d.x, d.y]], "#2e4a63");
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = Math.max(2, 5 * a.scale); ctx.stroke();
  ctx.strokeStyle = ORANGE; ctx.lineWidth = Math.max(2, 7 * a.scale);
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(d.x, d.y);
  ctx.moveTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.stroke();
  // Centreline dashes + threshold bars.
  ctx.strokeStyle = "#ffffff";
  for (let i = 0; i < 9; i++) {
    const za = z0 + (z1 - z0) * (i / 9), zb = za + (z1 - z0) / 18;
    const p1 = project(s, W, H, x, 190, za), p2 = project(s, W, H, x, 190, zb);
    if (p1 && p2) { ctx.lineWidth = Math.max(1.5, 9 * p1.scale); ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke(); }
  }
  for (let i = -2; i <= 2; i++) {
    const p1 = project(s, W, H, x + i * 16, 190, z0 + 26);
    const p2 = project(s, W, H, x + i * 16, 190, z0 + 130);
    if (p1 && p2) { ctx.lineWidth = Math.max(1.5, 8 * p1.scale); ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke(); }
  }
  const lp = project(s, W, H, x, 210, z0 + 240);
  if (lp && lp.dz < 4200) label(ctx, labelText, lp.x, lp.y, Math.max(13, Math.min(30, 34 * lp.scale)), "#ffffff", "center");
}

export function drawRings(ctx, W, H, s) {
  for (let i = RINGS.length - 1; i >= 0; i--) {
    const r = RINGS[i];
    if (r.z < s.z - 40 || r.z > s.z + 2800) continue;
    const p = project(s, W, H, r.x, r.alt, r.z);
    if (!p) continue;
    const rad = Math.max(7, RING_RADIUS * p.scale);
    const next = i === s.ringIndex;
    const done = s.ringsHit[i];
    ctx.save();
    ctx.shadowColor = next ? ORANGE : "rgba(255,140,0,0.5)";
    ctx.shadowBlur = next ? 34 : 12;
    ctx.beginPath(); ctx.arc(p.x, p.y, rad, 0, 7);
    ctx.strokeStyle = done ? "#22c55e" : next ? ORANGE : "rgba(255,122,0,0.55)";
    ctx.lineWidth = Math.max(3, rad * 0.13); ctx.stroke();
    ctx.beginPath(); ctx.arc(p.x, p.y, rad * 0.82, 0, 7);
    ctx.strokeStyle = "rgba(255,255,255,0.9)"; ctx.lineWidth = Math.max(1.5, rad * 0.035); ctx.stroke();
    ctx.restore();
    if (next) {
      label(ctx, `RING ${i + 1}`, p.x, p.y - rad - 20, 24, ORANGE, "center");
      // Guide chevrons pointing into the ring.
      ctx.fillStyle = ORANGE;
      const bob = Math.sin(s.time * 5) * 6;
      poly(ctx, [[p.x - 16, p.y - rad - 52 + bob], [p.x + 16, p.y - rad - 52 + bob], [p.x, p.y - rad - 34 + bob]], ORANGE);
    }
  }
}

export function drawCargoTargets(ctx, W, H, s) {
  CARGO.forEach((c, i) => {
    if (c.z < s.z - 60 || c.z > s.z + 4600) return;
    const p = project(s, W, H, c.x, 192, c.z);
    if (!p) return;
    const r = Math.max(6, 130 * p.scale);
    for (const [rr, col] of [[1, "#e11d48"], [0.66, "#ffffff"], [0.34, "#e11d48"]]) {
      ctx.beginPath(); ctx.ellipse(p.x, p.y, r * rr, r * rr * 0.34, 0, 0, 7);
      ctx.fillStyle = s.cargoDone[i] ? "#22c55e" : col; ctx.fill();
    }
    if (p.dz < 3600) label(ctx, `DROP: ${c.name}`, p.x, p.y - r * 0.5 - 14, 17, "#9f1239", "center");
  });
  for (const crate of s.crates) {
    const p = project(s, W, H, crate.x, crate.alt, crate.z);
    if (!p) continue;
    const k = Math.max(6, 26 * p.scale);
    poly(ctx, [[p.x - k, p.y - k], [p.x + k, p.y - k], [p.x, p.y - k * 1.7]], "#f59e0b");
    ctx.fillStyle = "#92400e"; ctx.fillRect(p.x - k * 0.42, p.y - k * 0.4, k * 0.84, k * 0.8);
    ctx.strokeStyle = "#78350f"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(p.x - k, p.y - k); ctx.lineTo(p.x, p.y - k * 0.4);
    ctx.moveTo(p.x + k, p.y - k); ctx.lineTo(p.x, p.y - k * 0.4); ctx.stroke();
  }
}

export function drawPlane(ctx, W, H, s) {
  const cx = W / 2 + s.bank * W * 0.045;
  const cy = H * 0.63 + Math.sin(s.time * 2.2) * 4 - s.pitch * H * 0.03;
  const span = W * 0.46, body = span * 0.52;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(s.bank * 0.42);
  // Shadow blob on the snow far below.
  ctx.restore();
  ctx.beginPath(); ctx.ellipse(cx + 26, H * 0.9, span * 0.3, 17, 0, 0, 7);
  ctx.fillStyle = "rgba(11,34,57,0.2)"; ctx.fill();
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(s.bank * 0.42);
  // Main wing (high-wing mailplane), orange tips.
  poly(ctx, [[-span / 2, -body * 0.16], [-span * 0.1, -body * 0.3], [span * 0.1, -body * 0.3], [span / 2, -body * 0.16],
    [span / 2, body * 0.02], [span * 0.1, -body * 0.08], [-span * 0.1, -body * 0.08], [-span / 2, body * 0.02]], "#f8fafc");
  poly(ctx, [[-span / 2, -body * 0.16], [-span * 0.4, -body * 0.2], [-span * 0.4, -body * 0.02], [-span / 2, body * 0.02]], ORANGE);
  poly(ctx, [[span / 2, -body * 0.16], [span * 0.4, -body * 0.2], [span * 0.4, -body * 0.02], [span / 2, body * 0.02]], ORANGE);
  ctx.strokeStyle = INK; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-span / 2, -body * 0.16); ctx.lineTo(span / 2, -body * 0.16); ctx.stroke();
  // Tailplane + fin with mail stripe.
  poly(ctx, [[-span * 0.19, body * 0.42], [span * 0.19, body * 0.42], [span * 0.15, body * 0.56], [-span * 0.15, body * 0.56]], "#e2e8f0");
  poly(ctx, [[-body * 0.05, body * 0.3], [0, -body * 0.08], [body * 0.09, body * 0.3], [body * 0.09, body * 0.52], [-body * 0.05, body * 0.52]], ORANGE);
  label(ctx, "MAIL", 0, body * 0.34, body * 0.11, PAPER, "center");
  // Fuselage seen from behind-above: tapered body, glass canopy, stripe.
  const fg = ctx.createLinearGradient(0, -body * 0.34, 0, body * 0.58);
  fg.addColorStop(0, "#ffffff"); fg.addColorStop(1, "#cbd5e1");
  ctx.beginPath(); ctx.ellipse(0, body * 0.1, body * 0.17, body * 0.48, 0, 0, 7);
  ctx.fillStyle = fg; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3.5; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(0, -body * 0.16, body * 0.115, body * 0.17, 0, 0, 7);
  ctx.fillStyle = "#38bdf8"; ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(-body * 0.04, -body * 0.22, body * 0.045, body * 0.08, -0.4, 0, 7);
  ctx.fillStyle = "rgba(255,255,255,0.85)"; ctx.fill();
  ctx.fillStyle = ORANGE; ctx.fillRect(-body * 0.17, body * 0.14, body * 0.34, body * 0.07);
  // Propeller blur disc at the nose (top of frame side) + spinner.
  ctx.beginPath(); ctx.ellipse(0, -body * 0.42, body * 0.4, body * 0.11, 0, 0, 7);
  ctx.fillStyle = "rgba(11,34,57,0.28)"; ctx.fill();
  ctx.beginPath(); ctx.arc(0, -body * 0.42, body * 0.055, 0, 7); ctx.fillStyle = ORANGE; ctx.fill();
  // Ski landing gear + mail sacks under the belly.
  ctx.strokeStyle = INK; ctx.lineWidth = 5;
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(side * body * 0.1, body * 0.3); ctx.lineTo(side * body * 0.2, body * 0.52); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(side * body * 0.2 - body * 0.16, body * 0.55); ctx.lineTo(side * body * 0.2 + body * 0.2, body * 0.55); ctx.stroke();
  }
  ctx.fillStyle = "#b45309";
  ctx.beginPath(); ctx.ellipse(-body * 0.07, body * 0.36, body * 0.075, body * 0.1, 0.3, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(body * 0.08, body * 0.38, body * 0.07, body * 0.095, -0.3, 0, 7); ctx.fill();
  ctx.restore();
}

export function drawSnow(ctx, W, H, s) {
  const w = weatherAt(s.z);
  if (!w.snow) return;
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  const n = Math.floor(90 * w.snow);
  for (let i = 0; i < n; i++) {
    const x = ((i * 173 + s.time * (60 + (i % 5) * 22)) % W + W) % W;
    const y = ((i * 271 + s.time * (130 + (i % 7) * 26)) % H + H) % H;
    ctx.beginPath(); ctx.arc(x, y, 1.6 + (i % 3), 0, 7); ctx.fill();
  }
}

function hudBox(ctx, x, y, w, h, title, value, unit) {
  roundRect(ctx, x, y, w, h, 14, "rgba(8,32,54,0.82)");
  ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.stroke();
  label(ctx, title, x + 16, y + 22, 17, "#7dd3fc");
  label(ctx, value, x + 16, y + h - 30, 42, PAPER);
  label(ctx, unit, x + w - 14, y + h - 24, 17, "#bae6fd", "right");
}
function bar(ctx, x, y, w, frac, color, text) {
  roundRect(ctx, x, y, w, 22, 11, "rgba(8,32,54,0.82)");
  roundRect(ctx, x + 3, y + 3, Math.max(0, (w - 6) * Math.min(1, Math.max(0, frac))), 16, 8, color);
  label(ctx, text, x + w / 2, y + 11, 15, PAPER, "center");
}

export function drawRadar(ctx, W, H, s) {
  const cx = W - 128, cy = 196, r = 96;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fillStyle = "rgba(6,40,34,0.85)"; ctx.fill();
  ctx.strokeStyle = "#34d399"; ctx.lineWidth = 3; ctx.stroke();
  for (const rr of [0.66, 0.33]) {
    ctx.beginPath(); ctx.arc(cx, cy, r * rr, 0, 7);
    ctx.strokeStyle = "rgba(52,211,153,0.45)"; ctx.lineWidth = 1.5; ctx.stroke();
  }
  const sweep = (s.time * 1.4) % (Math.PI * 2);
  ctx.beginPath(); ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(sweep) * r, cy + Math.sin(sweep) * r);
  ctx.strokeStyle = "rgba(110,231,183,0.9)"; ctx.lineWidth = 3; ctx.stroke();
  const plot = (x, z, color, rad) => {
    const dx = (x - s.x) / 2600, dz = (z - s.z) / 2600;
    if (Math.hypot(dx, dz) > 0.96) return;
    ctx.beginPath(); ctx.arc(cx + dx * r, cy - dz * r, rad, 0, 7);
    ctx.fillStyle = color; ctx.fill();
  };
  RINGS.forEach((ring, i) => { if (!s.ringsHit[i]) plot(ring.x, ring.z, i === s.ringIndex ? ORANGE : "#fbbf24", i === s.ringIndex ? 7 : 4); });
  CARGO.forEach((c, i) => { if (!s.cargoDone[i]) plot(c.x, c.z, "#fb7185", 5); });
  plot(RUNWAY.x, RUNWAY.z + 700, "#ffffff", 6);
  ctx.beginPath(); ctx.arc(cx, cy, 6, 0, 7); ctx.fillStyle = "#ffffff"; ctx.fill();
  label(ctx, "RADAR", cx, cy - r + 20, 16, "#6ee7b7", "center");
}

export function drawHud(ctx, W, H, s) {
  // Top strip: title, score, progress.
  roundRect(ctx, 0, 0, W, 64, 0, "rgba(8,32,54,0.88)");
  label(ctx, "GLACIER MAIL RUN", 22, 32, 30, PAPER);
  label(ctx, "16 rings · 4 valleys · 3 cargo drops · ice landing", 330, 33, 19, "#bae6fd");
  label(ctx, `SCORE ${s.score}`, W - 22, 32, 28, "#ffd166", "right");
  hudBox(ctx, 20, 84, 196, 96, "ALTITUDE", String(Math.round(s.alt)), "m");
  hudBox(ctx, 20, 192, 196, 96, "AIRSPEED", String(Math.round(s.speed * 3.6)), "km/h");
  hudBox(ctx, 20, 300, 196, 96, "HEADING", String(Math.round(((s.heading % 360) + 360) % 360)).padStart(3, "0") + "°", "HDG");
  // Compass tape under the top strip, centre.
  roundRect(ctx, W / 2 - 210, 76, 420, 40, 12, "rgba(8,32,54,0.75)");
  for (let d = -60; d <= 60; d += 15) {
    const hdg = Math.round((((s.heading + d) % 360) + 360) % 360);
    const x = W / 2 + d * 3.4;
    label(ctx, hdg === 0 ? "N" : hdg === 90 ? "E" : hdg === 180 ? "S" : hdg === 270 ? "W" : String(Math.round(hdg / 10)), x, 96, 17, d === 0 ? "#ffd166" : "#e0f2fe", "center");
  }
  poly(ctx, [[W / 2 - 9, 122], [W / 2 + 9, 122], [W / 2, 136]], "#ffd166");
  drawRadar(ctx, W, H, s);
  // Right column: ring progress pips.
  label(ctx, `RINGS ${s.ringsHit.filter(Boolean).length}/16`, W - 128, 322, 21, PAPER, "center");
  for (let i = 0; i < 16; i++) {
    const x = W - 212 + (i % 8) * 24, y = 348 + Math.floor(i / 8) * 24;
    ctx.beginPath(); ctx.arc(x, y, 8, 0, 7);
    ctx.fillStyle = s.ringsHit[i] ? "#22c55e" : i === s.ringIndex ? ORANGE : "rgba(255,255,255,0.55)";
    ctx.fill();
  }
  // Bottom-left systems bars.
  bar(ctx, 20, H - 112, 250, s.throttle, "#38bdf8", `THROTTLE ${Math.round(s.throttle * 100)}%`);
  bar(ctx, 20, H - 82, 250, s.fuel / 100, s.fuel < 25 ? "#ef4444" : "#f59e0b", `FUEL ${Math.round(s.fuel)}%`);
  bar(ctx, 20, H - 52, 250, s.hull / 100, s.hull < 35 ? "#ef4444" : "#22c55e", `HULL ${Math.round(s.hull)}%`);
  // Bottom-right: where you are + weather + cargo.
  const v = valleyAt(s.z), w = weatherAt(s.z);
  roundRect(ctx, W - 430, H - 112, 410, 92, 14, "rgba(8,32,54,0.82)");
  label(ctx, v.name, W - 410, H - 88, 23, PAPER);
  label(ctx, `${w.name} · wind ${w.wind > 0 ? "→" : "←"} ${Math.abs(w.wind).toFixed(1)} m/s`, W - 410, H - 58, 19, "#bae6fd");
  label(ctx, `Cargo delivered ${s.cargoDone.filter(Boolean).length}/3 · crates aboard ${s.cratesAboard}`, W - 410, H - 32, 19, "#ffd166");
  if (s.message && s.time < s.messageUntil) {
    roundRect(ctx, W / 2 - 330, 128, 660, 52, 16, "rgba(255,106,0,0.94)");
    label(ctx, s.message, W / 2, 154, 25, PAPER, "center");
  }
  label(ctx, "←→ bank · ↑↓ pitch · Space cargo · P pause",
    W / 2, H - 16, 17, "rgba(255,255,255,0.95)", "center");
}

export function drawPanel(ctx, W, H, title, lines, foot) {
  roundRect(ctx, W / 2 - 380, H * 0.24, 760, 92 + lines.length * 38, 22, "rgba(8,32,54,0.92)");
  ctx.strokeStyle = ORANGE; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.roundRect(W / 2 - 380, H * 0.24, 760, 92 + lines.length * 38, 22); ctx.stroke();
  label(ctx, title, W / 2, H * 0.24 + 46, 40, "#ffd166", "center");
  lines.forEach((ln, i) => label(ctx, ln, W / 2, H * 0.24 + 98 + i * 38, 23, PAPER, "center", 600));
  if (foot) label(ctx, foot, W / 2, H * 0.24 + 98 + lines.length * 38, 21, "#7dd3fc", "center");
}

export function drawScene(ctx, W, H, s) {
  drawSky(ctx, W, H, s);
  drawMountains(ctx, W, H, s);
  drawValleyFloor(ctx, W, H, s);
  drawRunway(ctx, W, H, s, -300, 320, 1900, "PINEGLASS STRIP");
  drawRunway(ctx, W, H, s, RUNWAY.x, RUNWAY.z, RUNWAY.z + RUNWAY.length, "ICE RUNWAY 36");
  drawCargoTargets(ctx, W, H, s);
  drawRings(ctx, W, H, s);
  drawPlane(ctx, W, H, s);
  drawSnow(ctx, W, H, s);
  drawHud(ctx, W, H, s);
  if (s.mode === "menu") {
    drawPanel(ctx, W, H, "GLACIER MAIL RUN", [
      "Fly the mail through 16 glowing rings across 4 alpine valleys.",
      "Drop 3 cargo crates on the red targets (Space), mind 3 weather bands,",
      "then land on the ice runway: gentle sink, centred, slow = big bonus.",
    ], "Press Enter or click to take off");
  } else if (s.mode === "paused") {
    drawPanel(ctx, W, H, "PAUSED", ["The mail can wait a moment."], "Press P to keep flying");
  } else if (s.mode === "done") {
    drawPanel(ctx, W, H, s.won ? "MAIL DELIVERED!" : "RUN OVER", s.summary, "Press Enter to fly again");
  }
}
