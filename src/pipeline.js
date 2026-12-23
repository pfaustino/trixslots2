import * as THREE from 'three/webgpu';
import {
  pass,
  mrt,
  normalView,
  metalness,
  roughness,
  velocity,
  velocityViewZ,
  screenUV,
  sample,
  packNormalToOctahedral,
  unpackOctahedralToNormal,
  vec2,
  vec3,
  builtinAOContext,
  builtinIndirectSpecularContext,
} from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { smaa } from 'three/addons/tsl/display/SMAANode.js';
import { ssr } from 'three/addons/tsl/display/SSRNode.js';
import { ao } from 'three/addons/tsl/display/GTAONode.js';
import { reprojectedBeauty } from 'three/addons/tsl/display/ReprojectedBeautyNode.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

function configureRenderer(renderer) {
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.86;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
}

function replaceCanvas(canvas) {
  const next = document.createElement('canvas');
  next.id = canvas.id || 'game-canvas';
  canvas.replaceWith(next);
  return next;
}

async function hasWebGPUAdapter() {
  try {
    if (!navigator.gpu) return false;
    const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
    return !!adapter;
  } catch {
    return false;
  }
}

function hasWebGL2() {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2');
    const ok = !!gl;
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return ok;
  } catch {
    return false;
  }
}

async function startRenderer(canvas, forceWebGL) {
  const renderer = new THREE.WebGPURenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
    alpha: false,
    forceWebGL,
  });
  configureRenderer(renderer);
  await renderer.init();
  if (forceWebGL && !renderer.backend?.gl) {
    throw new Error('WebGL 2 context could not be created.');
  }
  return renderer;
}

export async function createRenderer(canvas) {
  let view = canvas;
  const webgpu = await hasWebGPUAdapter();

  if (webgpu) {
    try {
      return await startRenderer(view, false);
    } catch (error) {
      console.warn('WebGPU start failed, switching to WebGL 2.', error);
      view = replaceCanvas(view);
    }
  }

  if (!hasWebGL2()) {
    await new Promise((resolve) => setTimeout(resolve, 300));
    view = replaceCanvas(view);
    if (!hasWebGL2()) {
      throw new Error('Chrome graphics are unavailable. Restart Chrome and reload this page.');
    }
  }

  return startRenderer(view, true);
}

export function applyEnvironment(scene, renderer) {
  try {
    const environment = new RoomEnvironment();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(environment, 0.04).texture;
    scene.environmentIntensity = 0.62;
    environment.dispose();
    pmrem.dispose();
  } catch (error) {
    console.warn('Environment lighting unavailable, continuing with scene lights.', error);
    scene.environmentIntensity = 1;
  }
}

export function createPipeline(renderer, scene, camera) {
  const renderPipeline = new THREE.RenderPipeline(renderer);

  try {
    const prePass = pass(scene, camera);
    prePass.transparent = false;
    prePass.setMRT(
      mrt({
        output: packNormalToOctahedral(normalView),
        metalrough: vec2(metalness, roughness),
        velocity: vec3(velocity, velocityViewZ),
      }),
    );

    const prePassNormal = prePass.getTextureNode();
    const prePassDepth = prePass.getTextureNode('depth');
    const prePassMetalRough = prePass.getTextureNode('metalrough');

    const normalTexture = prePass.getTexture('output');
    normalTexture.format = THREE.RGFormat;
    normalTexture.minFilter = THREE.NearestFilter;
    normalTexture.magFilter = THREE.NearestFilter;

    const metalRoughTexture = prePass.getTexture('metalrough');
    metalRoughTexture.type = THREE.UnsignedByteType;
    metalRoughTexture.format = THREE.RGFormat;

    const velocityTexture = prePass.getTexture('velocity');
    velocityTexture.format = THREE.RGBAFormat;

    const sceneNormal = sample((uv) => unpackOctahedralToNormal(prePassNormal.sample(uv).rg));

    const beautyPass = pass(scene, camera);
    const beautyColor = beautyPass.getTextureNode('output');

    const reflection = ssr(reprojectedBeauty(beautyPass, prePass), prePassDepth, sceneNormal, {
      camera,
      metalnessNode: prePassMetalRough.r,
      binaryRefine: true,
    });
    reflection.quality.value = 0.55;
    reflection.intensity.value = 1;
    reflection.maxDistance.value = 6;
    reflection.thickness.value = 0.04;
    reflection.reflectNonMetals = true;

    const aoPass = ao(prePassDepth, sceneNormal, camera);
    aoPass.radius.value = 0.35;
    aoPass.scale.value = 1.15;
    aoPass.thickness.value = 0.6;
    aoPass.resolutionScale = 0.6;

    const ssrSample = reflection.getBlurredTextureNode(roughness).sample(screenUV);
    beautyPass.contextNode = builtinAOContext(
      aoPass.getTextureNode().sample(screenUV).r,
      builtinIndirectSpecularContext(ssrSample),
    );

    const bloomPass = bloom(beautyColor, 0.22, 0.28, 1.15);
    renderPipeline.outputNode = smaa(beautyColor.add(bloomPass));
    return { renderPipeline, bloomPass, mode: 'ssr-gtao-bloom-smaa' };
  } catch (error) {
    console.warn('Advanced pipeline unavailable, falling back to bloom + SMAA.', error);
    const scenePass = pass(scene, camera);
    const color = scenePass.getTextureNode('output');
    const bloomPass = bloom(color, 0.22, 0.28, 1.15);
    renderPipeline.outputNode = smaa(color.add(bloomPass));
    return { renderPipeline, bloomPass, mode: 'bloom-smaa' };
  }
}
