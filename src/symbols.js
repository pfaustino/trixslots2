export const SYMBOLS = [
  { id: 'cherry', name: 'Cherry', tier: 'low' },
  { id: 'lemon', name: 'Lemon', tier: 'low' },
  { id: 'bell', name: 'Bell', tier: 'mid' },
  { id: 'bar', name: 'BAR', tier: 'mid' },
  { id: 'dbar', name: 'Double BAR', tier: 'mid' },
  { id: 'tbar', name: 'Triple BAR', tier: 'high' },
  { id: 'seven', name: 'Lucky 7', tier: 'high' },
  { id: 'diamond', name: 'Diamond', tier: 'high' },
  { id: 'crown', name: 'Crown', tier: 'high' },
  { id: 'wild', name: 'Trix Wild', tier: 'wild' },
  { id: 'scatter', name: 'Trix Scatter', tier: 'scatter' },
];

const SIZE = 256;

function makeCanvas() {
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  return { canvas, ctx };
}

function plate(ctx, inner, outer) {
  const g = ctx.createRadialGradient(128, 118, 18, 128, 128, 128);
  g.addColorStop(0, inner);
  g.addColorStop(1, outer);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, SIZE, SIZE);

  ctx.strokeStyle = 'rgba(255, 220, 140, 0.55)';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, SIZE - 16, SIZE - 16);
  ctx.strokeStyle = 'rgba(80, 40, 10, 0.55)';
  ctx.lineWidth = 3;
  ctx.strokeRect(16, 16, SIZE - 32, SIZE - 32);
}

function gloss(ctx) {
  const g = ctx.createLinearGradient(40, 20, 180, 160);
  g.addColorStop(0, 'rgba(255,255,255,0.28)');
  g.addColorStop(0.45, 'rgba(255,255,255,0.04)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(108, 78, 78, 42, -0.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawCherry(ctx) {
  plate(ctx, '#4a1020', '#1a060c');
  ctx.fillStyle = '#2f7a32';
  ctx.beginPath();
  ctx.ellipse(128, 58, 28, 12, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3d8a3a';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(118, 70);
  ctx.quadraticCurveTo(96, 108, 92, 138);
  ctx.moveTo(138, 70);
  ctx.quadraticCurveTo(164, 112, 168, 142);
  ctx.stroke();

  for (const [x, y] of [[92, 158], [168, 162]]) {
    const g = ctx.createRadialGradient(x - 10, y - 12, 6, x, y, 36);
    g.addColorStop(0, '#ff6b7a');
    g.addColorStop(0.55, '#d4122a');
    g.addColorStop(1, '#6d0714');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, 34, 0, Math.PI * 2);
    ctx.fill();
  }
  gloss(ctx);
}

function drawLemon(ctx) {
  plate(ctx, '#3d3410', '#161206');
  ctx.save();
  ctx.translate(128, 132);
  ctx.rotate(-0.4);
  const g = ctx.createRadialGradient(-16, -18, 8, 0, 0, 70);
  g.addColorStop(0, '#fff3a0');
  g.addColorStop(0.55, '#f0c431');
  g.addColorStop(1, '#b8860b');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(0, 0, 72, 50, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  gloss(ctx);
}

function drawBell(ctx) {
  plate(ctx, '#3a2a10', '#140e06');
  const g = ctx.createLinearGradient(80, 50, 180, 210);
  g.addColorStop(0, '#ffe9a0');
  g.addColorStop(0.45, '#e0b03a');
  g.addColorStop(1, '#8a5a12');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(78, 168);
  ctx.quadraticCurveTo(78, 78, 128, 62);
  ctx.quadraticCurveTo(178, 78, 178, 168);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f3d27a';
  ctx.fillRect(70, 164, 116, 16);
  ctx.beginPath();
  ctx.arc(128, 196, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff4c8';
  ctx.beginPath();
  ctx.arc(128, 54, 10, 0, Math.PI * 2);
  ctx.fill();
  gloss(ctx);
}

function drawBar(ctx, lines, label) {
  plate(ctx, '#1a1220', '#09060c');
  const colors = ['#f4f0e6', '#d9b15a', '#f4f0e6'];
  for (let i = 0; i < lines; i += 1) {
    const y = 128 - ((lines - 1) * 28) / 2 + i * 28;
    ctx.fillStyle = colors[i % colors.length];
    ctx.fillRect(48, y - 12, 160, 24);
    ctx.fillStyle = '#1a120c';
    ctx.font = '700 18px Cinzel, serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, 128, y + 6);
  }
  gloss(ctx);
}

function drawSeven(ctx) {
  plate(ctx, '#3a0c12', '#120508');
  ctx.font = '900 150px Cinzel, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#7a1018';
  ctx.strokeText('7', 128, 138);
  const g = ctx.createLinearGradient(80, 40, 180, 210);
  g.addColorStop(0, '#ffd0d4');
  g.addColorStop(0.4, '#ff2a3a');
  g.addColorStop(1, '#8a0c18');
  ctx.fillStyle = g;
  ctx.fillText('7', 128, 138);
  gloss(ctx);
}

function drawDiamond(ctx) {
  plate(ctx, '#102030', '#060a12');
  ctx.save();
  ctx.translate(128, 132);
  ctx.beginPath();
  ctx.moveTo(0, -78);
  ctx.lineTo(62, -10);
  ctx.lineTo(0, 82);
  ctx.lineTo(-62, -10);
  ctx.closePath();
  const g = ctx.createLinearGradient(-40, -70, 50, 80);
  g.addColorStop(0, '#f4feff');
  g.addColorStop(0.35, '#7ad7ff');
  g.addColorStop(0.7, '#2a78d8');
  g.addColorStop(1, '#123a78');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, -78);
  ctx.lineTo(0, 82);
  ctx.moveTo(-62, -10);
  ctx.lineTo(62, -10);
  ctx.moveTo(-28, -40);
  ctx.lineTo(28, 28);
  ctx.stroke();
  ctx.restore();
  gloss(ctx);
}

function drawCrown(ctx) {
  plate(ctx, '#2a1c08', '#100a04');
  ctx.fillStyle = '#f0c14a';
  ctx.beginPath();
  ctx.moveTo(48, 168);
  ctx.lineTo(58, 86);
  ctx.lineTo(92, 128);
  ctx.lineTo(128, 62);
  ctx.lineTo(164, 128);
  ctx.lineTo(198, 86);
  ctx.lineTo(208, 168);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffe7a0';
  ctx.fillRect(48, 168, 160, 22);
  for (const [x, y] of [[58, 86], [128, 62], [198, 86]]) {
    ctx.fillStyle = '#ff4d6d';
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, Math.PI * 2);
    ctx.fill();
  }
  gloss(ctx);
}

function drawWild(ctx) {
  plate(ctx, '#2a1840', '#0c0814');
  ctx.save();
  ctx.translate(128, 118);
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? 70 : 30;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  const g = ctx.createLinearGradient(-40, -60, 50, 70);
  g.addColorStop(0, '#fff4c4');
  g.addColorStop(0.5, '#f0c14a');
  g.addColorStop(1, '#a86b12');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#2a1404';
  ctx.font = '900 28px Cinzel, serif';
  ctx.textAlign = 'center';
  ctx.fillText('WILD', 128, 214);
  gloss(ctx);
}

function drawScatter(ctx) {
  plate(ctx, '#241408', '#0c0806');
  const g = ctx.createRadialGradient(112, 108, 10, 128, 128, 78);
  g.addColorStop(0, '#ffe9a8');
  g.addColorStop(0.55, '#d4a017');
  g.addColorStop(1, '#7a4e0c');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(128, 124, 74, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fff1c2';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(128, 124, 60, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#3a2208';
  ctx.font = '900 54px Cinzel, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('T', 128, 126);
  gloss(ctx);
}

const DRAW = {
  cherry: drawCherry,
  lemon: drawLemon,
  bell: drawBell,
  bar: (ctx) => drawBar(ctx, 1, 'BAR'),
  dbar: (ctx) => drawBar(ctx, 2, 'BAR'),
  tbar: (ctx) => drawBar(ctx, 3, 'BAR'),
  seven: drawSeven,
  diamond: drawDiamond,
  crown: drawCrown,
  wild: drawWild,
  scatter: drawScatter,
};

export function createSymbolCanvas(id) {
  const { canvas, ctx } = makeCanvas();
  DRAW[id](ctx);
  return canvas;
}

export function createMarqueeCanvas() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#3a1018');
  g.addColorStop(1, '#12080c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 256);
  ctx.strokeStyle = '#f0c56e';
  ctx.lineWidth = 10;
  ctx.strokeRect(12, 12, 1000, 232);
  ctx.fillStyle = '#ffe7a8';
  ctx.font = '900 92px Cinzel, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(255, 190, 70, 0.8)';
  ctx.shadowBlur = 24;
  ctx.fillText('TRIX SLOTS 2', 512, 118);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#d7b56a';
  ctx.font = '600 28px Outfit, sans-serif';
  ctx.fillText('HIGH LIMIT  ·  9 LINES  ·  WILD & SCATTER', 512, 196);
  return canvas;
}

export function createBellyCanvas() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 1024, 512);
  g.addColorStop(0, '#4a1020');
  g.addColorStop(0.5, '#1a0a12');
  g.addColorStop(1, '#3a2410');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 512);
  ctx.strokeStyle = 'rgba(240,197,110,0.7)';
  ctx.lineWidth = 12;
  ctx.strokeRect(18, 18, 988, 476);
  ctx.fillStyle = '#ffe7a8';
  ctx.font = '900 120px Cinzel, serif';
  ctx.textAlign = 'center';
  ctx.fillText('TRIX', 512, 230);
  ctx.fillStyle = '#d7b56a';
  ctx.font = '600 36px Outfit, sans-serif';
  ctx.fillText('FORTUNE FAVORS THE BOLD', 512, 310);
  return canvas;
}

export function createCarpetCanvas() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#3a0d18';
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = 'rgba(212, 160, 70, 0.28)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 512; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(240, 197, 110, 0.16)';
  for (let y = 16; y < 512; y += 64) {
    for (let x = 16; x < 512; x += 64) {
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return canvas;
}
