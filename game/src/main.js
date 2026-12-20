// Glacier Mail Run — flight model, scoring, cargo physics, weather, ice-runway landing.
import { RINGS, CARGO, RUNWAY, COURSE_END, RING_RADIUS, weatherAt, valleyAt, terrainHeight } from "./world.js";
import { drawScene } from "./render.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const statusEl = document.getElementById("status");
const params = new URLSearchParams(location.search);
const keys = new Set();
let audio = null, muted = false;

export function freshState() {
  return {
    mode: "menu", time: 0, x: 0, alt: 620, z: 120, speed: 52, heading: 0,
    bank: 0, pitch: 0, throttle: 0.62, fuel: 100, hull: 100, score: 0,
    ringIndex: 0, ringsHit: RINGS.map(() => false),
    cargoDone: CARGO.map(() => false), cratesAboard: 3, crates: [],
    message: "", messageUntil: 0, won: false, summary: [], landed: false,
    lastValley: valleyAt(120).name, lastWeather: weatherAt(120).name, shake: 0,
  };
}
let s = freshState();

function say(text, seconds = 2.6) {
  s.message = text; s.messageUntil = s.time + seconds;
  statusEl.textContent = text;
}
function beep(freq, dur = 0.16, type = "sine", gain = 0.06) {
  if (muted) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const osc = audio.createOscillator(), g = audio.createGain();
    osc.type = type; osc.frequency.value = freq;
    g.gain.setValueAtTime(gain, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + dur);
    osc.connect(g).connect(audio.destination);
    osc.start(); osc.stop(audio.currentTime + dur);
  } catch { /* sound is optional */ }
}
function chime(notes) { notes.forEach((n, i) => setTimeout(() => beep(n, 0.22), i * 110)); }

export function startRun() {
  s = freshState(); s.mode = "playing";
  say("Take off! Ring 1 ahead — fly through the orange ring", 3.4);
  chime([523, 659, 784]);
}
function finish(won, headline) {
  s.mode = "done"; s.won = won;
  const rings = s.ringsHit.filter(Boolean).length;
  const cargo = s.cargoDone.filter(Boolean).length;
  s.summary = [
    headline,
    `Rings ${rings}/16 · Cargo ${cargo}/3 · Fuel ${Math.round(s.fuel)}% · Hull ${Math.round(s.hull)}%`,
    `Final score ${s.score}`,
  ];
  statusEl.textContent = s.summary.join(". ");
  chime(won ? [659, 784, 1046, 1318] : [392, 330, 262]);
}

function dropCargo() {
  if (s.mode !== "playing" || s.cratesAboard <= 0) return;
  s.cratesAboard--;
  s.crates.push({ x: s.x, alt: s.alt - 8, z: s.z, vz: s.speed, vy: 0 });
  say(`Cargo away! ${s.cratesAboard} crate(s) left aboard`);
  beep(330, 0.2, "triangle");
}

function checkRings(prevZ) {
  const ring = RINGS[s.ringIndex];
  if (!ring || prevZ >= ring.z || s.z < ring.z) return;
  const dx = s.x - ring.x, dy = s.alt - ring.alt;
  const dist = Math.hypot(dx, dy);
  if (dist <= RING_RADIUS) {
    s.ringsHit[s.ringIndex] = true;
    const centreBonus = Math.round(400 * (1 - dist / RING_RADIUS));
    s.score += 600 + centreBonus;
    say(dist < 30 ? `Dead centre! Ring ${s.ringIndex + 1} +${600 + centreBonus}` : `Ring ${s.ringIndex + 1} clear +${600 + centreBonus}`);
    chime([880, 1174]);
  } else {
    s.hull = Math.max(0, s.hull - 6);
    say(`Missed ring ${s.ringIndex + 1} — ${Math.round(dist)} m off line`);
    beep(196, 0.3, "sawtooth", 0.04);
  }
  s.ringIndex++;
  if (s.ringIndex === RINGS.length) say("All rings done — line up on ICE RUNWAY 36 and land gently!", 4);
}

function updateCrates(dt) {
  for (const crate of s.crates) {
    crate.vy = Math.min(26, crate.vy + 22 * dt);
    crate.alt -= crate.vy * dt;
    crate.z += crate.vz * dt;
    crate.vz = Math.max(6, crate.vz - 30 * dt);
    crate.x += weatherAt(crate.z).wind * dt * 1.6;
    if (crate.alt <= 196 && !crate.landed) {
      crate.landed = true; crate.alt = 196;
      let best = -1, bestDist = 1e9;
      CARGO.forEach((c, i) => {
        const d = Math.hypot(crate.x - c.x, crate.z - c.z);
        if (d < bestDist) { bestDist = d; best = i; }
      });
      if (best >= 0 && bestDist <= 150 && !s.cargoDone[best]) {
        s.cargoDone[best] = true;
        const pts = 900 + Math.round(600 * (1 - bestDist / 150));
        s.score += pts;
        say(`Cargo delivered to ${CARGO[best].name} +${pts}`);
        chime([784, 988, 1174]);
      } else {
        say(`Cargo down ${Math.round(bestDist)} m from the nearest target`);
        beep(247, 0.25, "triangle");
      }
    }
  }
  s.crates = s.crates.filter((c) => !c.landed || s.z - c.z < 500);
}

function checkLanding() {
  const onStrip = s.z >= RUNWAY.z && s.z <= RUNWAY.z + RUNWAY.length;
  if (!onStrip || s.alt > 214) return false;
  const sink = -s.pitch * s.speed; // positive = descending fast
  const centre = Math.abs(s.x - RUNWAY.x);
  const slow = Math.max(0, 46 - s.speed);
  let grade, pts;
  if (centre < 22 && sink < 9 && s.speed < 46) { grade = "Butter-smooth touchdown on the ice!"; pts = 2600; }
  else if (centre < 45 && sink < 15) { grade = "Firm but safe ice landing."; pts = 1700; }
  else if (centre < RUNWAY.width / 2) { grade = "Bumpy arrival — the skis held."; pts = 900; }
  else { grade = "Off the strip into deep snow."; pts = 250; s.hull = Math.max(0, s.hull - 30); }
  pts += Math.round(slow * 12) + Math.round(s.fuel * 4) + Math.round(s.hull * 3);
  s.score += pts; s.landed = true;
  finish(true, `${grade} Landing bonus +${pts}`);
  return true;
}

export function step(dt) {
  s.time += dt;
  if (s.mode !== "playing") return;
  const w = weatherAt(s.z);
  const left = keys.has("ArrowLeft") || keys.has("KeyA");
  const right = keys.has("ArrowRight") || keys.has("KeyD");
  const up = keys.has("ArrowUp") || keys.has("KeyW");
  const down = keys.has("ArrowDown") || keys.has("KeyS");
  if (keys.has("ShiftLeft") || keys.has("ShiftRight")) s.throttle = Math.min(1, s.throttle + dt * 0.5);
  if (keys.has("ControlLeft") || keys.has("ControlRight")) s.throttle = Math.max(0.12, s.throttle - dt * 0.5);
  const bankTarget = (right ? 1 : 0) - (left ? 1 : 0) + mouseSteer.x;
  const pitchTarget = (up ? 0.55 : 0) - (down ? 0.55 : 0) + mouseSteer.y;
  s.bank += (Math.max(-1, Math.min(1, bankTarget)) - s.bank) * Math.min(1, dt * 3.2);
  s.pitch += (Math.max(-0.8, Math.min(0.8, pitchTarget)) - s.pitch) * Math.min(1, dt * 2.6);
  const gust = Math.sin(s.time * 2.7 + s.z * 0.01) * w.gust;
  s.heading += s.bank * dt * 26;
  s.speed += ((26 + s.throttle * 58) - s.speed) * dt * 0.55 - s.pitch * dt * 13;
  s.speed = Math.max(24, Math.min(96, s.speed));
  const prevZ = s.z;
  s.z += Math.cos(s.heading * Math.PI / 180) * s.speed * dt;
  s.x += (Math.sin(s.heading * Math.PI / 180) * s.speed + w.wind + gust * 2.2) * dt;
  s.alt += s.pitch * s.speed * dt * 0.85;
  s.alt = Math.min(1450, s.alt);
  s.fuel = Math.max(0, s.fuel - dt * (0.55 + s.throttle * 0.85));
  if (s.fuel <= 0) { s.throttle = 0.12; if (s.alt <= 230) return finish(false, "Out of fuel — glided into the snow."); }
  const ground = terrainHeight(s.x, s.z);
  if (s.alt < ground + 26 && !checkLanding()) {
    s.hull = Math.max(0, s.hull - dt * 55); s.shake = 1;
    s.alt = ground + 26;
    if (s.hull <= 0) return finish(false, "The mailplane bellied into the mountainside.");
    say("Terrain! Climb!", 1.2);
  }
  checkLanding();
  if (s.mode !== "playing") return;
  checkRings(prevZ);
  updateCrates(dt);
  const valley = valleyAt(s.z).name;
  if (valley !== s.lastValley) { s.lastValley = valley; say(`Entering ${valley}`); }
  if (w.name !== s.lastWeather) { s.lastWeather = w.name; say(`Weather: ${w.name} — watch the wind`, 3); }
  if (s.z > COURSE_END) finish(s.ringIndex >= RINGS.length, "You overflew the icefield without landing.");
  s.score += Math.round(dt * 6);
}

const mouseSteer = { x: 0, y: 0 };
canvas.addEventListener("pointermove", (e) => {
  mouseSteer.x = (e.clientX / innerWidth - 0.5) * 1.1;
  mouseSteer.y = (0.5 - e.clientY / innerHeight) * 0.8;
});
canvas.addEventListener("pointerdown", () => { if (s.mode !== "playing") startRun(); });
addEventListener("keydown", (e) => {
  if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"].includes(e.code)) e.preventDefault();
  keys.add(e.code);
  if (e.code === "Enter" && s.mode !== "playing") startRun();
  if (e.code === "Space" && !e.repeat) dropCargo();
  if (e.code === "KeyP" && s.mode === "playing") s.mode = "paused";
  else if (e.code === "KeyP" && s.mode === "paused") s.mode = "playing";
  if (e.code === "KeyM") { muted = !muted; say(muted ? "Sound off" : "Sound on", 1.2); }
});
addEventListener("keyup", (e) => keys.delete(e.code));

// Deterministic screenshot poses: real game state, frozen at photogenic moments.
function poseShot(name) {
  s = freshState(); s.mode = "playing"; s.time = 12.4;
  if (name === "cover") {
    Object.assign(s, { x: -18, alt: 626, z: 60, speed: 58, heading: 4, bank: 0.16, score: 0 });
    say("Ring 1 ahead — fly through the orange ring", 99);
  } else if (name === "valley") {
    Object.assign(s, { x: 60, alt: 905, z: 8760, speed: 66, heading: 358, bank: -0.34, score: 8420, fuel: 71 });
    s.ringIndex = 8; s.ringsHit = RINGS.map((_, i) => i < 8);
    s.cargoDone = [true, false, false]; s.cratesAboard = 2;
    say("Sunspill Glacier — crosswind shelf, ring 9 ahead", 99);
  } else if (name === "cargo") {
    Object.assign(s, { x: 180, alt: 600, z: 8100, speed: 54, heading: 2, bank: 0.22, score: 12340, fuel: 58 });
    s.ringIndex = 8; s.ringsHit = RINGS.map((_, i) => i < 8);
    s.cargoDone = [true, false, false]; s.cratesAboard = 1;
    s.crates = [{ x: 282, alt: 460, z: 8550, vz: 20, vy: 18 }];
    say("Cargo away — Fjord lighthouse target below", 99);
  } else if (name === "landing") {
    Object.assign(s, { x: 8, alt: 315, z: 15350, speed: 41, heading: 359, bank: 0.05, pitch: -0.18, throttle: 0.3, score: 19860, fuel: 34 });
    s.ringIndex = 16; s.ringsHit = RINGS.map(() => true);
    s.cargoDone = [true, true, true]; s.cratesAboard = 0;
    say("Final approach — ICE RUNWAY 36, land gently!", 99);
  }
}
const shot = params.get("shot");
if (shot) poseShot(shot);

function resize() {
  const dpr = Math.min(2, devicePixelRatio || 1);
  canvas.width = Math.round(innerWidth * dpr);
  canvas.height = Math.round(innerHeight * dpr);
}
addEventListener("resize", resize);
resize();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) step(dt);
  const dpr = Math.min(2, devicePixelRatio || 1);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawScene(ctx, innerWidth, innerHeight, s);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
statusEl.textContent = "Glacier Mail Run: press Enter to take off, arrow keys to fly, Space to drop cargo.";
