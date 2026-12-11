import type { Point2 } from "./types";

export function pointInPolygon(x: number, y: number, poly: Point2[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    const intersects = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-9) + xi;
    if (intersects) inside = !inside;
  }
  return inside;
}

export function isWalkable(x: number, y: number, polys: Point2[][]): boolean {
  for (const poly of polys) {
    if (pointInPolygon(x, y, poly)) return true;
  }
  return false;
}

function closestPointOnSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number): Point2 {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-6) return [ax, ay];
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
  return [ax + t * dx, ay + t * dy];
}

export function clampToWalkable(x: number, y: number, polys: Point2[][]): Point2 {
  if (isWalkable(x, y, polys)) return [x, y];
  let best: Point2 = [x, y];
  let bestDist = Infinity;
  for (const poly of polys) {
    for (let i = 0; i < poly.length; i++) {
      const [ax, ay] = poly[i];
      const [bx, by] = poly[(i + 1) % poly.length];
      const [cx, cy] = closestPointOnSegment(x, y, ax, ay, bx, by);
      const d = (cx - x) * (cx - x) + (cy - y) * (cy - y);
      if (d < bestDist) {
        bestDist = d;
        best = [cx, cy];
      }
    }
  }
  return best;
}

function segmentWalkable(a: Point2, b: Point2, polys: Point2[][], steps = 16): boolean {
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const x = a[0] + (b[0] - a[0]) * t;
    const y = a[1] + (b[1] - a[1]) * t;
    if (!isWalkable(x, y, polys)) return false;
  }
  return true;
}

/**
 * Lightweight 2:1 isometric polygon-union pathfinder.
 * Uses direct line-of-sight when unobstructed, otherwise routes via doorway/polygon
 * transition waypoints so characters glide cleanly between interior studio and seaside deck.
 */
export function findWalkPath(from: Point2, rawTo: Point2, polys: Point2[][]): Point2[] {
  const to = clampToWalkable(rawTo[0], rawTo[1], polys);
  if (Math.hypot(to[0] - from[0], to[1] - from[1]) < 2) return [to];
  if (segmentWalkable(from, to, polys)) return [to];

  // Build compact visibility graph over polygon centroids + shared doorway midpoints
  const nodes: Point2[] = [from, to];
  for (const poly of polys) {
    let cx = 0;
    let cy = 0;
    for (const [px, py] of poly) {
      cx += px;
      cy += py;
    }
    nodes.push([cx / poly.length, cy / poly.length]);
    for (let i = 0; i < poly.length; i++) {
      const [ax, ay] = poly[i];
      const [bx, by] = poly[(i + 1) % poly.length];
      const mx = (ax + bx) * 0.5;
      const my = (ay + by) * 0.5;
      // Nudge slightly toward centroid so edge midpoint stays safely walkable
      nodes.push([mx + (cx / poly.length - mx) * 0.12, my + (cy / poly.length - my) * 0.12]);
    }
  }

  // Dijkstra on the compact node set (usually ~20 nodes -> < 0.05ms)
  const n = nodes.length;
  const dist = new Float64Array(n).fill(Infinity);
  const prev = new Int32Array(n).fill(-1);
  const used = new Uint8Array(n);
  dist[0] = 0;

  for (let iter = 0; iter < n; iter++) {
    let u = -1;
    let best = Infinity;
    for (let i = 0; i < n; i++) {
      if (!used[i] && dist[i] < best) {
        best = dist[i];
        u = i;
      }
    }
    if (u === -1 || u === 1) break;
    used[u] = 1;
    for (let v = 0; v < n; v++) {
      if (used[v]) continue;
      const d = Math.hypot(nodes[v][0] - nodes[u][0], nodes[v][1] - nodes[u][1]);
      if (dist[u] + d < dist[v] && segmentWalkable(nodes[u], nodes[v], polys, 14)) {
        dist[v] = dist[u] + d;
        prev[v] = u;
      }
    }
  }

  if (prev[1] === -1) return [to];
  const path: Point2[] = [];
  for (let cur = 1; cur !== -1 && cur !== 0; cur = prev[cur]) {
    path.push(nodes[cur]);
  }
  path.reverse();
  return path;
}
