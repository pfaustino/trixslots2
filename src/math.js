export const REEL_COUNT = 5;
export const ROW_COUNT = 3;
export const STRIP_LENGTH = 12;
export const LINE_COUNT = 9;
export const BET_STEPS = [1, 2, 5, 10];

export const PAYLINES = [
  [1, 1, 1, 1, 1],
  [0, 0, 0, 0, 0],
  [2, 2, 2, 2, 2],
  [0, 1, 2, 1, 0],
  [2, 1, 0, 1, 2],
  [0, 0, 1, 2, 2],
  [2, 2, 1, 0, 0],
  [1, 0, 0, 0, 1],
  [1, 2, 2, 2, 1],
];

export const PAYS = {
  cherry: { 3: 5, 4: 15, 5: 40 },
  lemon: { 3: 5, 4: 15, 5: 40 },
  bell: { 3: 10, 4: 25, 5: 70 },
  bar: { 3: 15, 4: 40, 5: 100 },
  dbar: { 3: 20, 4: 50, 5: 140 },
  tbar: { 3: 30, 4: 80, 5: 200 },
  seven: { 3: 50, 4: 150, 5: 400 },
  diamond: { 3: 80, 4: 250, 5: 700 },
  crown: { 3: 120, 4: 400, 5: 1000 },
  wild: { 3: 150, 4: 500, 5: 2000 },
};

export const SCATTER_PAYS = { 3: 2, 4: 10, 5: 50 };
export const FREE_SPINS = { 3: 8, 4: 12, 5: 20 };

const STRIPS = [
  ['cherry', 'lemon', 'bell', 'cherry', 'bar', 'lemon', 'seven', 'cherry', 'dbar', 'bell', 'wild', 'lemon'],
  ['lemon', 'cherry', 'bar', 'bell', 'lemon', 'diamond', 'cherry', 'tbar', 'bell', 'scatter', 'lemon', 'crown'],
  ['bell', 'cherry', 'lemon', 'bar', 'seven', 'cherry', 'dbar', 'lemon', 'wild', 'bell', 'cherry', 'tbar'],
  ['cherry', 'bar', 'lemon', 'bell', 'diamond', 'cherry', 'lemon', 'tbar', 'scatter', 'bell', 'seven', 'lemon'],
  ['lemon', 'cherry', 'bell', 'dbar', 'cherry', 'crown', 'lemon', 'bar', 'bell', 'wild', 'cherry', 'seven'],
];

export function getStrip(reel) {
  return STRIPS[reel];
}

export function visibleRows(stopIndex, reel) {
  const strip = STRIPS[reel];
  const n = strip.length;
  const mid = ((stopIndex % n) + n) % n;
  const top = (mid + 1) % n;
  const bot = (mid - 1 + n) % n;
  return [strip[top], strip[mid], strip[bot]];
}

export function randomStops() {
  return STRIPS.map((strip) => Math.floor(Math.random() * strip.length));
}

function isWild(id) {
  return id === 'wild';
}

function lineSymbol(ids) {
  const first = ids.find((id) => id !== 'wild' && id !== 'scatter');
  if (!first) return ids.every((id) => id === 'wild') ? 'wild' : null;
  return first;
}

export function evaluateSpin(stops, betPerLine) {
  const grid = stops.map((stop, reel) => visibleRows(stop, reel));
  const lineWins = [];
  let lineTotal = 0;

  PAYLINES.forEach((line, lineIndex) => {
    const ids = line.map((row, reel) => grid[reel][row]);
    if (ids.includes('scatter')) return;

    let count = 1;
    const target = lineSymbol(ids);
    if (!target) return;

    for (let reel = 1; reel < REEL_COUNT; reel += 1) {
      const id = ids[reel];
      if (id === target || isWild(id)) count += 1;
      else break;
    }

    if (count >= 3) {
      const pay = (PAYS[target]?.[count] || 0) * betPerLine;
      if (pay > 0) {
        lineWins.push({ lineIndex, count, symbol: target, pay, rows: line });
        lineTotal += pay;
      }
    }
  });

  let scatterCount = 0;
  const scatterCells = [];
  for (let reel = 0; reel < REEL_COUNT; reel += 1) {
    for (let row = 0; row < ROW_COUNT; row += 1) {
      if (grid[reel][row] === 'scatter') {
        scatterCount += 1;
        scatterCells.push({ reel, row });
      }
    }
  }

  const totalBet = betPerLine * LINE_COUNT;
  const scatterPay = scatterCount >= 3 ? (SCATTER_PAYS[scatterCount] || 0) * totalBet : 0;
  const freeSpins = scatterCount >= 3 ? FREE_SPINS[scatterCount] || 0 : 0;

  return {
    grid,
    lineWins,
    scatterCount,
    scatterCells,
    scatterPay,
    freeSpins,
    totalWin: lineTotal + scatterPay,
  };
}

export function formatCredits(value) {
  return Math.round(value).toLocaleString('en-US');
}
