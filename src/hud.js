import { BET_STEPS, LINE_COUNT, PAYS, SCATTER_PAYS, FREE_SPINS, formatCredits } from './math.js';
import { SYMBOLS } from './symbols.js';

const ROW_NAMES = ['top', 'middle', 'bottom'];

function symbolName(id) {
  return SYMBOLS.find((symbol) => symbol.id === id)?.name ?? id;
}

function winningCells(result) {
  const cells = new Set();
  result.lineWins.forEach((win) => {
    for (let reel = 0; reel < win.count; reel += 1) {
      cells.add(`${reel}:${win.rows[reel]}`);
    }
  });
  if (result.scatterPay > 0 || result.freeSpins > 0) {
    result.scatterCells.forEach(({ reel, row }) => cells.add(`${reel}:${row}`));
  }
  return cells;
}

export function createHud(root, handlers) {
  root.innerHTML = `
    <div class="topbar">
      <div class="brand">TRIX SLOTS 2</div>
      <div class="jackpot"><span>MEGA JACKPOT</span><strong id="jackpot">0</strong></div>
    </div>
    <div class="sidepanel">
      <button id="paytable-btn">PAYTABLE</button>
      <button id="sound-btn">SOUND ON</button>
    </div>
    <div class="hint">Drag to look around · Space to spin · P paytable</div>
    <div class="bottombar">
      <div class="meters">
        <div class="meter"><label>CREDITS</label><b id="credits">0</b></div>
        <div class="meter"><label>BET</label><b id="bet">0</b></div>
        <div class="meter"><label>WIN</label><b id="win">0</b></div>
      </div>
      <div class="controls">
        <button class="bet-step" id="bet-down">−</button>
        <button class="spin" id="spin-btn">SPIN</button>
        <button class="bet-step" id="bet-up">+</button>
      </div>
      <div class="actions">
        <button id="max-btn">MAX BET</button>
        <button id="auto-btn">AUTO</button>
        <button id="free-label" disabled>FREE SPINS 0</button>
      </div>
    </div>
    <div class="banner" id="banner"><h1 id="banner-title">BIG WIN</h1><p id="banner-sub"></p></div>
    <div class="win-recap" id="win-recap">
      <div class="win-recap-title">WHY YOU WON</div>
      <div class="win-grid" id="win-grid"></div>
      <ul class="win-lines" id="win-lines"></ul>
    </div>
    <div class="toast" id="toast"></div>
    <div class="modal" id="paytable">
      <div class="modal-card">
        <h2>PAYTABLE</h2>
        <p>9 lines · 5 reels · Wild substitutes all symbols except Scatter. 3+ Scatters award free spins.</p>
        <table class="paytable">
          <thead><tr><th>Symbol</th><th>3</th><th>4</th><th>5</th></tr></thead>
          <tbody id="paytable-body"></tbody>
        </table>
        <p style="margin-top:16px"><button id="close-paytable">CLOSE</button></p>
      </div>
    </div>
  `;

  const els = {
    credits: root.querySelector('#credits'),
    bet: root.querySelector('#bet'),
    win: root.querySelector('#win'),
    jackpot: root.querySelector('#jackpot'),
    spin: root.querySelector('#spin-btn'),
    auto: root.querySelector('#auto-btn'),
    sound: root.querySelector('#sound-btn'),
    free: root.querySelector('#free-label'),
    banner: root.querySelector('#banner'),
    bannerTitle: root.querySelector('#banner-title'),
    bannerSub: root.querySelector('#banner-sub'),
    winRecap: root.querySelector('#win-recap'),
    winGrid: root.querySelector('#win-grid'),
    winLines: root.querySelector('#win-lines'),
    toast: root.querySelector('#toast'),
    paytable: root.querySelector('#paytable'),
  };

  const body = root.querySelector('#paytable-body');
  SYMBOLS.filter((s) => s.id !== 'scatter').forEach((symbol) => {
    const pays = PAYS[symbol.id];
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${symbol.name}</td><td>${pays[3]}×</td><td>${pays[4]}×</td><td>${pays[5]}×</td>`;
    body.appendChild(tr);
  });
  const scatter = document.createElement('tr');
  scatter.innerHTML = `<td>Trix Scatter</td><td>${SCATTER_PAYS[3]}× bet + ${FREE_SPINS[3]} FS</td><td>${SCATTER_PAYS[4]}× bet + ${FREE_SPINS[4]} FS</td><td>${SCATTER_PAYS[5]}× bet + ${FREE_SPINS[5]} FS</td>`;
  body.appendChild(scatter);

  root.querySelector('#spin-btn').addEventListener('click', handlers.spin);
  root.querySelector('#bet-up').addEventListener('click', () => handlers.bet(1));
  root.querySelector('#bet-down').addEventListener('click', () => handlers.bet(-1));
  root.querySelector('#max-btn').addEventListener('click', handlers.maxBet);
  root.querySelector('#auto-btn').addEventListener('click', handlers.auto);
  root.querySelector('#sound-btn').addEventListener('click', handlers.sound);
  root.querySelector('#paytable-btn').addEventListener('click', () => els.paytable.classList.add('open'));
  root.querySelector('#close-paytable').addEventListener('click', () => els.paytable.classList.remove('open'));
  els.paytable.addEventListener('click', (event) => {
    if (event.target === els.paytable) els.paytable.classList.remove('open');
  });

  let toastTimer = 0;
  let bannerTimer = 0;

  return {
    els,
    betSteps: BET_STEPS,
    lineCount: LINE_COUNT,
    update(state) {
      const betPerLine = BET_STEPS[state.betIndex] ?? BET_STEPS[0];
      els.credits.textContent = formatCredits(state.credits);
      els.bet.textContent = formatCredits(betPerLine * LINE_COUNT);
      els.win.textContent = formatCredits(state.win);
      els.jackpot.textContent = formatCredits(state.jackpot);
      els.spin.disabled = state.spinning;
      els.spin.classList.toggle('busy', state.spinning);
      els.auto.textContent = state.auto ? 'STOP AUTO' : 'AUTO';
      els.sound.textContent = state.muted ? 'SOUND OFF' : 'SOUND ON';
      els.free.textContent = `FREE SPINS ${state.freeSpins}`;
    },
    toast(message) {
      els.toast.textContent = message;
      els.toast.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => els.toast.classList.remove('show'), 1800);
    },
    banner(title, sub) {
      els.bannerTitle.textContent = title;
      els.bannerSub.textContent = sub;
      els.banner.classList.add('show');
      clearTimeout(bannerTimer);
      bannerTimer = setTimeout(() => els.banner.classList.remove('show'), 2400);
    },
    togglePaytable() {
      els.paytable.classList.toggle('open');
    },
    clearWin() {
      els.winRecap.classList.remove('show');
      els.winGrid.innerHTML = '';
      els.winLines.innerHTML = '';
    },
    showWin(result) {
      this.clearWin();
      if (!result.totalWin && !result.freeSpins) return;

      const cells = winningCells(result);
      for (let row = 0; row < 3; row += 1) {
        for (let reel = 0; reel < 5; reel += 1) {
          const cell = document.createElement('div');
          cell.className = cells.has(`${reel}:${row}`) ? 'win-cell hit' : 'win-cell';
          cell.textContent = symbolName(result.grid[reel][row]);
          els.winGrid.appendChild(cell);
        }
      }

      result.lineWins.forEach((win) => {
        const faces = [];
        for (let reel = 0; reel < win.count; reel += 1) {
          faces.push(symbolName(result.grid[reel][win.rows[reel]]));
        }
        const path = win.rows.map((row) => ROW_NAMES[row]).join(' → ');
        const item = document.createElement('li');
        item.innerHTML = `<strong>Line ${win.lineIndex + 1}</strong> · ${path}<br>${faces.join(' · ')} · ${win.count} ${symbolName(win.symbol)} · ${formatCredits(win.pay)}`;
        els.winLines.appendChild(item);
      });

      if (result.scatterPay > 0 || result.freeSpins > 0) {
        const faces = result.scatterCells.map(({ reel, row }) => `${symbolName(result.grid[reel][row])} (${ROW_NAMES[row]}, reel ${reel + 1})`);
        const item = document.createElement('li');
        const extras = [];
        if (result.scatterPay) extras.push(`${formatCredits(result.scatterPay)} credits`);
        if (result.freeSpins) extras.push(`${result.freeSpins} free spins`);
        item.innerHTML = `<strong>Scatter</strong> · ${result.scatterCount} anywhere<br>${faces.join(' · ')} · ${extras.join(' · ')}`;
        els.winLines.appendChild(item);
      }

      els.winRecap.classList.add('show');
    },
  };
}
