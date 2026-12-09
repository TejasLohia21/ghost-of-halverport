// Generates the original "Halverport" city map for the game and prints it as JSON.
// Usage: node tools/genmap.js > map.json
let seed = Number(process.argv[2] || 20261206);
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

const W = 1000, H = 700, M = 34;
// River: a sine band across the city, left to right
const riverY = x => 360 + 70 * Math.sin(x / 150) + 30 * Math.sin(x / 61 + 1);
const RIVER_HALF = 26;
const inRiver = (x, y) => Math.abs(y - riverY(x)) < RIVER_HALF + 12;

// Poisson-disk-ish sampling
const pts = [];
const MIN = 62;
for (let tries = 0; tries < 60000 && pts.length < 125; tries++) {
  const x = M + rnd() * (W - 2 * M), y = M + rnd() * (H - 2 * M);
  if (inRiver(x, y)) continue;
  if (pts.some(p => (p.x - x) ** 2 + (p.y - y) ** 2 < MIN * MIN)) continue;
  pts.push({ x: Math.round(x), y: Math.round(y) });
}
// number stations top-left to bottom-right in rows for readability
pts.sort((a, b) => Math.floor(a.y / 70) - Math.floor(b.y / 70) || a.x - b.x);
const N = pts.length;
const d = (a, b) => Math.hypot(pts[a].x - pts[b].x, pts[a].y - pts[b].y);
const side = i => Math.sign(pts[i].y - riverY(pts[i].x));

function cross(a, b, c, e) {
  if (a === c || a === e || b === c || b === e) return false;
  const P = pts, o = (p, q, r) => Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x));
  return o(P[a], P[b], P[c]) !== o(P[a], P[b], P[e]) && o(P[c], P[e], P[a]) !== o(P[c], P[e], P[b]);
}
// distance from point to segment
function segDist(p, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
}
const passesNode = (a, b) => pts.some((p, i) => i !== a && i !== b && segDist(p, pts[a], pts[b]) < 17);

// Cab (taxi-like) edges: shortest non-crossing edges, no river crossing except bridges
const cand = [];
for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) if (d(i, j) < 112) cand.push([i, j, d(i, j)]);
cand.sort((a, b) => a[2] - b[2]);
const cab = [], deg = Array(N).fill(0);
let bridges = 0;
for (const [i, j] of cand) {
  const crossesRiver = side(i) !== side(j);
  if (crossesRiver && (bridges >= 6 || d(i, j) > 100)) continue;
  if (deg[i] >= 5 || deg[j] >= 5) continue;
  if (passesNode(i, j)) continue;
  if (cab.some(([a, b]) => cross(i, j, a, b))) continue;
  cab.push([i, j]); deg[i]++; deg[j]++;
  if (crossesRiver) bridges++;
}
// lift degree-1 nodes
for (let i = 0; i < N; i++) {
  if (deg[i] >= 2) continue;
  const opts = cand.filter(([a, b]) => (a === i || b === i)).filter(([a, b]) => !cab.some(e => (e[0] === a && e[1] === b)))
    .filter(([a, b]) => side(a) === side(b) && !cab.some(([c, e]) => cross(a, b, c, e)));
  if (opts.length) { const [a, b] = opts[0]; cab.push([a, b]); deg[a]++; deg[b]++; }
}

// Tram lines: walks of medium hops in a steady direction
function line(hopMin, hopMax, len, used, allowRiver, sector) {
  const pool = sector == null ? [...Array(N).keys()] : [...Array(N).keys()].filter(i => Math.floor(pts[i].x / (W / 3)) + 3 * Math.floor(pts[i].y / (H / 3)) === sector);
  for (let attempt = 0; attempt < 400; attempt++) {
    let cur = attempt < 300 && pool.length ? pool[Math.floor(rnd() * pool.length)] : Math.floor(rnd() * N);
    const path = [cur];
    let dir = rnd() * Math.PI * 2;
    while (path.length < len) {
      const opts = [];
      for (let j = 0; j < N; j++) {
        if (path.includes(j)) continue;
        const dd = d(cur, j);
        if (dd < hopMin || dd > hopMax) continue;
        if (!allowRiver && side(cur) !== side(j)) continue;
        const ang = Math.atan2(pts[j].y - pts[cur].y, pts[j].x - pts[cur].x);
        let diff = Math.abs(((ang - dir + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
        if (diff > 0.75) continue;
        opts.push([j, diff + (used[j] ? 0.5 : 0) + rnd() * 0.4]);
      }
      if (!opts.length) break;
      opts.sort((a, b) => a[1] - b[1]);
      const nx = opts[0][0];
      dir = Math.atan2(pts[nx].y - pts[cur].y, pts[nx].x - pts[cur].x);
      path.push(nx); cur = nx;
    }
    if (path.length >= len - 1) { path.forEach(p => used[p] = (used[p] || 0) + 1); return path; }
  }
  return null;
}
const tramUsed = {}, metroUsed = {};
const tramLines = [], metroLines = [];
for (let k = 0; k < 9; k++) { const l = line(105, 190, 8, tramUsed, k % 3 === 0, [0,8,2,6,4,1,7,3,5][k]); if (l) tramLines.push(l); }
for (let k = 0; k < 4; k++) { const l = line(220, 360, 5, metroUsed, true, [0,8,2,6][k]); if (l) metroLines.push(l); }
const pairs = ls => { const s = new Set(), out = []; ls.forEach(l => l.slice(1).forEach((b, i) => { const a = l[i], key = Math.min(a, b) + '-' + Math.max(a, b); if (!s.has(key)) { s.add(key); out.push([a, b]); } })); return out; };
const tram = pairs(tramLines), metro = pairs(metroLines);

// Ferry (Ghost only): five piers far apart on alternating banks. Each hop crosses the river,
// and express hops jump two piers along it, so one boat ride covers a long distance.
const piers = [];
[60, 290, 520, 750, 950].forEach((x, k) => {
  const want = k % 2 ? -1 : 1, ty = riverY(x) + want * (RIVER_HALF + 30);
  let best = -1, bd = 1e9;
  for (let i = 0; i < N; i++) { if (piers.includes(i) || side(i) !== want) continue; const dd = Math.hypot(pts[i].x - x, pts[i].y - ty); if (dd < bd) { bd = dd; best = i; } }
  if (best >= 0) piers.push(best);
});
const ferry = [...piers.slice(1).map((b, i) => [piers[i], b]), ...piers.slice(2).map((b, i) => [piers[i], b])];

// connectivity via cab only
const adj = Array.from({ length: N }, () => []);
cab.forEach(([a, b]) => { adj[a].push(b); adj[b].push(a); });
const seen = new Set([0]), q = [0];
while (q.length) { const c = q.shift(); adj[c].forEach(n => { if (!seen.has(n)) { seen.add(n); q.push(n); } }); }
if (seen.size !== N) { console.error('cab graph not connected', seen.size, N); process.exit(1); }

// starting spots: spread out
const starts = [];
const order = [...Array(N).keys()].sort(() => rnd() - 0.5);
for (const i of order) { if (starts.length >= 18) break; if (starts.every(s => d(s, i) > 150)) starts.push(i); }

const river = [];
for (let x = -10; x <= W + 10; x += 20) river.push([x, Math.round(riverY(x))]);

const out = { W, H, nodes: pts.map(p => [p.x, p.y]), cab, tram, metro, ferry, tramLines, metroLines, starts, river, riverHalf: RIVER_HALF, piers };
console.error(`nodes ${N} cab ${cab.length} tram ${tram.length} (${tramLines.length} lines) metro ${metro.length} (${metroLines.length} lines) ferry ${ferry.length} bridges ${bridges} starts ${starts.length} minDeg ${Math.min(...deg)}`);
console.log(JSON.stringify(out));
