// Glacier Mail Run — course data: 16 rings, 4 valleys, 3 weather bands, 3 cargo drops.
export const VALLEYS = [
  { name: "Pineglass Valley", from: 0, to: 4200, tint: "#dff3ff", accent: "#0e7c86" },
  { name: "Aurora Fjord Bend", from: 4200, to: 8400, tint: "#e6f7e9", accent: "#12805c" },
  { name: "Sunspill Glacier", from: 8400, to: 12600, tint: "#fff3d6", accent: "#d97706" },
  { name: "Lantern Icefield", from: 12600, to: 17600, tint: "#ffe9ec", accent: "#c2410c" },
];

export const WEATHER = [
  { name: "Clear alpine air", from: 0, to: 5600, wind: 0.6, gust: 0.15, snow: 0 },
  { name: "Crosswind shelf", from: 5600, to: 11200, wind: -3.4, gust: 1.1, snow: 0.25 },
  { name: "Snow squall band", from: 11200, to: 17600, wind: 2.6, gust: 1.8, snow: 1 },
];

// x: lateral offset from valley centre (m), alt: ring centre altitude (m), z: down-course (m)
export const RINGS = [
  { x: 0, alt: 620, z: 900 }, { x: -120, alt: 700, z: 1850 },
  { x: 140, alt: 760, z: 2800 }, { x: 40, alt: 660, z: 3750 },
  { x: -180, alt: 820, z: 4700 }, { x: 90, alt: 900, z: 5650 },
  { x: 210, alt: 780, z: 6600 }, { x: -60, alt: 720, z: 7550 },
  { x: -230, alt: 860, z: 8500 }, { x: 30, alt: 980, z: 9450 },
  { x: 190, alt: 880, z: 10400 }, { x: -140, alt: 800, z: 11350 },
  { x: 0, alt: 920, z: 12300 }, { x: 170, alt: 760, z: 13250 },
  { x: -110, alt: 700, z: 14200 }, { x: 0, alt: 640, z: 15150 },
];

export const CARGO = [
  { name: "Pineglass clinic", x: -260, z: 3300 },
  { name: "Fjord lighthouse", x: 300, z: 9000 },
  { name: "Lantern observatory", x: -220, z: 14600 },
];

export const RUNWAY = { x: 0, z: 16400, length: 1500, width: 170, heading: 360 };
export const COURSE_END = 17900;
export const RING_RADIUS = 95;

export function valleyAt(z) {
  return VALLEYS.find((v) => z >= v.from && z < v.to) || VALLEYS[VALLEYS.length - 1];
}
export function weatherAt(z) {
  return WEATHER.find((w) => z >= w.from && z < w.to) || WEATHER[WEATHER.length - 1];
}
// Deterministic ridge height so every screenshot and replay sees the same mountains.
export function ridge(seed, t) {
  return Math.sin(seed * 12.9898 + t * 2.7) * 0.5
    + Math.sin(seed * 4.1414 + t * 6.3) * 0.32
    + Math.sin(seed * 9.31 + t * 13.7) * 0.18;
}
export function terrainHeight(x, z) {
  const side = Math.max(0, Math.abs(x) - 420) / 900;
  return 180 + side * side * 1500 + Math.sin(z * 0.0016 + x * 0.004) * 60;
}
