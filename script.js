// ==============================
//  BFS VISUALIZER — CORE ENGINE
// ==============================

const canvas   = document.getElementById('graphCanvas');
const ctx      = canvas.getContext('2d');

// ── UI refs ──
const btnPlay      = document.getElementById('btnPlay');
const btnStep      = document.getElementById('btnStep');
const btnReset     = document.getElementById('btnReset');
const btnRandom    = document.getElementById('btnRandom');
const btnClearLog  = document.getElementById('btnClearLog');
const speedSlider  = document.getElementById('speedSlider');
const speedVal     = document.getElementById('speedVal');
const presetSelect = document.getElementById('presetSelect');
const queueDisplay = document.getElementById('queueDisplay');
const visitedDisplay = document.getElementById('visitedDisplay');
const logContainer = document.getElementById('logContainer');
const statusDot    = document.getElementById('statusDot');
const statusText   = document.getElementById('statusText');
const canvasHint   = document.getElementById('canvasHint');
const playIcon     = document.getElementById('playIcon');
const playLabel    = document.getElementById('playLabel');
const statVisited  = document.getElementById('statVisited');
const statSteps    = document.getElementById('statSteps');

// ── Pseudocode lines ──
const pcLines = Array.from({length: 9}, (_, i) => document.getElementById('pc' + i));

// ── State ──
let nodes       = [];
let edges       = [];
let adjList     = {};
let nodeRadius  = 22;

// BFS state
let bfsQueue    = [];
let visited     = new Set();
let currentNode = null;
let bfsSteps    = [];  // pre-computed steps
let stepIndex   = 0;
let isRunning   = false;
let isDone      = false;
let animTimer   = null;
let stepCount   = 0;

// Ripple effects
let ripples = [];

// Edge animation state: Map<edgeKey, {progress, color}>
let edgeAnimations = {};

// Drag state
let dragging      = null;
let dragOffX      = 0;
let dragOffY      = 0;
let hasMoved      = false;

// ── Graph Presets ──────────────────────────────────────────
const PRESETS = {
  simple: {
    nodes: ['A','B','C','D','E','F'],
    edges: [['A','B'],['A','C'],['B','D'],['B','E'],['C','F'],['D','E']]
  },
  medium: {
    nodes: ['A','B','C','D','E','F','G','H','I'],
    edges: [
      ['A','B'],['A','C'],['B','D'],['B','E'],['C','F'],['C','G'],
      ['D','H'],['E','I'],['F','G'],['H','I'],['G','I']
    ]
  },
  complex: {
    nodes: ['A','B','C','D','E','F','G','H','I','J','K','L'],
    edges: [
      ['A','B'],['A','C'],['A','D'],['B','E'],['B','F'],
      ['C','G'],['C','H'],['D','I'],['E','J'],['F','K'],
      ['G','L'],['H','I'],['J','K'],['K','L'],['I','J'],['F','G']
    ]
  }
};

// ── Init ──────────────────────────────────────────────────
function init() {
  resizeCanvas();
  loadPreset(presetSelect.value);
  resetBFS();
  requestAnimationFrame(renderLoop);
}

function resizeCanvas() {
  const container = canvas.parentElement;
  canvas.width  = container.clientWidth;
  canvas.height = container.clientHeight;
}

// ── Graph Building ────────────────────────────────────────
function loadPreset(name) {
  const p = PRESETS[name];
  buildGraph(p.nodes, p.edges);
}

function buildGraph(nodeLabels, edgeDefs) {
  resetBFS();
  const W = canvas.width, H = canvas.height;
  const n = nodeLabels.length;

  // Arrange nodes in a nice layout
  nodes = nodeLabels.map((label, i) => {
    const angle = (2 * Math.PI * i / n) - Math.PI / 2;
    const rx = (W * 0.36);
    const ry = (H * 0.38);
    return {
      id: label,
      x: W / 2 + rx * Math.cos(angle),
      y: H / 2 + ry * Math.sin(angle),
      state: 'unvisited',
      pulseAnim: 0,
      glowAnim: 0,
    };
  });

  edges = edgeDefs.map(([a, b]) => ({
    from: a, to: b,
    state: 'default',
    progress: 0,
  }));

  // Build adjacency list
  adjList = {};
  nodes.forEach(n => adjList[n.id] = []);
  edges.forEach(e => {
    adjList[e.from].push(e.to);
    adjList[e.to].push(e.from);
  });
  // Sort adjacency for consistent traversal
  Object.keys(adjList).forEach(k => adjList[k].sort());

  edgeAnimations = {};
  edges.forEach(e => {
    const key = edgeKey(e.from, e.to);
    edgeAnimations[key] = { progress: 0, state: 'default' };
  });
}

function randomizePositions() {
  const W = canvas.width, H = canvas.height;
  const pad = 60;
  nodes.forEach(node => {
    node.x = pad + Math.random() * (W - pad * 2);
    node.y = pad + Math.random() * (H - pad * 2);
  });
}

function edgeKey(a, b) {
  return [a, b].sort().join('--');
}

// ── BFS Logic ─────────────────────────────────────────────
function startBFS(startId) {
  resetBFS(false);
  isDone = false;
  bfsQueue = [startId];
  visited.add(startId);

  const startNode = getNode(startId);
  startNode.state = 'queued';

  updateQueueUI();
  updateVisitedUI();

  log('start', `★`, `BFS started from node <strong>${startId}</strong>`);
  log('enqueue', `⊕`, `Enqueued <strong>${startId}</strong>. Added to visited set.`);

  highlightPC([1, 2]);
  setStatus('active', 'RUNNING');
  canvasHint.style.display = 'none';

  bfsSteps = buildBFSSteps(startId);
  stepIndex = 0;

  updateStats();
}

function buildBFSSteps(startId) {
  // Pre-compute all BFS steps for animation playback
  const steps = [];
  const q = [startId];
  const vis = new Set([startId]);
  const neighborTracker = {}; // for step labeling

  while (q.length > 0) {
    const node = q.shift();
    steps.push({ type: 'dequeue', node, queue: [...q], visited: new Set(vis) });

    const neighbors = adjList[node] || [];
    for (const nb of neighbors) {
      if (!vis.has(nb)) {
        vis.add(nb);
        q.push(nb);
        steps.push({ type: 'enqueue', node: nb, from: node, queue: [...q], visited: new Set(vis) });
      } else {
        steps.push({ type: 'skip', node: nb, from: node, queue: [...q], visited: new Set(vis) });
      }
    }
  }
  steps.push({ type: 'done', queue: [], visited: new Set(vis) });
  return steps;
}

function executeStep() {
  if (stepIndex >= bfsSteps.length) return;

  const step = bfsSteps[stepIndex++];
  stepCount++;
  updateStats();

  // Reset previous current node
  if (currentNode) {
    const prev = getNode(currentNode);
    if (prev) prev.state = 'visited';
  }

  if (step.type === 'dequeue') {
    currentNode = step.node;
    const node = getNode(step.node);
    node.state = 'current';
    node.pulseAnim = 1;

    bfsQueue = [...step.queue];
    // Update queue nodes in UI
    updateQueueUI();
    log('dequeue', `◎`, `Dequeued <strong>${step.node}</strong> — now processing its neighbors`);
    highlightPC([3, 4]);
    spawnRipple(node.x, node.y, '#d95f3b');

  } else if (step.type === 'enqueue') {
    const node = getNode(step.node);
    node.state = 'queued';
    node.pulseAnim = 1;

    bfsQueue = [...step.queue];
    visited.add(step.node);
    updateQueueUI();
    updateVisitedUI();

    // Animate the edge
    const key = edgeKey(step.from, step.node);
    if (edgeAnimations[key]) {
      edgeAnimations[key].state = 'traversed';
      edgeAnimations[key].progress = 0;
      edgeAnimations[key].animating = true;
    }

    log('enqueue', `⊕`, `Neighbor <strong>${step.node}</strong> not visited — enqueued & marked visited`);
    highlightPC([5, 6, 7, 8]);
    spawnRipple(node.x, node.y, '#3a8c5c');

  } else if (step.type === 'skip') {
    const key = edgeKey(step.from, step.node);
    if (edgeAnimations[key]) {
      edgeAnimations[key].state = 'skipped';
    }
    log('info', `↩`, `Neighbor <strong>${step.node}</strong> already visited — skipping`);
    highlightPC([5, 6]);

  } else if (step.type === 'done') {
    // Mark all visited nodes
    nodes.forEach(n => {
      if (visited.has(n.id)) n.state = 'visited';
    });
    currentNode = null;
    isDone = true;
    isRunning = false;

    clearInterval(animTimer);
    animTimer = null;

    updatePlayBtn();
    setStatus('done', 'COMPLETE');
    log('done', `✓`, `BFS complete! Visited ${visited.size} nodes in ${stepCount} steps.`);
    highlightPC([3]);
    updateStats();
  }
}

// ── Animation Loop ────────────────────────────────────────
let lastTime = 0;
function renderLoop(ts) {
  const dt = Math.min((ts - lastTime) / 1000, 0.05);
  lastTime = ts;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawBackground();
  drawEdges(dt);
  drawNodes(dt);
  drawRipples(dt);

  requestAnimationFrame(renderLoop);
}

function drawBackground() {
  // subtle warm grid
  ctx.save();
  ctx.strokeStyle = 'rgba(180,160,130,0.25)';
  ctx.lineWidth = 0.5;
  const gridSize = 40;
  for (let x = 0; x < canvas.width; x += gridSize) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke();
  }
  for (let y = 0; y < canvas.height; y += gridSize) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke();
  }
  ctx.restore();
}

function drawEdges(dt) {
  edges.forEach(edge => {
    const fromNode = getNode(edge.from);
    const toNode   = getNode(edge.to);
    if (!fromNode || !toNode) return;

    const key  = edgeKey(edge.from, edge.to);
    const anim = edgeAnimations[key] || { state: 'default', progress: 0 };

    // Advance animation
    if (anim.animating) {
      anim.progress = Math.min(1, anim.progress + dt * 3);
      if (anim.progress >= 1) anim.animating = false;
    }

    const state = anim.state;
    let color, lineWidth;

    if (state === 'traversed') {
      color     = `rgba(42,122,191,${0.3 + anim.progress * 0.7})`;
      lineWidth = 1.5 + anim.progress * 1.5;
    } else if (state === 'skipped') {
      color     = 'rgba(217,95,59,0.25)';
      lineWidth = 1;
    } else {
      color     = 'rgba(180,160,130,0.7)';
      lineWidth = 1;
    }

    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth   = lineWidth;

    if (state === 'traversed' && anim.progress < 1) {
      // Animated line draw
      const px = fromNode.x + (toNode.x - fromNode.x) * anim.progress;
      const py = fromNode.y + (toNode.y - fromNode.y) * anim.progress;
      ctx.beginPath();
      ctx.moveTo(fromNode.x, fromNode.y);
      ctx.lineTo(px, py);
    } else {
      ctx.beginPath();
      ctx.moveTo(fromNode.x, fromNode.y);
      ctx.lineTo(toNode.x, toNode.y);
    }
    ctx.stroke();

    // Soft glow for traversed
    if (state === 'traversed') {
      ctx.strokeStyle = `rgba(42,122,191,${0.12 * anim.progress})`;
      ctx.lineWidth   = lineWidth + 6;
      ctx.beginPath();
      ctx.moveTo(fromNode.x, fromNode.y);
      ctx.lineTo(toNode.x, toNode.y);
      ctx.stroke();
    }
    ctx.restore();
  });
}

function drawNodes(dt) {
  nodes.forEach(node => {
    // Pulse animation decay
    if (node.pulseAnim > 0) node.pulseAnim = Math.max(0, node.pulseAnim - dt * 2);

    const { x, y, id, state, pulseAnim } = node;
    const pulse = pulseAnim * 8;
    const r = nodeRadius + pulse;

    // Colors based on state
    let fill, stroke, glowColor, glowAlpha;
    switch (state) {
      case 'queued':
        fill = '#dff0e8'; stroke = '#3a8c5c';
        glowColor = '58,140,92'; glowAlpha = 0.25 + pulseAnim * 0.3;
        break;
      case 'current':
        fill = '#fde8e2'; stroke = '#d95f3b';
        glowColor = '217,95,59'; glowAlpha = 0.28 + pulseAnim * 0.3;
        break;
      case 'visited':
        fill = '#ddeef8'; stroke = '#2a7abf';
        glowColor = '42,122,191'; glowAlpha = 0.18;
        break;
      default:
        fill = '#ede7db'; stroke = '#b8aa97';
        glowColor = '184,170,151'; glowAlpha = 0.12;
    }

    ctx.save();

    // Outer glow
    const grd = ctx.createRadialGradient(x, y, r * 0.5, x, y, r * 2.5);
    grd.addColorStop(0, `rgba(${glowColor},${glowAlpha})`);
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grd;
    ctx.beginPath();
    ctx.arc(x, y, r * 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Node body
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = state === 'current' ? 2.5 : 1.5;

    if (state !== 'unvisited' && pulseAnim > 0) {
      ctx.shadowColor = stroke;
      ctx.shadowBlur  = 12 * pulseAnim;
    }
    ctx.stroke();

    // Label
    ctx.shadowBlur = 0;
    ctx.fillStyle  = state === 'unvisited' ? '#8a7a6a' : (state === 'current' ? '#c04a22' : state === 'visited' ? '#1a5a99' : '#2a7048');
    ctx.font       = `bold ${13 + pulse * 0.3}px 'Orbitron', sans-serif`;
    ctx.textAlign  = 'center';
    ctx.textBaseline = 'middle';

    if (state !== 'unvisited') {
      ctx.shadowColor = ctx.fillStyle;
      ctx.shadowBlur  = 3;
    }
    ctx.fillText(id, x, y);

    ctx.restore();
  });
}

// ── Ripples ───────────────────────────────────────────────
function spawnRipple(x, y, color) {
  ripples.push({ x, y, color, r: nodeRadius, maxR: nodeRadius * 3.5, life: 1 });
}

function drawRipples(dt) {
  ripples = ripples.filter(rip => rip.life > 0);
  ripples.forEach(rip => {
    rip.life -= dt * 1.8;
    rip.r    += dt * 80;

    const alpha = Math.max(0, rip.life * 0.6);
    ctx.save();
    ctx.strokeStyle = rip.color;
    ctx.globalAlpha = alpha;
    ctx.lineWidth   = 1.5;
    ctx.beginPath();
    ctx.arc(rip.x, rip.y, rip.r, 0, Math.PI * 2);
    ctx.stroke();

    // Second ring
    ctx.globalAlpha = alpha * 0.4;
    ctx.lineWidth   = 0.5;
    ctx.beginPath();
    ctx.arc(rip.x, rip.y, rip.r * 1.4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  });
}

// ── UI Updates ────────────────────────────────────────────
function updateQueueUI() {
  queueDisplay.innerHTML = '';
  if (bfsQueue.length === 0) {
    queueDisplay.innerHTML = '<div class="queue-empty">— EMPTY —</div>';
    return;
  }
  bfsQueue.forEach((id, i) => {
    const el = document.createElement('div');
    el.className = 'queue-node';
    el.textContent = id;
    queueDisplay.appendChild(el);

    if (i < bfsQueue.length - 1) {
      const arrow = document.createElement('span');
      arrow.className = 'queue-arrow';
      arrow.textContent = '→';
      queueDisplay.appendChild(arrow);
    }
  });
}

function updateVisitedUI() {
  visitedDisplay.innerHTML = '';
  if (visited.size === 0) {
    visitedDisplay.innerHTML = '<span class="visited-empty">∅</span>';
    return;
  }
  visited.forEach(id => {
    const el = document.createElement('div');
    el.className = 'visited-node';
    el.textContent = id;
    visitedDisplay.appendChild(el);
  });
}

function log(type, icon, msg) {
  const entry = document.createElement('div');
  entry.className = `log-entry log-${type}`;
  entry.innerHTML = `<span class="log-icon">${icon}</span><span>${msg}</span>`;
  logContainer.appendChild(entry);
  logContainer.scrollTop = logContainer.scrollHeight;
}

function highlightPC(lines) {
  pcLines.forEach(el => el && el.classList.remove('active'));
  lines.forEach(i => pcLines[i] && pcLines[i].classList.add('active'));
}

function setStatus(state, text) {
  statusDot.className = 'status-dot ' + (state === 'active' ? 'active' : state === 'done' ? 'done' : '');
  statusText.textContent = text;
}

function updatePlayBtn() {
  if (isRunning) {
    playIcon.textContent = '⏸';
    playLabel.textContent = 'PAUSE';
    btnPlay.classList.add('paused');
  } else {
    playIcon.textContent = '▶▶';
    playLabel.textContent = 'PLAY';
    btnPlay.classList.remove('paused');
  }
}

function updateStats() {
  statVisited.textContent = visited.size;
  statSteps.textContent   = stepCount;
}

// ── BFS Controls ──────────────────────────────────────────
function playPause() {
  if (isDone || bfsSteps.length === 0) return;

  isRunning = !isRunning;
  updatePlayBtn();

  if (isRunning) {
    setStatus('active', 'RUNNING');
    scheduleNext();
  } else {
    setStatus('idle', 'PAUSED');
    clearTimeout(animTimer);
    animTimer = null;
  }
}

function scheduleNext() {
  if (!isRunning || isDone) return;
  const speed   = parseInt(speedSlider.value);
  const delay   = Math.round(1400 / speed);
  animTimer     = setTimeout(() => {
    executeStep();
    if (!isDone && isRunning) scheduleNext();
  }, delay);
}

function stepForward() {
  if (bfsSteps.length === 0 || isDone) return;

  // Pause auto-play if running
  if (isRunning) {
    isRunning = false;
    clearTimeout(animTimer);
    updatePlayBtn();
    setStatus('idle', 'PAUSED');
  }
  executeStep();
}

function resetBFS(full = true) {
  isRunning  = false;
  isDone     = false;
  stepIndex  = 0;
  stepCount  = 0;
  bfsQueue   = [];
  bfsSteps   = [];
  currentNode= null;

  clearTimeout(animTimer);
  animTimer = null;

  visited.clear();
  nodes.forEach(n => {
    n.state     = 'unvisited';
    n.pulseAnim = 0;
  });
  edges.forEach(e => e.state = 'default');
  Object.keys(edgeAnimations).forEach(k => {
    edgeAnimations[k] = { progress: 0, state: 'default', animating: false };
  });

  ripples = [];

  updateQueueUI();
  updateVisitedUI();
  highlightPC([]);
  updatePlayBtn();
  setStatus('idle', 'IDLE');
  updateStats();

  if (full) {
    logContainer.innerHTML = '<div class="log-entry log-info"><span class="log-icon">ℹ</span><span>Select a start node to begin BFS traversal.</span></div>';
    canvasHint.style.display = '';
  }
}

// ── Mouse / Touch Interaction ─────────────────────────────
function getNodeAt(mx, my) {
  return nodes.find(n => {
    const dx = n.x - mx, dy = n.y - my;
    return Math.sqrt(dx * dx + dy * dy) <= nodeRadius + 4;
  });
}

canvas.addEventListener('mousedown', e => {
  const { x, y } = canvasPos(e);
  const hit = getNodeAt(x, y);
  if (hit) {
    dragging  = hit;
    dragOffX  = hit.x - x;
    dragOffY  = hit.y - y;
    hasMoved  = false;
  }
});

canvas.addEventListener('mousemove', e => {
  if (!dragging) return;
  const { x, y } = canvasPos(e);
  dragging.x = x + dragOffX;
  dragging.y = y + dragOffY;
  hasMoved = true;
});

canvas.addEventListener('mouseup', e => {
  if (!dragging) return;
  const { x, y } = canvasPos(e);
  if (!hasMoved) {
    // It's a click — start BFS
    const hit = getNodeAt(x, y);
    if (hit && bfsSteps.length === 0 && !isDone) {
      startBFS(hit.id);
    }
  }
  dragging = null;
  hasMoved = false;
});

canvas.addEventListener('mouseleave', () => { dragging = null; });

// Touch support
canvas.addEventListener('touchstart', e => {
  e.preventDefault();
  const t = e.touches[0];
  const { x, y } = canvasPos(t);
  const hit = getNodeAt(x, y);
  if (hit) {
    dragging = hit;
    dragOffX = hit.x - x;
    dragOffY = hit.y - y;
    hasMoved = false;
  }
}, { passive: false });

canvas.addEventListener('touchmove', e => {
  e.preventDefault();
  if (!dragging) return;
  const t = e.touches[0];
  const { x, y } = canvasPos(t);
  dragging.x = x + dragOffX;
  dragging.y = y + dragOffY;
  hasMoved = true;
}, { passive: false });

canvas.addEventListener('touchend', e => {
  if (!dragging) return;
  const t = e.changedTouches[0];
  const { x, y } = canvasPos(t);
  if (!hasMoved) {
    const hit = getNodeAt(x, y);
    if (hit && bfsSteps.length === 0 && !isDone) startBFS(hit.id);
  }
  dragging = null;
  hasMoved = false;
});

function canvasPos(e) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width  / rect.width;
  const scaleY = canvas.height / rect.height;
  return {
    x: (e.clientX - rect.left) * scaleX,
    y: (e.clientY - rect.top)  * scaleY,
  };
}

// ── Button Handlers ───────────────────────────────────────
btnPlay.addEventListener('click', playPause);
btnStep.addEventListener('click', stepForward);

btnReset.addEventListener('click', () => {
  clearTimeout(animTimer);
  animTimer = null;
  isRunning = false;
  isDone    = false;
  resetBFS(true);
  buildGraph(
    PRESETS[presetSelect.value].nodes,
    PRESETS[presetSelect.value].edges
  );
});

btnRandom.addEventListener('click', () => {
  clearTimeout(animTimer);
  resetBFS(true);
  loadPreset(presetSelect.value);
  randomizePositions();
});

presetSelect.addEventListener('change', () => {
  clearTimeout(animTimer);
  resetBFS(true);
  loadPreset(presetSelect.value);
});

speedSlider.addEventListener('input', () => {
  speedVal.textContent = speedSlider.value;
});

btnClearLog.addEventListener('click', () => {
  logContainer.innerHTML = '';
});

// ── Helpers ───────────────────────────────────────────────
function getNode(id) {
  return nodes.find(n => n.id === id);
}

// ── Resize ────────────────────────────────────────────────
window.addEventListener('resize', () => {
  const oldW = canvas.width;
  const oldH = canvas.height;
  resizeCanvas();
  const scaleX = canvas.width  / oldW;
  const scaleY = canvas.height / oldH;
  nodes.forEach(n => {
    n.x *= scaleX;
    n.y *= scaleY;
  });
});

// ── Keyboard shortcuts ────────────────────────────────────
document.addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
  if (e.code === 'Space') { e.preventDefault(); playPause(); }
  if (e.code === 'ArrowRight') stepForward();
  if (e.code === 'KeyR') btnReset.click();
});

// ── Boot ──────────────────────────────────────────────────
init();
