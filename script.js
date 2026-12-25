(() => {
  const playerCountInput = document.getElementById('playerCount');
  const countDownBtn = document.getElementById('countDown');
  const countUpBtn = document.getElementById('countUp');
  const namesArea = document.getElementById('namesArea');
  const resultInput = document.getElementById('resultInput');
  const generateBtn = document.getElementById('generateBtn');
  const setupSection = document.getElementById('setupSection');
  const lotterySection = document.getElementById('lotterySection');
  const canvas = document.getElementById('amidaCanvas');
  const ctx = canvas.getContext('2d');
  const topLabels = document.getElementById('topLabels');
  const bottomLabels = document.getElementById('bottomLabels');
  const revealAllBtn = document.getElementById('revealAllBtn');
  const resetBtn = document.getElementById('resetBtn');
  const resultArea = document.getElementById('resultArea');

  const MIN_PLAYERS = 2;
  const MAX_PLAYERS = 12;
  const COL_SPACING = 84;
  const ROW_HEIGHT = 30;
  const TOP_MARGIN = 10;
  const BOTTOM_MARGIN = 10;
  const SIDE_MARGIN = 42;
  const BASE_LINE_WIDTH = 3;
  const PATH_LINE_WIDTH = 5;
  const MS_PER_ROW = 45;
  // 明暗どちらの背景でも見分けやすい12色
  const PLAYER_COLORS = [
    '#e5484d', '#2f9e6b', '#3b82f6', '#f59e0b', '#8b5cf6', '#14b8a6',
    '#ec4899', '#65a30d', '#f97316', '#0ea5e9', '#a855f7', '#b45309'
  ];

  let state = null;

  const colorOf = i => PLAYER_COLORS[i % PLAYER_COLORS.length];

  function cssVar(name) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  }

  function clampPlayerCount(n) {
    if (Number.isNaN(n)) return MIN_PLAYERS;
    return Math.min(MAX_PLAYERS, Math.max(MIN_PLAYERS, Math.round(n)));
  }

  function renderNameFields() {
    const n = clampPlayerCount(parseInt(playerCountInput.value, 10));
    playerCountInput.value = n;
    countDownBtn.disabled = n <= MIN_PLAYERS;
    countUpBtn.disabled = n >= MAX_PLAYERS;
    const existing = Array.from(namesArea.querySelectorAll('input')).map(i => i.value);
    namesArea.innerHTML = '';
    for (let i = 0; i < n; i++) {
      const wrap = document.createElement('div');
      wrap.className = 'name-field';
      const swatch = document.createElement('span');
      swatch.className = 'swatch';
      swatch.style.background = colorOf(i);
      const input = document.createElement('input');
      input.type = 'text';
      input.maxLength = 12;
      input.value = existing[i] || '';
      input.placeholder = `参加者${i + 1}`;
      input.setAttribute('aria-label', `参加者${i + 1}の名前`);
      wrap.appendChild(swatch);
      wrap.appendChild(input);
      namesArea.appendChild(wrap);
    }
  }

  function getPlayerNames(n) {
    const inputs = Array.from(namesArea.querySelectorAll('input'));
    return inputs.slice(0, n).map((input, i) => input.value.trim() || `参加者${i + 1}`);
  }

  function getResults(n) {
    const lines = resultInput.value
      .split('\n')
      .map(s => s.trim())
      .filter(s => s.length > 0);

    let results;
    if (lines.length === 0) {
      results = ['当たり'];
      for (let i = 1; i < n; i++) results.push('はずれ');
    } else if (lines.length >= n) {
      results = lines.slice(0, n);
    } else {
      results = lines.slice();
      let idx = 0;
      while (results.length < n) {
        results.push(lines[idx % lines.length]);
        idx++;
      }
    }
    shuffle(results);
    return results;
  }

  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function generateRungs(n, rows) {
    const rungs = [];
    for (let r = 0; r < rows; r++) {
      const row = new Array(n - 1).fill(false);
      // 一番上と一番下の行は縦線の端に横線が重ならないよう空けておく
      if (r > 0 && r < rows - 1) {
        let col = 0;
        while (col < n - 1) {
          if (Math.random() < 0.35) {
            row[col] = true;
            col += 2;
          } else {
            col += 1;
          }
        }
      }
      rungs.push(row);
    }
    return rungs;
  }

  function traceColumn(startCol, rungs) {
    let col = startCol;
    for (let r = 0; r < rungs.length; r++) {
      const row = rungs[r];
      if (col > 0 && row[col - 1]) {
        col -= 1;
      } else if (col < row.length && row[col]) {
        col += 1;
      }
    }
    return col;
  }

  function colX(i) {
    return SIDE_MARGIN + i * COL_SPACING;
  }

  function boardSize(n, rows) {
    return {
      width: SIDE_MARGIN * 2 + (n - 1) * COL_SPACING,
      height: TOP_MARGIN + rows * ROW_HEIGHT + BOTTOM_MARGIN,
    };
  }

  function setupCanvas(n, rows) {
    const { width, height } = boardSize(n, rows);
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawBase(n, rows, rungs) {
    const { width, height } = boardSize(n, rows);
    ctx.clearRect(0, 0, width, height);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = BASE_LINE_WIDTH;
    ctx.strokeStyle = cssVar('--line') || '#c9bfb2';

    const bottomY = TOP_MARGIN + rows * ROW_HEIGHT;
    for (let i = 0; i < n; i++) {
      const x = colX(i);
      ctx.beginPath();
      ctx.moveTo(x, TOP_MARGIN);
      ctx.lineTo(x, bottomY);
      ctx.stroke();
    }

    for (let r = 0; r < rows; r++) {
      const y = TOP_MARGIN + r * ROW_HEIGHT;
      for (let c = 0; c < n - 1; c++) {
        if (rungs[r][c]) {
          ctx.beginPath();
          ctx.moveTo(colX(c), y);
          ctx.lineTo(colX(c + 1), y);
          ctx.stroke();
        }
      }
    }

    // 縦線の上端に参加者カラーの丸
    for (let i = 0; i < n; i++) {
      ctx.beginPath();
      ctx.arc(colX(i), TOP_MARGIN, 5, 0, Math.PI * 2);
      ctx.fillStyle = colorOf(i);
      ctx.fill();
    }
  }

  function getPathPoints(startCol, rungs) {
    let col = startCol;
    let x = colX(col);
    const points = [{ x, y: TOP_MARGIN }];

    for (let r = 0; r < rungs.length; r++) {
      const row = rungs[r];
      const rowY = TOP_MARGIN + r * ROW_HEIGHT;
      const nextY = TOP_MARGIN + (r + 1) * ROW_HEIGHT;
      if (col > 0 && row[col - 1]) {
        points.push({ x, y: rowY });
        col -= 1;
        x = colX(col);
        points.push({ x, y: rowY });
      } else if (col < row.length && row[col]) {
        points.push({ x, y: rowY });
        col += 1;
        x = colX(col);
        points.push({ x, y: rowY });
      }
      points.push({ x, y: nextY });
    }
    return points;
  }

  function beginPathStroke(color) {
    ctx.lineWidth = PATH_LINE_WIDTH;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = color;
  }

  function strokePoints(points, color) {
    beginPathStroke(color);
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
      ctx.lineTo(points[i].x, points[i].y);
    }
    ctx.stroke();
    const last = points[points.length - 1];
    drawDot(last.x, last.y, color);
  }

  function drawDot(x, y, color) {
    ctx.beginPath();
    ctx.arc(x, y, 6, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }

  function drawPath(startCol, rungs, color) {
    strokePoints(getPathPoints(startCol, rungs), color);
  }

  function drawPartialPath(points, progress, color) {
    let remaining = pathLength(points) * progress;
    if (remaining <= 0) return;

    beginPathStroke(color);
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    let headX = points[0].x;
    let headY = points[0].y;
    for (let i = 1; i < points.length; i++) {
      const prev = points[i - 1];
      const cur = points[i];
      const segLen = Math.abs(cur.x - prev.x) + Math.abs(cur.y - prev.y);
      if (segLen <= remaining) {
        ctx.lineTo(cur.x, cur.y);
        headX = cur.x;
        headY = cur.y;
        remaining -= segLen;
      } else {
        const t = segLen === 0 ? 0 : remaining / segLen;
        headX = prev.x + (cur.x - prev.x) * t;
        headY = prev.y + (cur.y - prev.y) * t;
        ctx.lineTo(headX, headY);
        remaining = 0;
        break;
      }
    }
    ctx.stroke();
    // 進んでいる先端の目印
    drawDot(headX, headY, color);
  }

  function pathLength(points) {
    let len = 0;
    for (let i = 1; i < points.length; i++) {
      len += Math.abs(points[i].x - points[i - 1].x) + Math.abs(points[i].y - points[i - 1].y);
    }
    return len;
  }

  function redrawBaseAndCompleted() {
    drawBase(state.n, state.rows, state.rungs);
    state.revealed.forEach((isRevealed, i) => {
      if (isRevealed) {
        drawPath(i, state.rungs, colorOf(i));
      }
    });
  }

  function animationTick(now) {
    if (!state) return;
    redrawBaseAndCompleted();

    const finished = [];
    state.animating.forEach(anim => {
      const progress = Math.min(1, (now - anim.startTime) / anim.duration);
      drawPartialPath(anim.points, progress, anim.color);
      if (progress >= 1) finished.push(anim);
    });

    if (finished.length > 0) {
      finished.forEach(anim => {
        state.revealed[anim.index] = true;
        state.arrivedBy[anim.endCol] = anim.index;
      });
      state.animating = state.animating.filter(a => !finished.includes(a));
      redrawBaseAndCompleted();
      updateLabels();
      renderResultArea();
    }

    if (state.animating.length > 0) {
      requestAnimationFrame(animationTick);
    } else {
      state.loopRunning = false;
    }
  }

  function startAnimationLoop() {
    if (state.loopRunning) return;
    state.loopRunning = true;
    requestAnimationFrame(animationTick);
  }

  function updateLabels() {
    const { width } = boardSize(state.n, state.rows);
    topLabels.style.width = width + 'px';
    bottomLabels.style.width = width + 'px';

    topLabels.innerHTML = '';
    state.names.forEach((name, i) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'name-chip' + (state.revealed[i] ? ' done' : '');
      chip.style.left = colX(i) + 'px';
      chip.style.setProperty('--chip', colorOf(i));
      chip.textContent = name;
      chip.title = name;
      chip.addEventListener('click', () => revealPlayer(i));
      topLabels.appendChild(chip);
    });

    bottomLabels.innerHTML = '';
    state.bottomIndexToResult.forEach((text, col) => {
      const who = state.arrivedBy[col];
      const opened = who !== null;
      const chip = document.createElement('div');
      chip.className = 'result-chip' + (opened ? ' open' : '');
      chip.style.left = colX(col) + 'px';
      if (opened) chip.style.setProperty('--chip', colorOf(who));
      chip.textContent = opened ? text : '？';
      if (opened) chip.title = text;
      bottomLabels.appendChild(chip);
    });
  }

  function revealPlayer(i) {
    if (state.revealed[i] || state.animating.some(a => a.index === i)) return;
    const endCol = traceColumn(i, state.rungs);
    const points = getPathPoints(i, state.rungs);
    state.animating.push({
      index: i,
      endCol,
      points,
      color: colorOf(i),
      startTime: performance.now(),
      duration: state.rows * MS_PER_ROW,
    });
    startAnimationLoop();
  }

  function renderResultArea() {
    resultArea.innerHTML = '';
    state.names.forEach((name, i) => {
      const card = document.createElement('div');
      card.className = 'result-card' + (state.revealed[i] ? ' revealed' : '');
      card.style.setProperty('--chip', colorOf(i));
      const nameEl = document.createElement('div');
      nameEl.className = 'name';
      nameEl.textContent = name;
      const valueEl = document.createElement('div');
      valueEl.className = 'value';
      if (state.revealed[i]) {
        const endCol = traceColumn(i, state.rungs);
        valueEl.textContent = state.bottomIndexToResult[endCol];
      } else {
        valueEl.textContent = '？？？';
      }
      card.appendChild(nameEl);
      card.appendChild(valueEl);
      resultArea.appendChild(card);
    });
  }

  function handleCanvasClick(evt) {
    const rect = canvas.getBoundingClientRect();
    const { width } = boardSize(state.n, state.rows);
    const clickX = (evt.clientX - rect.left) * (width / rect.width);
    let closest = 0;
    let minDist = Infinity;
    for (let i = 0; i < state.n; i++) {
      const d = Math.abs(colX(i) - clickX);
      if (d < minDist) {
        minDist = d;
        closest = i;
      }
    }
    if (minDist <= COL_SPACING / 2) {
      revealPlayer(closest);
    }
  }

  function startLottery() {
    const n = clampPlayerCount(parseInt(playerCountInput.value, 10));
    const names = getPlayerNames(n);
    const results = getResults(n);
    const rows = Math.max(8, n * 3);
    const rungs = generateRungs(n, rows);

    state = {
      n,
      rows,
      rungs,
      names,
      bottomIndexToResult: results,
      revealed: new Array(n).fill(false),
      arrivedBy: new Array(n).fill(null),
      animating: [],
      loopRunning: false,
    };

    setupSection.hidden = true;
    lotterySection.hidden = false;
    setupCanvas(n, rows);
    redrawBaseAndCompleted();
    updateLabels();
    renderResultArea();
    lotterySection.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function revealAll() {
    if (!state) return;
    for (let i = 0; i < state.n; i++) {
      revealPlayer(i);
    }
  }

  function resetToSetup() {
    lotterySection.hidden = true;
    setupSection.hidden = false;
    state = null;
  }

  function stepCount(delta) {
    playerCountInput.value = clampPlayerCount(parseInt(playerCountInput.value, 10) + delta);
    renderNameFields();
  }

  playerCountInput.addEventListener('change', renderNameFields);
  playerCountInput.addEventListener('input', () => {
    const n = parseInt(playerCountInput.value, 10);
    if (!Number.isNaN(n) && n >= MIN_PLAYERS && n <= MAX_PLAYERS) {
      renderNameFields();
    }
  });
  countDownBtn.addEventListener('click', () => stepCount(-1));
  countUpBtn.addEventListener('click', () => stepCount(1));
  generateBtn.addEventListener('click', startLottery);
  revealAllBtn.addEventListener('click', revealAll);
  resetBtn.addEventListener('click', resetToSetup);
  canvas.addEventListener('click', handleCanvasClick);

  // ダークモード切替時に線の色を描き直す
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (state && !state.loopRunning) redrawBaseAndCompleted();
  });

  renderNameFields();
})();
