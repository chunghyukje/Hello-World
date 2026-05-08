const presets = {
  easy: { rows: 9, cols: 9, mines: 10 },
  medium: { rows: 16, cols: 16, mines: 40 },
  hard: { rows: 16, cols: 30, mines: 99 }
};

const boardEl = document.querySelector('#board');
const mineCountEl = document.querySelector('#mineCount');
const timerEl = document.querySelector('#timer');
const messageEl = document.querySelector('#message');
const faceBtn = document.querySelector('#face');
const newGameBtn = document.querySelector('#newGame');
const difficultyEl = document.querySelector('#difficulty');

let rows, cols, mineTotal, cells, started, ended, opened, flags, timerId, seconds;

function pad(value) {
  return String(Math.min(value, 999)).padStart(3, '0');
}

function indexOf(row, col) {
  return row * cols + col;
}

function neighbors(row, col) {
  const list = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = row + dr;
      const nc = col + dc;
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) list.push(indexOf(nr, nc));
    }
  }
  return list;
}

function resetGame() {
  const preset = presets[difficultyEl.value];
  rows = preset.rows;
  cols = preset.cols;
  mineTotal = preset.mines;
  cells = Array.from({ length: rows * cols }, (_, i) => ({
    row: Math.floor(i / cols),
    col: i % cols,
    mine: false,
    open: false,
    flagged: false,
    count: 0
  }));
  started = false;
  ended = false;
  opened = 0;
  flags = 0;
  seconds = 0;
  clearInterval(timerId);
  timerId = null;
  faceBtn.textContent = '🙂';
  messageEl.textContent = '첫 칸은 항상 안전합니다.';
  timerEl.textContent = pad(seconds);
  mineCountEl.textContent = pad(mineTotal);
  renderBoard();
}

function startTimer() {
  if (timerId) return;
  timerId = setInterval(() => {
    seconds += 1;
    timerEl.textContent = pad(seconds);
  }, 1000);
}

function placeMines(safeIndex) {
  const blocked = new Set([safeIndex, ...neighbors(cells[safeIndex].row, cells[safeIndex].col)]);
  const candidates = cells.map((_, i) => i).filter(i => !blocked.has(i));

  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }

  candidates.slice(0, mineTotal).forEach(i => {
    cells[i].mine = true;
  });

  cells.forEach(cell => {
    if (cell.mine) return;
    cell.count = neighbors(cell.row, cell.col).filter(i => cells[i].mine).length;
  });
}

function renderBoard() {
  boardEl.innerHTML = '';
  boardEl.style.gridTemplateColumns = `repeat(${cols}, 32px)`;

  cells.forEach((cell, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'cell';
    button.dataset.index = i;
    button.setAttribute('role', 'gridcell');
    button.setAttribute('aria-label', `${cell.row + 1}행 ${cell.col + 1}열`);

    if (cell.open) {
      button.classList.add('open');
      if (cell.mine) {
        button.classList.add('mine');
        button.textContent = '💣';
      } else if (cell.count > 0) {
        button.classList.add(`n${cell.count}`);
        button.textContent = cell.count;
      }
    } else if (cell.flagged) {
      button.classList.add('flagged');
      button.textContent = '🚩';
    }

    button.addEventListener('click', () => openCell(i));
    button.addEventListener('contextmenu', event => {
      event.preventDefault();
      toggleFlag(i);
    });
    boardEl.appendChild(button);
  });
}

function openCell(index) {
  const cell = cells[index];
  if (ended || cell.open || cell.flagged) return;

  if (!started) {
    placeMines(index);
    started = true;
    startTimer();
  }

  if (cell.mine) {
    cell.open = true;
    loseGame();
    return;
  }

  floodOpen(index);
  renderBoard();
  checkWin();
}

function floodOpen(startIndex) {
  const queue = [startIndex];
  const seen = new Set();

  while (queue.length) {
    const index = queue.shift();
    if (seen.has(index)) continue;
    seen.add(index);

    const cell = cells[index];
    if (cell.open || cell.flagged || cell.mine) continue;

    cell.open = true;
    opened += 1;

    if (cell.count === 0) {
      neighbors(cell.row, cell.col).forEach(next => queue.push(next));
    }
  }
}

function toggleFlag(index) {
  const cell = cells[index];
  if (ended || cell.open) return;

  cell.flagged = !cell.flagged;
  flags += cell.flagged ? 1 : -1;
  mineCountEl.textContent = pad(mineTotal - flags);
  renderBoard();
}

function loseGame() {
  ended = true;
  clearInterval(timerId);
  faceBtn.textContent = '😵';
  messageEl.textContent = '지뢰를 밟았습니다. 새 게임으로 다시 시작하세요.';
  cells.forEach(cell => {
    if (cell.mine) cell.open = true;
  });
  renderBoard();
}

function checkWin() {
  if (opened !== rows * cols - mineTotal) return;
  ended = true;
  clearInterval(timerId);
  faceBtn.textContent = '😎';
  messageEl.textContent = `성공! ${seconds}초 만에 모든 안전 칸을 열었습니다.`;
  cells.forEach(cell => {
    if (cell.mine) cell.flagged = true;
  });
  flags = mineTotal;
  mineCountEl.textContent = pad(0);
  renderBoard();
}

newGameBtn.addEventListener('click', resetGame);
faceBtn.addEventListener('click', resetGame);
difficultyEl.addEventListener('change', resetGame);
resetGame();
