// horizon.js — the Vale's far distance: two parallax ridgelines and, when you stand south of it, the volcano's
// cone with its thin smoke, riding the top of the frame behind the HUD. Looking north reads as looking far, and
// the world finally has a horizon instead of a haze wash. Screen-space bands, a pure function of the camera, the
// hour and the seed — as deterministic as the ground they overlook.
import { CRATER } from './constants.js';
import { fbm } from './random.js';

export const HORIZON = {
  far: { parallax: 0.055, base: 44, height: 74, seed: 5101 },
  near: { parallax: 0.13, base: 92, height: 52, seed: 9107 },
};

/** How much volcano stands on the horizon here: full south and east of the crater, gone past it or on the coast. */
export function volcanoStrength(camX, camY) {
  const east = Math.max(0, Math.min(1, 1 - Math.abs(camX - CRATER.x) / 1500));
  const south = Math.max(0, Math.min(1, (camY - 950) / 500));
  return east * south;
}

/** One band's silhouette height above its baseline at world coordinate wx: rolling ridges, the cone where the
 * volcano stands. */
export function horizonProfile(band, wx, cone) {
  const ridge = fbm(wx / 640, band.seed / 100, band.seed) * band.height;
  const bumps = fbm(wx / 190, band.seed / 100 + 3, band.seed + 7) * band.height * 0.24;
  const d = (wx - CRATER.x) / 260;
  const coneH = cone * 128 * Math.exp(-d * d);
  const dip = cone * 7 * Math.exp(-(((wx - CRATER.x) / 40) ** 2));
  return ridge + bumps + coneH - dip;
}

/** Draw the far distance across the top of the frame. Called once a frame after the world, before the haze. */
export function drawHorizon(ctx, view, cam, light, time) {
  const clear = 1 - light.darkness / 0.8;
  const dusk = Math.min(1, light.tint.a / 0.22);
  const cone = volcanoStrength(cam.x, cam.y);
  for (const band of [HORIZON.far, HORIZON.near]) {
    const bandCone = band === HORIZON.far ? cone : 0;
    const baseline = band.base + (cam.y - 1600) * 0.018;
    const alpha = (band === HORIZON.far ? 0.55 : 0.62) * (0.16 + 0.84 * clear);
    // Warm rim at dusk, pale slate by day, a faint blue wall at night.
    const r = Math.round(176 + 62 * dusk - 128 * (1 - clear));
    const g = Math.round(168 + 34 * dusk - 122 * (1 - clear));
    const b = Math.round(148 - 42 * dusk - 84 * (1 - clear));
    ctx.beginPath();
    ctx.moveTo(-8, -8);
    let started = false;
    for (let sx = -8; sx <= view.w + 8; sx += 14) {
      const wx = cam.x + (sx - view.w / 2) / band.parallax;
      const y = baseline - horizonProfile(band, wx, bandCone);
      if (!started) {
        ctx.lineTo(sx, y);
        started = true;
      } else ctx.lineTo(sx, y);
    }
    ctx.lineTo(view.w + 8, -8);
    ctx.closePath();
    const fade = ctx.createLinearGradient(0, baseline - band.height - 130, 0, baseline + 64);
    fade.addColorStop(0, `rgba(${r},${g},${b},${alpha.toFixed(3)})`);
    fade.addColorStop(0.82, `rgba(${r},${g},${b},${(alpha * 0.85).toFixed(3)})`);
    fade.addColorStop(1, `rgba(${r},${g},${b},0)`);
    ctx.fillStyle = fade;
    ctx.fill();
    if (band === HORIZON.far && cone > 0.25) {
      // A thin smoke off the crater's mouth, drifting with the hour.
      const cx = view.w / 2 + (CRATER.x - cam.x) * band.parallax;
      const topY = baseline - horizonProfile(band, CRATER.x, cone);
      for (let i = 0; i < 4; i++) {
        const t = time * 0.4 + i * 1.7;
        const wobble = Math.sin(t * 1.3 + i) * (4 + i * 3);
        ctx.fillStyle = `rgba(214,210,200,${(0.16 - i * 0.03).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(cx + wobble, topY - 10 - i * 14, 7 + i * 3.4, 9 + i * 2.6, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}
