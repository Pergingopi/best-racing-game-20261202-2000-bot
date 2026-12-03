// Senja Circuit — the track. A closed Catmull-Rom spline through hand-placed
// control points, sampled densely so every lookup (nearest point, distance
// along the lap, curvature) is a cheap array walk. Sample 0 is the
// start/finish line on the bottom straight.
import { TRACK_HALF_WIDTH } from './config.js';
import { mulberry32, range } from './rng.js';

// Control points of the circuit, clockwise as seen on screen (y grows down).
// The shape: a long bottom straight, a tight hairpin at the left, a fast
// right-hand sweeper at the top, and a kinked run back down the right side.
const CONTROL = [
  [640, 588],
  [430, 592],
  [250, 560],
  [160, 470],
  [150, 330],
  [210, 210],
  [350, 150],
  [540, 138],
  [720, 150],
  [880, 128],
  [1040, 180],
  [1135, 300],
  [1120, 440],
  [1010, 545],
  [830, 590],
];

const SAMPLES_PER_SEGMENT = 48;

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return [
    0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

function buildSamples() {
  const pts = [];
  const n = CONTROL.length;
  for (let i = 0; i < n; i++) {
    const p0 = CONTROL[(i - 1 + n) % n];
    const p1 = CONTROL[i];
    const p2 = CONTROL[(i + 1) % n];
    const p3 = CONTROL[(i + 2) % n];
    for (let k = 0; k < SAMPLES_PER_SEGMENT; k++) {
      pts.push(catmullRom(p0, p1, p2, p3, k / SAMPLES_PER_SEGMENT));
    }
  }
  return pts;
}

// Cumulative arc length at each sample, plus tangents and curvature.
function buildTrack() {
  const points = buildSamples();
  const count = points.length;
  const cum = new Array(count + 1).fill(0);
  for (let i = 1; i <= count; i++) {
    const a = points[i - 1];
    const b = points[i % count];
    cum[i] = cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
  const length = cum[count];
  const tangents = points.map((_, i) => {
    const a = points[(i - 1 + count) % count];
    const b = points[(i + 1) % count];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1;
    return [dx / len, dy / len];
  });
  // Curvature: heading change per pixel, smoothed over a few samples.
  const curvature = tangents.map((_, i) => {
    const a = tangents[(i - 4 + count) % count];
    const b = tangents[(i + 4) % count];
    const cross = a[0] * b[1] - a[1] * b[0];
    const dot = Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1]));
    return Math.atan2(cross, dot) / 8;
  });
  return { points, count, cum, length, tangents, curvature };
}

export const TRACK = buildTrack();
export const TRACK_LENGTH = TRACK.length;

// Distance along the lap (0..TRACK_LENGTH) of sample `index`.
export function distanceAt(index) {
  const i = ((index % TRACK.count) + TRACK.count) % TRACK.count;
  return TRACK.cum[i];
}

// Sample index nearest to a world position, with its distance to the line.
export function nearestSample(x, y) {
  let best = 0;
  let bestD2 = Infinity;
  for (let i = 0; i < TRACK.count; i++) {
    const dx = TRACK.points[i][0] - x;
    const dy = TRACK.points[i][1] - y;
    const d2 = dx * dx + dy * dy;
    if (d2 < bestD2) {
      bestD2 = d2;
      best = i;
    }
  }
  return { index: best, dist: Math.sqrt(bestD2) };
}

// World position + tangent at a distance along the lap (wraps).
export function pointAtDistance(d) {
  const wrapped = ((d % TRACK_LENGTH) + TRACK_LENGTH) % TRACK_LENGTH;
  // Binary search the cumulative lengths.
  let lo = 0;
  let hi = TRACK.count;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (TRACK.cum[mid] < wrapped) lo = mid + 1;
    else hi = mid;
  }
  const i0 = Math.max(0, lo - 1);
  const i1 = (i0 + 1) % TRACK.count;
  const segLen = TRACK.cum[i0 + 1] - TRACK.cum[i0] || 1;
  const t = (wrapped - TRACK.cum[i0]) / segLen;
  const a = TRACK.points[i0];
  const b = TRACK.points[i1];
  const tx = TRACK.tangents[i0][0];
  const ty = TRACK.tangents[i0][1];
  return {
    x: a[0] + (b[0] - a[0]) * t,
    y: a[1] + (b[1] - a[1]) * t,
    angle: Math.atan2(ty, tx),
    index: i0,
  };
}

// Curvature (rad per pixel) a distance ahead of `d`, smoothed.
export function curvatureAhead(d, ahead) {
  const p = pointAtDistance(d + ahead);
  return TRACK.curvature[p.index];
}

// True when a world position is on the grass (outside the asphalt).
export function isOffTrack(x, y) {
  return nearestSample(x, y).dist > TRACK_HALF_WIDTH + 4;
}

// --- Trackside dressing, placed once from a fixed seed --------------------
// Trees and tyre stacks scattered on the grass, never on the asphalt.
function buildDecor() {
  const rng = mulberry32(20261202);
  const trees = [];
  const tyres = [];
  let guard = 0;
  while (trees.length < 90 && guard++ < 4000) {
    const x = range(rng, 30, 1250);
    const y = range(rng, 30, 690);
    if (nearestSample(x, y).dist < TRACK_HALF_WIDTH + 46) continue;
    trees.push({ x, y, r: range(rng, 9, 17), shade: rng() });
  }
  guard = 0;
  while (tyres.length < 26 && guard++ < 4000) {
    const x = range(rng, 40, 1240);
    const y = range(rng, 40, 680);
    const d = nearestSample(x, y).dist;
    if (d < TRACK_HALF_WIDTH + 14 || d > TRACK_HALF_WIDTH + 60) continue;
    tyres.push({ x, y, r: range(rng, 7, 10) });
  }
  return { trees, tyres };
}

export const DECOR = buildDecor();

// Kerb blocks: samples where the corner is tight enough to deserve
// red/white kerbing on the outside of the turn.
export function kerbBlocks() {
  const blocks = [];
  for (let i = 0; i < TRACK.count; i += 2) {
    const c = TRACK.curvature[i];
    if (Math.abs(c) < 0.0042) continue;
    const [px, py] = TRACK.points[i];
    const [tx, ty] = TRACK.tangents[i];
    // Outside of the turn is opposite the curvature sign.
    const side = c > 0 ? -1 : 1;
    const nx = -ty * side;
    const ny = tx * side;
    blocks.push({
      x: px + nx * (TRACK_HALF_WIDTH - 2),
      y: py + ny * (TRACK_HALF_WIDTH - 2),
      angle: Math.atan2(ty, tx),
      red: (i >> 1) % 2 === 0,
    });
  }
  return blocks;
}

export const KERBS = kerbBlocks();
