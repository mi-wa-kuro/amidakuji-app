(() => {
  const playerCountInput = document.getElementById('playerCount');
  const namesArea = document.getElementById('namesArea');
  const resultInput = document.getElementById('resultInput');
  const generateBtn = document.getElementById('generateBtn');
  const setupSection = document.getElementById('setupSection');
  const lotterySection = document.getElementById('lotterySection');
  const canvas = document.getElementById('amidaCanvas');
  const ctx = canvas.getContext('2d');
  const revealAllBtn = document.getElementById('revealAllBtn');
  const resetBtn = document.getElementById('resetBtn');
  const resultArea = document.getElementById('resultArea');

  const MIN_PLAYERS = 2;
  const MAX_PLAYERS = 12;
  const COL_SPACING = 80;
  const ROW_HEIGHT = 32;
  const TOP_MARGIN = 40;
  const BOTTOM_MARGIN = 40;
  const SIDE_MARGIN = 40;
  const LINE_COLOR = '#a9b1c6';
  const HIGHLIGHT_COLORS = [
    '#e74c3c', '#2ecc71', '#3498db', '#f39c12', '#9b59b6',
    '#1abc9c', '#e67e22', '#34495e', '#d35400', '#16a085',
    '#c0392b', '#8e44ad'
  ];

  let state = null;

  function clampPlayerCount(n) {
    if (Number.isNaN(n)) return MIN_PLAYERS;
    return Math.min(MAX_PLAYERS, Math.max(MIN_PLAYERS, Math.round(n)));
  }

  function renderNameFields() {
    const n = clampPlayerCount(parseInt(playerCountInput.value, 10));
    playerCountInput.value = n;
    const existing = Array.from(namesArea.querySelectorAll('input')).map(i => i.value);
    namesArea.innerHTML = '';
    for (let i = 0; i < n; i++) {
      const wrap = document.createElement('div');
      wrap.className = 'name-field';
      const label = document.createElement('label');
      label.textContent = `参加者${i + 1}`;
      const input = document.createElement('input');
      input.type = 'text';
      input.maxLength = 12;
      input.value = existing[i] || '';
      input.placeholder = `参加者${i + 1}`;
      wrap.appendChild(label);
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

  function drawBase(n, rows, rungs) {
    const width = SIDE_MARGIN * 2 + (n - 1) * COL_SPACING;
    const height = TOP_MARGIN + rows * ROW_HEIGHT + BOTTOM_MARGIN;
    canvas.width = width;
    canvas.height = height;

    ctx.clearRect(0, 0, width, height);
    ctx.lineWidth = 2;
    ctx.strokeStyle = LINE_COLOR;

    for (let i = 0; i < n; i++) {
      const x = colX(i);
      ctx.beginPath();
      ctx.moveTo(x, TOP_MARGIN);
      ctx.lineTo(x, TOP_MARGIN + rows * ROW_HEIGHT);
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

  function strokePoints(points, color) {
    ctx.lineWidth = 4;
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
      ctx.lineTo(points[i].x, points[i].y);
    }
    ctx.stroke();
  }

  function drawPath(startCol, rungs, color) {
    strokePoints(getPathPoints(startCol, rungs), color);
  }

  function drawPartialPath(points, progress, color) {
    let remaining = pathLength(points) * progress;
    if (remaining <= 0) return;

    ctx.lineWidth = 4;
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
      const prev = points[i - 1];
      const cur = points[i];
      const segLen = Math.abs(cur.x - prev.x) + Math.abs(cur.y - prev.y);
      if (segLen <= remaining) {
        ctx.lineTo(cur.x, cur.y);
        remaining -= segLen;
      } else {
        const t = segLen === 0 ? 0 : remaining / segLen;
        ctx.lineTo(prev.x + (cur.x - prev.x) * t, prev.y + (cur.y - prev.y) * t);
        remaining = 0;
        break;
      }
    }
    ctx.stroke();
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
        drawPath(i, state.rungs, HIGHLIGHT_COLORS[i % HIGHLIGHT_COLORS.length]);
      }
    });
  }

  const MS_PER_ROW = 45;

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
        state.bottomRevealed[anim.endCol] = true;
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

  function buildLabelRow(container, texts, revealMask) {
    container.innerHTML = '';
    container.style.position = 'relative';
    container.style.height = '32px';
    container.style.width = canvas.width + 'px';
    texts.forEach((text, i) => {
      const el = document.createElement('div');
      el.textContent = revealMask && !revealMask[i] ? '？' : text;
      el.style.position = 'absolute';
      el.style.left = colX(i) + 'px';
      el.style.transform = 'translateX(-50%)';
      el.style.fontSize = '0.85rem';
      el.style.fontWeight = '700';
      el.style.whiteSpace = 'nowrap';
      el.style.color = revealMask && !revealMask[i] ? '#aaa' : '#1f2430';
      container.appendChild(el);
    });
  }

  let topLabelRow, bottomLabelRow;

  function updateLabels() {
    buildLabelRow(topLabelRow, state.names, null);
    const bottomTexts = state.bottomIndexToResult;
    buildLabelRow(bottomLabelRow, bottomTexts, state.bottomRevealed);
  }

  function ensureLabelRows() {
    const wrapper = canvas.parentElement;
    if (!topLabelRow) {
      topLabelRow = document.createElement('div');
      wrapper.insertBefore(topLabelRow, canvas);
    }
    if (!bottomLabelRow) {
      bottomLabelRow = document.createElement('div');
      wrapper.appendChild(bottomLabelRow);
    }
  }

  function revealPlayer(i) {
    if (state.revealed[i] || state.animating.some(a => a.index === i)) return;
    const endCol = traceColumn(i, state.rungs);
    const points = getPathPoints(i, state.rungs);
    state.animating.push({
      index: i,
      endCol,
      points,
      color: HIGHLIGHT_COLORS[i % HIGHLIGHT_COLORS.length],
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
      const nameEl = document.createElement('div');
      nameEl.className = 'name';
      nameEl.textContent = name;
      const valueEl = document.createElement('div');
      valueEl.className = 'value';
      if (state.revealed[i]) {
        const endCol = traceColumn(i, state.rungs);
        valueEl.textContent = state.bottomIndexToResult[endCol];
      } else {
        valueEl.textContent = '未確認';
      }
      card.appendChild(nameEl);
      card.appendChild(valueEl);
      resultArea.appendChild(card);
    });
  }

  function handleCanvasClick(evt) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const clickX = (evt.clientX - rect.left) * scaleX;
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
      bottomRevealed: new Array(n).fill(false),
      animating: [],
      loopRunning: false,
    };

    setupSection.hidden = true;
    lotterySection.hidden = false;
    ensureLabelRows();
    redrawBaseAndCompleted();
    updateLabels();
    renderResultArea();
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

  playerCountInput.addEventListener('change', renderNameFields);
  playerCountInput.addEventListener('input', () => {
    const n = parseInt(playerCountInput.value, 10);
    if (!Number.isNaN(n) && n >= MIN_PLAYERS && n <= MAX_PLAYERS) {
      renderNameFields();
    }
  });
  generateBtn.addEventListener('click', startLottery);
  revealAllBtn.addEventListener('click', revealAll);
  resetBtn.addEventListener('click', resetToSetup);
  canvas.addEventListener('click', handleCanvasClick);

  renderNameFields();
})();
