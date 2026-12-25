// minimap-markers.js — what the minimap pins besides you: the twelve waystones as little diamonds (teal once
// awake, ink-outlined while they sleep) and the geometry every marker shares. The gold ring on the current target
// stays in render-hud.js; this module owns the waystone pins and the point maths, pure enough to test without a
// canvas.
import { COLORS } from './constants.js';

/** A world point on the minimap: the map's top-left corner plus the world scaled down. */
export function minimapPoint(wx, wy, x, y, scale) {
  return { x: x + wx * scale, y: y + wy * scale };
}

/** The twelve pins with their awake flags, in world coordinates. */
export function minimapWaystoneMarks(state) {
  return state.world.waystones.map((s) => ({ id: s.id, awake: state.waystones.has(s.id), x: s.x, y: s.y }));
}

/** Draw the waystone diamonds onto the minimap, under the target ring. */
export function drawMinimapWaystones(ctx, state, x, y, scale) {
  for (const mark of minimapWaystoneMarks(state)) {
    const p = minimapPoint(mark.x, mark.y, x, y, scale);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 3.2);
    ctx.lineTo(p.x + 2.6, p.y);
    ctx.lineTo(p.x, p.y + 3.2);
    ctx.lineTo(p.x - 2.6, p.y);
    ctx.closePath();
    if (mark.awake) {
      ctx.fillStyle = COLORS.waystone;
      ctx.fill();
      ctx.strokeStyle = '#1f6f66';
      ctx.lineWidth = 1;
      ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(232,220,189,0.55)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(30,26,20,0.85)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
}
