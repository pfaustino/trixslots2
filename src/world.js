import * as THREE from 'three/webgpu';
import { reflector } from 'three/tsl';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  createBellyCanvas,
  createCarpetCanvas,
  createMarqueeCanvas,
  createSymbolCanvas,
} from './symbols.js';
import { REEL_COUNT, STRIP_LENGTH, getStrip, visibleRows } from './math.js';

const REEL_RADIUS = 0.4;
const REEL_WIDTH = 0.168;
const REEL_GAP = 0.018;
const ANGLE_STEP = (Math.PI * 2) / STRIP_LENGTH;

function canvasTexture(canvas, repeatX = 1, repeatY = 1) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  return texture;
}

function physical(params) {
  return new THREE.MeshPhysicalMaterial(params);
}

export function createMaterials() {
  const gold = physical({
    color: 0xe0b45a,
    metalness: 1,
    roughness: 0.18,
    clearcoat: 0.55,
    clearcoatRoughness: 0.12,
  });
  const chrome = physical({
    color: 0xf2f4f7,
    metalness: 1,
    roughness: 0.08,
    clearcoat: 0.3,
    clearcoatRoughness: 0.08,
  });
  const lacquer = physical({
    color: 0x12080c,
    metalness: 0.28,
    roughness: 0.14,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
  });
  const burgundy = physical({
    color: 0x5a1020,
    metalness: 0.18,
    roughness: 0.32,
    clearcoat: 0.8,
    clearcoatRoughness: 0.12,
  });
  const velvet = physical({
    color: 0x4a0d1c,
    roughness: 0.92,
    metalness: 0,
    sheen: 1,
    sheenColor: new THREE.Color(0x8a2040),
    sheenRoughness: 0.55,
  });
  const glass = physical({
    color: 0xe8f0f8,
    metalness: 0.0,
    roughness: 0.02,
    transmission: 0.18,
    thickness: 0.01,
    ior: 1.45,
    transparent: true,
    opacity: 0.16,
    envMapIntensity: 0.35,
    depthWrite: false,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
  });
  const dark = physical({
    color: 0x070508,
    metalness: 0.4,
    roughness: 0.35,
  });
  return { gold, chrome, lacquer, burgundy, velvet, glass, dark };
}

function addShadow(mesh, cast = true, receive = true) {
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  return mesh;
}

export function createCasino(scene, materials) {
  const group = new THREE.Group();

  const carpet = canvasTexture(createCarpetCanvas(), 18, 18);
  const carpetMat = physical({
    map: carpet,
    roughness: 0.88,
    metalness: 0.04,
    sheen: 0.4,
    sheenColor: new THREE.Color(0x6a2030),
  });
  const floor = addShadow(new THREE.Mesh(new THREE.PlaneGeometry(40, 40), carpetMat), false, true);
  floor.rotation.x = -Math.PI / 2;
  group.add(floor);

  const mirror = reflector({ resolutionScale: 0.45, generateMipmaps: true });
  mirror.target.rotateX(-Math.PI / 2);
  scene.add(mirror.target);
  const mirrorMat = new THREE.MeshStandardNodeMaterial({
    color: 0x1a1014,
    metalness: 0.85,
    roughness: 0.18,
  });
  mirrorMat.emissiveNode = mirror.mul(0.42);
  const polish = new THREE.Mesh(new THREE.CircleGeometry(3.4, 64), mirrorMat);
  polish.rotation.x = -Math.PI / 2;
  polish.position.y = 0.012;
  polish.receiveShadow = true;
  group.add(polish);

  const wallMat = physical({ color: 0x1a0c12, roughness: 0.7, metalness: 0.08 });
  const back = addShadow(new THREE.Mesh(new THREE.PlaneGeometry(40, 12), wallMat), false, true);
  back.position.set(0, 6, -10);
  group.add(back);

  const left = back.clone();
  left.rotation.y = Math.PI / 2;
  left.position.set(-12, 6, 0);
  group.add(left);
  const right = back.clone();
  right.rotation.y = -Math.PI / 2;
  right.position.set(12, 6, 0);
  group.add(right);

  const ceiling = addShadow(new THREE.Mesh(new THREE.PlaneGeometry(40, 40), materials.dark), false, true);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = 8.5;
  group.add(ceiling);

  for (const x of [-6.5, 6.5]) {
    const column = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 8.2, 24), materials.gold));
    column.position.set(x, 4.1, -6.5);
    group.add(column);
  }

  const neonMat = physical({
    color: 0xff3b6a,
    emissive: 0xff2a5a,
    emissiveIntensity: 2.4,
    roughness: 0.3,
    metalness: 0.1,
  });
  const neon = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.045, 12, 48), neonMat);
  neon.position.set(0, 5.4, -9.7);
  group.add(neon);

  for (let i = 0; i < 6; i += 1) {
    const side = i < 3 ? -1 : 1;
    const idx = i % 3;
    const cabinet = createBackgroundMachine(materials, side * (2.6 + idx * 1.7), -5.8 - idx * 0.15);
    group.add(cabinet);
  }

  scene.add(group);
  return group;
}

function createBackgroundMachine(materials, x, z) {
  const g = new THREE.Group();
  const body = addShadow(new THREE.Mesh(new RoundedBoxGeometry(1.1, 1.8, 0.7, 3, 0.06), materials.lacquer));
  body.position.y = 0.95;
  g.add(body);
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.78, 0.5),
    physical({
      color: 0x220814,
      emissive: 0xff3366,
      emissiveIntensity: 0.7,
      roughness: 0.3,
    }),
  );
  screen.position.set(0, 1.2, 0.36);
  g.add(screen);
  const top = new THREE.Mesh(
    new THREE.BoxGeometry(1.14, 0.22, 0.74),
    physical({ color: 0xf0c56e, emissive: 0xc9892a, emissiveIntensity: 0.45, metalness: 0.7, roughness: 0.25 }),
  );
  top.position.y = 1.95;
  g.add(top);
  g.position.set(x, 0, z);
  g.rotation.y = x > 0 ? -0.35 : 0.35;
  return g;
}

export function createLights(scene) {
  const hemi = new THREE.HemisphereLight(0xffe6c8, 0x1a0810, 0.55);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(0xfff1d6, 1.55);
  key.position.set(3.5, 7.5, 4.5);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 24;
  key.shadow.camera.left = -8;
  key.shadow.camera.right = 8;
  key.shadow.camera.top = 8;
  key.shadow.camera.bottom = -8;
  key.shadow.bias = -0.00025;
  scene.add(key);

  const rim = new THREE.DirectionalLight(0xff7aa0, 0.7);
  rim.position.set(-4, 3, -3);
  scene.add(rim);

  const spot = new THREE.SpotLight(0xffe2b0, 14, 12, 0.55, 0.45, 1.4);
  spot.position.set(0, 4.6, 2.4);
  spot.target.position.set(0, 1.2, 0);
  spot.castShadow = true;
  scene.add(spot);
  scene.add(spot.target);

  const reelLight = new THREE.PointLight(0xfff0d0, 1.4, 2.8, 2);
  reelLight.position.set(0, 1.25, 0.7);
  scene.add(reelLight);

  const neonLight = new THREE.PointLight(0xff3b6a, 8, 10, 2);
  neonLight.position.set(0, 5.3, -8.5);
  scene.add(neonLight);

  return { key, spot, reelLight, neonLight };
}

function symbolMaterial(id) {
  const map = canvasTexture(createSymbolCanvas(id));
  map.wrapS = THREE.ClampToEdgeWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  return physical({
    map,
    roughness: 0.42,
    metalness: 0.12,
    clearcoat: 0.28,
    clearcoatRoughness: 0.35,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0,
  });
}

export class SlotMachine {
  constructor(materials) {
    this.materials = materials;
    this.group = new THREE.Group();
    this.reels = [];
    this.symbolMeshes = [];
    this.chaseLights = [];
    this.paylineMeshes = [];
    this.stops = [0, 0, 0, 0, 0];
    this.spinning = false;
    this.leverAngle = 0;
    this.leverTarget = 0;
    this.build();
  }

  build() {
    const m = this.materials;
    const base = addShadow(new THREE.Mesh(new RoundedBoxGeometry(1.28, 0.12, 0.92, 3, 0.04), m.gold));
    base.position.y = 0.06;
    this.group.add(base);

    const lower = addShadow(new THREE.Mesh(new RoundedBoxGeometry(1.16, 0.62, 0.78, 4, 0.05), m.lacquer));
    lower.position.y = 0.43;
    this.group.add(lower);

    const bellyTex = canvasTexture(createBellyCanvas());
    bellyTex.wrapS = THREE.ClampToEdgeWrapping;
    bellyTex.wrapT = THREE.ClampToEdgeWrapping;
    const belly = new THREE.Mesh(
      new THREE.PlaneGeometry(0.92, 0.42),
      physical({
        map: bellyTex,
        roughness: 0.2,
        metalness: 0.15,
        clearcoat: 1,
        clearcoatRoughness: 0.08,
        emissive: 0x3a1020,
        emissiveIntensity: 0.25,
      }),
    );
    belly.position.set(0, 0.42, 0.4);
    this.group.add(belly);

    const tray = addShadow(new THREE.Mesh(new RoundedBoxGeometry(0.7, 0.06, 0.22, 2, 0.02), m.chrome));
    tray.position.set(0, 0.16, 0.42);
    this.group.add(tray);

    const housingBack = addShadow(new THREE.Mesh(new RoundedBoxGeometry(1.18, 0.78, 0.18, 3, 0.04), m.burgundy));
    housingBack.position.set(0, 1.12, -0.42);
    this.group.add(housingBack);

    const housingLeft = addShadow(new THREE.Mesh(new RoundedBoxGeometry(0.12, 0.78, 0.62, 3, 0.03), m.burgundy));
    housingLeft.position.set(-0.53, 1.12, 0.02);
    this.group.add(housingLeft);
    const housingRight = housingLeft.clone();
    housingRight.position.x = 0.53;
    this.group.add(housingRight);

    const housingTop = addShadow(new THREE.Mesh(new RoundedBoxGeometry(1.18, 0.1, 0.62, 3, 0.03), m.burgundy));
    housingTop.position.set(0, 1.46, 0.02);
    this.group.add(housingTop);
    const housingBottom = housingTop.clone();
    housingBottom.position.y = 0.78;
    this.group.add(housingBottom);

    const recess = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.58, 0.08), m.dark);
    recess.position.set(0, 1.18, -0.3);
    this.group.add(recess);

    this.buildReels();

    const frameT = 0.045;
    const frameZ = 0.51;
    const frameParts = [
      [1.04, frameT, 0.05, 0, 1.18 + 0.29 + frameT / 2],
      [1.04, frameT, 0.05, 0, 1.18 - 0.29 - frameT / 2],
      [frameT, 0.58 + frameT * 2, 0.05, -0.5, 1.18],
      [frameT, 0.58 + frameT * 2, 0.05, 0.5, 1.18],
    ];
    frameParts.forEach(([w, h, d, x, y]) => {
      const bar = addShadow(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m.gold));
      bar.position.set(x, y, frameZ);
      this.group.add(bar);
    });

    const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.94, 0.58), m.glass);
    glass.position.set(0, 1.18, 0.5);
    glass.visible = false;
    this.group.add(glass);

    const top = addShadow(new THREE.Mesh(new RoundedBoxGeometry(1.22, 0.38, 0.84, 4, 0.05), m.lacquer));
    top.position.y = 1.7;
    this.group.add(top);

    const marqueeTex = canvasTexture(createMarqueeCanvas());
    marqueeTex.wrapS = THREE.ClampToEdgeWrapping;
    marqueeTex.wrapT = THREE.ClampToEdgeWrapping;
    const marquee = new THREE.Mesh(
      new THREE.PlaneGeometry(1.08, 0.28),
      physical({
        map: marqueeTex,
        roughness: 0.25,
        metalness: 0.1,
        emissive: 0xffffff,
        emissiveMap: marqueeTex,
        emissiveIntensity: 0.38,
      }),
    );
    marquee.position.set(0, 1.7, 0.43);
    this.group.add(marquee);

    this.buildChaseLights();
    this.buildLever();
    this.buildPaylines();

    const crown = addShadow(new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.18, 5), m.gold));
    crown.position.y = 1.98;
    this.group.add(crown);
    const jewel = new THREE.Mesh(
      new THREE.SphereGeometry(0.045, 16, 16),
      physical({ color: 0xff3355, emissive: 0xff2244, emissiveIntensity: 1.2, roughness: 0.15, metalness: 0.2 }),
    );
    jewel.position.y = 2.1;
    this.group.add(jewel);
  }

  buildReels() {
    const total = REEL_COUNT * REEL_WIDTH + (REEL_COUNT - 1) * REEL_GAP;
    const startX = -total / 2 + REEL_WIDTH / 2;

    for (let reel = 0; reel < REEL_COUNT; reel += 1) {
      const reelGroup = new THREE.Group();
      reelGroup.position.set(startX + reel * (REEL_WIDTH + REEL_GAP), 1.18, 0.08);
      const strip = getStrip(reel);
      const meshes = [];

      const drum = new THREE.Mesh(
        new THREE.CylinderGeometry(REEL_RADIUS - 0.03, REEL_RADIUS - 0.03, REEL_WIDTH - 0.01, 32, 1, true),
        this.materials.dark,
      );
      drum.rotation.z = Math.PI / 2;
      reelGroup.add(drum);

      for (let i = 0; i < STRIP_LENGTH; i += 1) {
        const angle = i * ANGLE_STEP;
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(REEL_WIDTH - 0.02, 0.175), symbolMaterial(strip[i]));
        mesh.position.set(0, Math.sin(angle) * REEL_RADIUS, Math.cos(angle) * REEL_RADIUS);
        mesh.rotation.x = -angle;
        reelGroup.add(mesh);
        meshes.push(mesh);
      }

      this.group.add(reelGroup);
      this.reels.push({
        group: reelGroup,
        meshes,
        angle: 0,
        speed: 0,
        spinning: false,
        stopping: false,
        targetAngle: 0,
        stopIndex: 0,
      });
      this.symbolMeshes.push(meshes);
    }
  }

  buildChaseLights() {
    const positions = [];
    for (let i = 0; i < 14; i += 1) positions.push([-0.56 + i * 0.086, 1.92, 0.4]);
    for (let i = 0; i < 8; i += 1) {
      positions.push([-0.58, 1.86 - i * 0.08, 0.4]);
      positions.push([0.58, 1.86 - i * 0.08, 0.4]);
    }
    positions.forEach((pos, i) => {
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.018, 10, 10),
        physical({
          color: 0xffe7a0,
          emissive: i % 2 ? 0xffcc66 : 0xff4d6d,
          emissiveIntensity: 1.5,
          roughness: 0.25,
        }),
      );
      bulb.position.set(...pos);
      this.group.add(bulb);
      this.chaseLights.push(bulb);
    });
  }

  buildLever() {
    this.lever = new THREE.Group();
    this.lever.position.set(0.68, 1.22, 0.05);
    const mount = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.08, 16), this.materials.chrome);
    mount.rotation.z = Math.PI / 2;
    this.lever.add(mount);
    const shaft = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.42, 12), this.materials.chrome));
    shaft.position.y = 0.2;
    this.lever.add(shaft);
    const knob = addShadow(
      new THREE.Mesh(
        new THREE.SphereGeometry(0.055, 20, 20),
        physical({ color: 0xc4122a, metalness: 0.35, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08 }),
      ),
    );
    knob.position.y = 0.44;
    this.lever.add(knob);
    this.group.add(this.lever);
  }

  rowY(row) {
    return 1.18 + (1 - row) * 0.175;
  }

  buildPaylines() {
    const colors = [0xffe08a, 0xff6b8a, 0x7ad7ff, 0xb8ff7a, 0xffb347, 0xd0a0ff, 0xfff1c2, 0x8affd2, 0xff8ad4];
    const total = REEL_COUNT * REEL_WIDTH + (REEL_COUNT - 1) * REEL_GAP;
    const startX = -total / 2 + REEL_WIDTH / 2;
    for (let i = 0; i < 9; i += 1) {
      const mat = physical({
        color: colors[i],
        emissive: colors[i],
        emissiveIntensity: 0,
        transparent: true,
        opacity: 0,
        roughness: 0.3,
      });
      const segments = [];
      for (let reel = 0; reel < REEL_COUNT - 1; reel += 1) {
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 0.014, 0.014), mat);
        mesh.visible = false;
        this.group.add(mesh);
        segments.push(mesh);
      }
      this.paylineMeshes.push({ segments, startX, mat });
    }
  }

  setStops(stops) {
    this.stops = stops.slice();
    this.reels.forEach((reel, i) => {
      reel.stopIndex = stops[i];
      reel.angle = stops[i] * ANGLE_STEP;
      reel.group.rotation.x = reel.angle;
    });
  }

  pullLever() {
    this.leverTarget = 0.9;
  }

  startSpin(finalStops) {
    this.spinning = true;
    this.pendingStops = finalStops;
    this.pullLever();
    this.reels.forEach((reel, i) => {
      reel.spinning = true;
      reel.stopping = false;
      reel.speed = 10 + i * 0.6;
      reel.stopIndex = finalStops[i];
    });
    this.clearHighlights();
  }

  requestStop(reelIndex) {
    const reel = this.reels[reelIndex];
    if (!reel.spinning) return;
    const current = reel.angle;
    const desired = reel.stopIndex * ANGLE_STEP;
    const turns = Math.ceil((current + 8) / (Math.PI * 2)) * Math.PI * 2;
    reel.targetAngle = turns + desired;
    reel.stopping = true;
  }

  update(dt, time) {
    this.leverTarget *= 0.86;
    this.leverAngle += (this.leverTarget - this.leverAngle) * Math.min(1, dt * 10);
    this.lever.rotation.x = this.leverAngle;

    this.chaseLights.forEach((bulb, i) => {
      const on = Math.sin(time * 6 + i * 0.55) > 0;
      bulb.material.emissiveIntensity = on ? 2.1 : 0.35;
    });

    let stillSpinning = false;
    this.reels.forEach((reel) => {
      if (!reel.spinning) return;
      stillSpinning = true;
      if (!reel.stopping) {
        reel.angle += reel.speed * dt;
      } else {
        const remaining = reel.targetAngle - reel.angle;
        reel.speed = Math.max(2.2, remaining * 4.5);
        reel.angle += reel.speed * dt;
        if (reel.angle >= reel.targetAngle - 0.01) {
          reel.angle = reel.stopIndex * ANGLE_STEP;
          reel.spinning = false;
          reel.stopping = false;
          reel.speed = 0;
        }
      }
      reel.group.rotation.x = reel.angle;
    });
    this.spinning = stillSpinning;
    return stillSpinning;
  }

  allStopped() {
    return this.reels.every((reel) => !reel.spinning);
  }

  highlightWins(result) {
    this.clearHighlights();
    const winning = new Set();
    result.lineWins.forEach((win) => {
      for (let reel = 0; reel < win.count; reel += 1) {
        winning.add(`${reel}:${win.rows[reel]}`);
      }
      const line = this.paylineMeshes[win.lineIndex];
      line.mat.opacity = 0.95;
      line.mat.emissiveIntensity = 3.2;
      for (let reel = 0; reel < REEL_COUNT - 1; reel += 1) {
        const x1 = line.startX + reel * (REEL_WIDTH + REEL_GAP);
        const x2 = line.startX + (reel + 1) * (REEL_WIDTH + REEL_GAP);
        const y1 = this.rowY(win.rows[reel]);
        const y2 = this.rowY(win.rows[reel + 1]);
        const dx = x2 - x1;
        const dy = y2 - y1;
        const mesh = line.segments[reel];
        mesh.visible = true;
        mesh.scale.set(Math.hypot(dx, dy), 1, 1);
        mesh.position.set((x1 + x2) / 2, (y1 + y2) / 2, 0.525);
        mesh.rotation.z = Math.atan2(dy, dx);
      }
    });
    if (result.scatterPay > 0 || result.freeSpins > 0) {
      result.scatterCells.forEach(({ reel, row }) => winning.add(`${reel}:${row}`));
    }

    this.stops.forEach((stop, reel) => {
      const rows = visibleRows(stop, reel);
      rows.forEach((id, row) => {
        if (!winning.has(`${reel}:${row}`)) return;
        const stripIndex = row === 0 ? (stop + 1) % STRIP_LENGTH : row === 1 ? stop : (stop - 1 + STRIP_LENGTH) % STRIP_LENGTH;
        const mesh = this.reels[reel].meshes[stripIndex];
        mesh.material.emissive = new THREE.Color(0xffd27a);
        mesh.material.emissiveIntensity = 0.85;
      });
    });
  }

  clearHighlights() {
    this.paylineMeshes.forEach((line) => {
      line.mat.opacity = 0;
      line.mat.emissiveIntensity = 0;
      line.segments.forEach((mesh) => {
        mesh.visible = false;
        mesh.scale.set(1, 1, 1);
        mesh.rotation.z = 0;
      });
    });
    this.reels.forEach((reel) => {
      reel.meshes.forEach((mesh) => {
        mesh.material.emissiveIntensity = 0;
      });
    });
  }
}

export class CoinBurst {
  constructor(scene) {
    this.scene = scene;
    this.coins = [];
    this.geo = new THREE.CylinderGeometry(0.035, 0.035, 0.008, 16);
    this.mat = physical({
      color: 0xf0c56e,
      metalness: 1,
      roughness: 0.2,
      emissive: 0x8a5a12,
      emissiveIntensity: 0.3,
    });
  }

  burst(count = 28) {
    for (let i = 0; i < count; i += 1) {
      const mesh = new THREE.Mesh(this.geo, this.mat);
      mesh.position.set((Math.random() - 0.5) * 0.4, 1.1, 0.55);
      mesh.rotation.set(Math.random(), Math.random(), Math.random());
      this.scene.add(mesh);
      this.coins.push({
        mesh,
        vel: new THREE.Vector3((Math.random() - 0.5) * 1.8, 1.6 + Math.random() * 1.4, 0.6 + Math.random()),
        life: 1.6 + Math.random() * 0.5,
      });
    }
  }

  update(dt) {
    for (let i = this.coins.length - 1; i >= 0; i -= 1) {
      const coin = this.coins[i];
      coin.life -= dt;
      coin.vel.y -= 3.4 * dt;
      coin.mesh.position.addScaledVector(coin.vel, dt);
      coin.mesh.rotation.x += dt * 8;
      coin.mesh.rotation.y += dt * 6;
      if (coin.life <= 0 || coin.mesh.position.y < 0.02) {
        this.scene.remove(coin.mesh);
        this.coins.splice(i, 1);
      }
    }
  }
}
