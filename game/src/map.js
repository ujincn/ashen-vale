// map.js — the routing behind the big map: the graph of roads and trails the route follows, shortest routes along
// it (trails are open to walkers only), and the waypoint the player sets by clicking. Drawing lives in
// render-hud.js; this module only computes.
import { isRiver, isOnBridge } from './world.js';

/** Every road and trail vertex becomes a node; every segment an edge. Shared vertices (the chapel crossing) merge.
 * An edge remembers whether it is a trail, and a node is `road` true once a road touches it. */
export function buildRoadGraph(world) {
  const nodes = [];
  const index = new Map();
  const adj = [];
  const nodeAt = (p, road) => {
    const key = `${p[0]},${p[1]}`;
    const existing = index.get(key);
    if (existing !== undefined) {
      if (road) nodes[existing].road = true;
      return existing;
    }
    const id = nodes.length;
    nodes.push({ x: p[0], y: p[1], id, road });
    adj.push([]);
    index.set(key, id);
    return id;
  };
  const addEdge = (a, b, trail) => {
    if (!adj[a].some((e) => e.to === b)) adj[a].push({ to: b, trail });
    if (!adj[b].some((e) => e.to === a)) adj[b].push({ to: a, trail });
  };
  const addPath = (path, trail) => {
    for (let i = 0; i < path.points.length - 1; i++) addEdge(nodeAt(path.points[i], !trail), nodeAt(path.points[i + 1], !trail), trail);
  };
  for (const road of world.roads) addPath(road, false);
  for (const trail of world.trails) addPath(trail, true);
  for (const road of world.roads) {
    const node = index.get(`${road.points[0][0]},${road.points[0][1]}`);
    if (node !== undefined) nodes[node].name = road.name;
  }
  return { nodes, adj };
}

/** The graph node nearest to a point: any node for a walker, a road node for the pickup. */
export function nearestNode(graph, x, y, roadsOnly = false) {
  let best = null;
  let bestD = Infinity;
  for (const node of graph.nodes) {
    if (roadsOnly && !node.road) continue;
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

/** The route from one point to another: [from, …path vertices…, to], the shortest way along roads and, when
 * `onFoot`, trails. Short hops go straight. */
export function findRoute(graph, from, to, onFoot = true) {
  const straight = Math.hypot(to.x - from.x, to.y - from.y);
  if (straight < 240 || graph.nodes.length === 0) return [{ x: from.x, y: from.y }, { x: to.x, y: to.y }];
  const start = nearestNode(graph, from.x, from.y, !onFoot);
  const goal = nearestNode(graph, to.x, to.y, !onFoot);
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
    for (const edge of graph.adj[u]) {
      if (edge.trail && !onFoot) continue;
      const m = graph.nodes[edge.to];
      const alt = dist[u] + Math.hypot(m.x - graph.nodes[u].x, m.y - graph.nodes[u].y);
      if (alt < dist[edge.to]) {
        dist[edge.to] = alt;
        prev[edge.to] = u;
      }
    }
  }
  if (dist[goal.id] === Infinity) return [{ x: from.x, y: from.y }, { x: to.x, y: to.y }];
  const points = [{ x: from.x, y: from.y }];
  for (const id of reconstruct(prev, goal.id)) points.push({ x: graph.nodes[id].x, y: graph.nodes[id].y });
  points.push({ x: to.x, y: to.y });
  // Drop vertices the start or end already sits on top of.
  return points.filter((p, i) => i === 0 || i === points.length - 1 || (Math.hypot(p.x - from.x, p.y - from.y) > 40 && Math.hypot(p.x - to.x, p.y - to.y) > 40));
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
    const t = l2 > 0 ? Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / l2)) : 0;
    const d = Math.hypot(x - (a.x + dx * t), y - (a.y + dy * t));
    if (d < bestD) {
      bestD = d;
      bestIndex = i;
      bestT = t;
    }
  }
  const a = route[bestIndex];
  const b = route[bestIndex + 1];
  return [{ x, y }, { x: a.x + (b.x - a.x) * bestT, y: a.y + (b.y - a.y) * bestT }, ...route.slice(bestIndex + 1)];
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

/** Whether a route would need wading: the tracker warns "ford the river". */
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
