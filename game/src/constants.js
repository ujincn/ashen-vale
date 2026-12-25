// ASHEN VALE — constants.js
// Every tunable number lives here. Logic and render modules read this file; nothing here reads game state.

export const WORLD_SEED = 20261224;

export const WORLD = { width: 3200, height: 3200 };

// The four regions. Each has a centre the terrain blends around and three tones: ground, dark, light.
export const REGIONS = [
  { id: 'coast', name: 'Tidal Coast', cx: 0, cy: 2400, ground: [126, 152, 134], dark: [92, 118, 108], light: [170, 186, 154] },
  { id: 'forest', name: 'Pine Forest', cx: 1200, cy: 200, ground: [78, 110, 68], dark: [52, 82, 54], light: [124, 154, 84] },
  { id: 'ridge', name: 'Volcanic Ridge', cx: 2520, cy: 1100, ground: [162, 114, 76], dark: [104, 70, 50], light: [200, 144, 96] },
  { id: 'vale', name: 'Ashen Vale', cx: 1700, cy: 1700, ground: [166, 156, 118], dark: [128, 120, 94], light: [198, 186, 146] },
];

export const SEA = { edge: 470, wobble: 70, depth: 160, shallow: [66, 128, 142], deep: [28, 72, 90], sand: [220, 204, 164], sandWidth: 96 };
export const RIVER = { width: 62, water: [74, 134, 160], waterLight: [124, 180, 198], bank: [128, 146, 124] };
export const CRATER = { x: 2560, y: 1140, radius: 150, water: [84, 168, 164], rim: [70, 56, 52], hot: [255, 128, 48] };
export const ROAD = { width: 26, color: [204, 186, 140], edge: [150, 134, 96], center: [224, 208, 166] };
export const RAIL = { width: 16, ballast: [92, 78, 66], tie: [58, 46, 36], steel: [172, 172, 170] };
export const TRAIL = { width: 5, color: [196, 178, 132] };

export const PLAYER = { radius: 10, walkSpeed: 96, runSpeed: 164, accel: 9, wadeFactor: 0.5, roadFactor: 1.12, lanternRadius: 120, litStride: 1.12 };
export const TRUCK = {
  length: 60, width: 30, radius: 22, maxSpeed: 300, reverseSpeed: 95, accel: 190, drag: 0.55, turnRate: 2.3,
  headlightRange: 480, headlightHalfAngle: 0.46, start: { x: 1420, y: 2560, heading: -Math.PI / 2 },
};
export const CLOCK = { startHour: 16.2, hoursPerSecond: 0.05 };
export const CAMERA = { footZoom: 1, truckZoom: 0.9, mapZoom: 0.9, follow: 4, lookAhead: 0.22, speedZoom: 0.12, journalLift: 100 };
export const INTERACT = { range: 74 };
// Landmarks are drawn this many times larger about their base, so they read as silhouettes from far off.
export const LANDMARK_SCALE = { lighthouse: 1.5, windmill: 1.45, observatory: 1.35, colossus: 1.4, chapel: 1.35, office: 1.25, garage: 1.25, signal: 1.3, lookout: 1.3, barn: 1.25, pier: 1.2, springs: 1.25 };
// Twelve waystones; the sixth woke opens the four vistas, the twelfth lengthens the walker's stride.
export const WAYSTONE = { range: 30, total: 12, vistasAt: 6 };
export const VISTA = { range: 34 };
export const LANDMARK_CLEARING = 120;
export const DISCOVER_RANGE = 240;
export const GRID_CELL = 128;

export const COLORS = {
  panel: 'rgba(24, 20, 16, 0.78)', panelEdge: 'rgba(255, 213, 140, 0.32)', keycap: '#f4ead4',
  waystone: '#7fe0d0', text: '#f4ead4', dim: '#bfb29a', accent: '#ffb547', route: '#ffd36b', done: '#74c876', active: '#ffd36b', locked: '#7a6e5c',
  parchment: '#e8dcbd', parchmentDark: '#d2c195', ink: '#4a3a2a', inkLight: '#7a6a52', mapRoute: '#b8352a', vista: '#ffd36b',
};
export const FONT = {
  ui: 'system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
  map: 'Georgia, "Palatino Linotype", "Times New Roman", serif',
};
