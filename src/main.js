import './style.css';
import * as THREE from 'three/webgpu';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CasinoAudio } from './audio.js';
import { createHud } from './hud.js';
import {
  BET_STEPS,
  LINE_COUNT,
  evaluateSpin,
  randomStops,
} from './math.js';
import { applyEnvironment, createPipeline, createRenderer } from './pipeline.js';
import {
  CoinBurst,
  SlotMachine,
  createCasino,
  createLights,
  createMaterials,
} from './world.js';

const canvas = document.querySelector('#game-canvas');
const hudRoot = document.querySelector('#hud');
const loader = document.querySelector('#loader');

const state = {
  credits: 2500,
  betIndex: 1,
  win: 0,
  jackpot: 125000,
  spinning: false,
  auto: false,
  muted: false,
  freeSpins: 0,
};

async function boot() {
  const renderer = await createRenderer(canvas);
  const view = renderer.domElement;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x07040a);
  scene.fog = new THREE.FogExp2(0x07040a, 0.038);

  const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 60);
  camera.position.set(0.06, 1.72, 4.35);

  applyEnvironment(scene, renderer);

  const materials = createMaterials();
  createCasino(scene, materials);
  createLights(scene);

  const machine = new SlotMachine(materials);
  scene.add(machine.group);
  machine.setStops([2, 5, 1, 8, 3]);

  const coins = new CoinBurst(scene);
  const audio = new CasinoAudio();
  const { renderPipeline, bloomPass } = createPipeline(renderer, scene, camera);

  const controls = new OrbitControls(camera, view);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.minDistance = 2.6;
  controls.maxDistance = 5.2;
  controls.minPolarAngle = 0.95;
  controls.maxPolarAngle = 1.42;
  controls.target.set(0, 1.02, 0);
  controls.update();

  const hud = createHud(hudRoot, {
    spin: () => requestSpin(),
    bet: (dir) => changeBet(dir),
    maxBet: () => {
      state.betIndex = BET_STEPS.length - 1;
      audio.click();
      hud.update(state);
    },
    auto: () => {
      state.auto = !state.auto;
      audio.click();
      hud.update(state);
      if (state.auto) requestSpin();
    },
    sound: () => {
      state.muted = !state.muted;
      audio.setMuted(state.muted);
      hud.update(state);
    },
  });
  hud.update(state);

  const clock = new THREE.Clock();
  let stopTimers = [];
  let settleTimer = 0;

  function betPerLine() {
    return BET_STEPS[state.betIndex];
  }

  function changeBet(dir) {
    if (state.spinning) return;
    state.betIndex = Math.max(0, Math.min(BET_STEPS.length - 1, state.betIndex + dir));
    audio.click();
    hud.update(state);
  }

  async function requestSpin() {
    await audio.unlock();
    if (state.spinning) return;
    const totalBet = betPerLine() * LINE_COUNT;
    const usingFree = state.freeSpins > 0;
    if (!usingFree && state.credits < totalBet) {
      hud.toast('Not enough credits');
      state.auto = false;
      hud.update(state);
      return;
    }

    if (usingFree) state.freeSpins -= 1;
    else state.credits -= totalBet;

    state.win = 0;
    state.spinning = true;
    hud.clearWin();
    state.jackpot += Math.max(1, Math.round(totalBet * 0.08));
    hud.update(state);

    const stops = randomStops();
    machine.startSpin(stops);
    audio.lever();
    audio.startSpin();

    stopTimers.forEach(clearTimeout);
    stopTimers = machine.reels.map((_, i) =>
      setTimeout(() => {
        machine.requestStop(i);
        audio.reelStop();
        if (i === machine.reels.length - 1) {
          audio.stopSpin();
          settleTimer = setTimeout(() => finishSpin(stops, totalBet, usingFree), 280);
        }
      }, 900 + i * 380),
    );
  }

  function finishSpin(stops, totalBet, usingFree) {
    machine.setStops(stops);
    const result = evaluateSpin(stops, betPerLine());
    state.win = result.totalWin;
    state.credits += result.totalWin;
    if (result.freeSpins) state.freeSpins += result.freeSpins;
    machine.highlightWins(result);
    hud.showWin(result);

    if (result.totalWin > 0) {
      const big = result.totalWin >= totalBet * 12;
      audio.win(big);
      coins.burst(big ? 48 : 22);
      if (result.totalWin >= totalBet * 40) {
        audio.jackpot();
        hud.banner('JACKPOT', `${result.totalWin.toLocaleString()} CREDITS`);
        state.jackpot = 125000;
      } else if (big) {
        hud.banner('BIG WIN', `${result.totalWin.toLocaleString()} CREDITS`);
      }
      if (bloomPass?.strength) bloomPass.strength.value = 0.4;
      setTimeout(() => {
        if (bloomPass?.strength) bloomPass.strength.value = 0.22;
      }, 900);
    }

    if (result.freeSpins) hud.toast(`${result.freeSpins} free spins awarded`);
    else if (!usingFree && result.totalWin === 0) hud.toast('No win — spin again');

    state.spinning = false;
    hud.update(state);

    if (state.auto || state.freeSpins > 0) {
      setTimeout(() => requestSpin(), result.totalWin > 0 ? 3200 : 700);
    }
  }

  function onResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  }
  window.addEventListener('resize', onResize);

  window.addEventListener('keydown', async (event) => {
    if (event.code === 'Space') {
      event.preventDefault();
      requestSpin();
    }
    if (event.key === 'p' || event.key === 'P') hud.togglePaytable();
    if (event.key === 'm' || event.key === 'M') {
      state.muted = !state.muted;
      audio.setMuted(state.muted);
      hud.update(state);
    }
  });

  view.addEventListener('pointerdown', () => audio.unlock());

  let usePipeline = true;
  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 0.05);
    const time = clock.elapsedTime;
    controls.update();
    machine.update(dt, time);
    coins.update(dt);
    try {
      if (usePipeline) renderPipeline.render();
      else renderer.render(scene, camera);
    } catch (error) {
      console.error('Render pipeline failed, falling back to direct rendering.', error);
      usePipeline = false;
      renderer.render(scene, camera);
    }
  });

  loader.classList.add('hidden');
  setTimeout(() => loader.remove(), 700);
}

boot().catch((error) => {
  console.error(error);
  const detail = error?.message ? ` ${error.message}` : '';
  loader.querySelector('p').textContent = `The casino lights failed to start.${detail}`;
});
