// map.js — the big map's logic: the road graph the route follows, shortest routes along it, and the waypoint the
// player sets by clicking. Drawing lives in render-hud.js; this module only computes.
import { isRiver, isOnBridge } from './world.js';

/** Every road vertex becomes a node; every road segment an edge. Shared vertices (the chapel crossing) merge. */
export function buildRoadGraph(world) {
  const nodes = [];
  const index = new Map();
  const adj = [];
  const nodeAt = (p) => {
    const key = `${p[0]},${p[1]}`;
    const existing = index.get(key);
    if (existing !== undefined) return existing;
    const id = nodes.length;
    nodes.push({ x: p[0], y: p[1], id });
    adj.push([]);
    index.set(key, id);
    return id;
  };
  const addEdge = (a, b) => {
    if (!adj[a].includes(b)) adj[a].push(b);
    if (!adj[b].includes(a)) adj[b].push(a);
  };
  for (const road of world.roads) {
    for (let i = 0; i < road.points.length - 1; i++) addEdge(nodeAt(road.points[i]), nodeAt(road.points[i + 1]));
  }
  for (const road of world.roads) {
    const node = index.get(`${road.points[0][0]},${road.points[0][1]}`);
    if (node !== undefined) nodes[node].name = road.name;
  }
  return { nodes, adj };
}

export function nearestNode(graph, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const node of graph.nodes) {
    const d = Math.hypot(node.x - x, node.y - y);
    if (d < bestD) {
      bestD = d;
      best = node;
    }
  }
  return best;
}

function reconstruct(prev, end) {
  const ids = [];
  for (let at = end; at !== undefined; at = prev[at]) ids.push(at);
  return ids.reverse();
}

/** The road route from one point to another: [from, …road vertices…, to]. Short hops go straight. */
export function findRoute(graph, from, to) {
  const straight = Math.hypot(to.x - from.x, to.y - from.y);
  if (straight < 240 || graph.nodes.length === 0) return [{ x: from.x, y: from.y }, { x: to.x, y: to.y }];
  const start = nearestNode(graph, from.x, from.y);
  const goal = nearestNode(graph, to.x, to.y);
  const dist = new Array(graph.nodes.length).fill(Infinity);
  const prev = new Array(graph.nodes.length).fill(undefined);
  const done = new Array(graph.nodes.length).fill(false);
  dist[start.id] = 0;
  for (let iter = 0; iter < graph.nodes.length; iter++) {
    let u = -1;
    let best = Infinity;
    for (let i = 0; i < dist.length; i++) {
      if (!done[i] && dist[i] < best) {
        best = dist[i];
        u = i;
      }
    }
    if (u < 0) break;
    done[u] = true;
    if (u === goal.id) break;
    for (const v of graph.adj[u]) {
      const n = graph.nodes[u];
      const m = graph.nodes[v];
      const alt = dist[u] + Math.hypot(m.x - n.x, m.y - n.y);
      if (alt < dist[v]) {
        dist[v] = alt;
        prev[v] = u;
      }
    }
  }
  const ids = reconstruct(prev, goal.id);
  const points = [{ x: from.x, y: from.y }];
  for (const id of ids) points.push({ x: graph.nodes[id].x, y: graph.nodes[id].y });
  points.push({ x: to.x, y: to.y });
  // Drop vertices the start or end already sits on top of.
  return points.filter((p, i) => i === 0 || i === points.length - 1 || Math.hypot(p.x - from.x, p.y - from.y) > 40 && Math.hypot(p.x - to.x, p.y - to.y) > 40);
}

/** The part of a route still ahead of a walker: from their position to the end, cutting the corner to the nearest segment. */
export function routeAhead(route, x, y) {
  if (route.length < 2) return route;
  let bestIndex = 0;
  let bestT = 0;
  let bestD = Infinity;
  for (let i = 0; i < route.length - 1; i++) {
    const a = route[i];
    const b = route[i + 1];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const l2 = dx * dx + dy * dy;
    let t = l2 > 0 ? ((x - a.x) * dx + (y - a.y) * dy) / l2 : 0;
    t = Math.max(0, Math.min(1, t));
    const px = a.x + dx * t;
    const py = a.y + dy * t;
    const d = Math.hypot(x - px, y - py);
    if (d < bestD) {
      bestD = d;
      bestIndex = i;
      bestT = t;
    }
  }
  const a = route[bestIndex];
  const b = route[bestIndex + 1];
  const cut = { x: a.x + (b.x - a.x) * bestT, y: a.y + (b.y - a.y) * bestT };
  return [{ x, y }, cut, ...route.slice(bestIndex + 1)];
}

/** Total length of a polyline, for the "route: N m" readout. */
export function routeLength(points) {
  let total = 0;
  for (let i = 0; i < points.length - 1; i++) total += Math.hypot(points[i + 1].x - points[i].x, points[i + 1].y - points[i].y);
  return total;
}

/** Compass shorthand for a bearing, as on the quest tracker: N, NE, E, SE, S, SW, W, NW. */
export function bearingLabel(dx, dy) {
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  const names = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];
  return names[((Math.round(angle / 45) % 8) + 8) % 8];
}

// ---- waypoint ----------------------------------------------------------------------------------------------------

export function setWaypoint(state, x, y) {
  state.waypoint = { x, y };
  state.routeTimer = 0;
}

export function clearWaypoint(state) {
  state.waypoint = null;
  state.routeTimer = 0;
}

/** Whether a straight path between two points would need wading: the tracker warns "ford the river". */
export function routeNeedsFord(world, route) {
  for (let i = 0; i < route.length - 1; i++) {
    const a = route[i];
    const b = route[i + 1];
    const steps = Math.max(2, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 24));
    for (let s = 0; s <= steps; s++) {
      const x = a.x + ((b.x - a.x) * s) / steps;
      const y = a.y + ((b.y - a.y) * s) / steps;
      if (isRiver(world, x, y) && !isOnBridge(world, x, y)) return true;
    }
  }
  return false;
}
