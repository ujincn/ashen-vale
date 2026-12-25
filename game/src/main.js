// main.js — boot: the canvas, the URL's ?shot= and ?seed=, the game, the input, and the fixed-step loop that
// updates at 60 Hz and renders every animation frame. Nothing here touches the network.
// The renderer is imported ahead of the game so the modules that draw the Vale lead the load order.
import { renderFrame } from './render.js';
import { createGame, update } from './game.js';
import { initAudio } from './audio.js';
import { applyPose, POSE_NAMES } from './poses.js';
import { createInput, endStep } from './input.js';
import { lightParams } from './time.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number(params.get('seed'));
const seed = Number.isFinite(seedParam) && seedParam > 0 ? seedParam : undefined;

const view = { w: 1280, h: 720 };
function resize() {
  view.w = window.innerWidth;
  view.h = window.innerHeight;
  canvas.width = view.w;
  canvas.height = view.h;
}
resize();
window.addEventListener('resize', resize);

const state = createGame({ seed, shot });
state.view = view;
if (shot && POSE_NAMES.includes(shot)) applyPose(state, shot);
const input = createInput(window);
canvas.focus();

const STEP = 1 / 60;
let last = performance.now();
let accumulator = 0;

let frames = 0;
function frame(now) {
  frames += 1;
  let dt = (now - last) / 1000;
  last = now;
  if (!(dt > 0)) dt = 0;
  if (dt > 0.1) dt = 0.1;
  accumulator += dt;
  let steps = 0;
  while (accumulator >= STEP && steps < 5) {
    if (input.gestured) initAudio(state.audio);
    update(state, input, STEP);
    endStep(input);
    accumulator -= STEP;
    steps += 1;
  }
  renderFrame(ctx, state, view, lightParams(state.time.hour), state.time.elapsed);
  canvas.dataset.debug = JSON.stringify({ frames, cam: state.camera, player: { x: state.player.x, y: state.player.y, mode: state.player.mode }, mapOpen: state.mapOpen, zoom: state.camera.zoom, props: state.world.props.length });
  window.requestAnimationFrame(frame);
}

renderFrame(ctx, state, view, lightParams(state.time.hour), 0);
window.requestAnimationFrame(frame);
window.__ashenVale = { state, update, POSE_NAMES };
