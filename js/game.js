const Game = (() => {
  let canvas, ctx;
  let player, ghosts = [];
  let score = 0, lives = 3, combo = 0;
  let running = false;
  let lastTs = 0;
  let frightTimer = 0;
  let phaseTimer = 0, phaseIndex = 0;
  let dyingTimer = 0;
  let frameId = 0;
  const DEATH_SECONDS = 1.6;
  const PHASES = [
    { mode: GHOST_MODE.SCATTER, dur: 7 },
    { mode: GHOST_MODE.CHASE, dur: 20 },
    { mode: GHOST_MODE.SCATTER, dur: 7 },
    { mode: GHOST_MODE.CHASE, dur: 999 }
  ];

  let onScoreChange = () => {};
  let onLivesChange = () => {};
  let onGameOver = () => {};
  let onWin = () => {};

  const GHOST_SPAWNS = [
    { c: 8, r: 8, corner: { c: 1, r: 1 }, dir: -1 },
    { c: 10, r: 8, corner: { c: 17, r: 1 }, dir: 1 },
    { c: 7, r: 8, corner: { c: 1, r: 19 }, dir: -1 },
    { c: 11, r: 8, corner: { c: 17, r: 19 }, dir: 1 }
  ];
  const PLAYER_START = { c: 9, r: 15 };

  function init(canvasEl, callbacks = {}) {
    canvas = canvasEl;
    ctx = canvas.getContext("2d");
    canvas.width = COLS * TILE;
    canvas.height = ROWS * TILE;
    onScoreChange = callbacks.onScoreChange || onScoreChange;
    onLivesChange = callbacks.onLivesChange || onLivesChange;
    onGameOver = callbacks.onGameOver || onGameOver;
    onWin = callbacks.onWin || onWin;

    window.addEventListener("keydown", e => {
      if (!running) return; // leave the keys alone outside a game
      const map = { arrowup: [0, -1], arrowdown: [0, 1], arrowleft: [-1, 0], arrowright: [1, 0],
        w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] };
      const dir = map[e.key.toLowerCase()];
      if (dir) { player.setDirection(...dir); e.preventDefault(); }
    });
  }

  function setPlayerPhoto(head) {
    player = player || new Player(PLAYER_START.c, PLAYER_START.r);
    player.setPhoto(head);
  }

  function setDpadDirection(x, y) {
    if (player) player.setDirection(x, y);
  }

  function start(ghostPhotos = []) {
    Maze.build();
    score = 0; lives = 3; combo = 0;
    frightTimer = 0; phaseTimer = 0; phaseIndex = 0; dyingTimer = 0;
    if (!player) player = new Player(PLAYER_START.c, PLAYER_START.r);
    player.reset(PLAYER_START.c, PLAYER_START.r);

    ghosts = GHOST_SPAWNS.map((g, i) => {
      const gh = new Ghost(g.c, g.r, g.corner, GHOST_COLORS[i], g.dir);
      if (ghostPhotos[i]) gh.setPhoto(ghostPhotos[i]);
      return gh;
    });

    onScoreChange(score);
    onLivesChange(lives);
    running = true;
    lastTs = performance.now();
    cancelAnimationFrame(frameId);
    frameId = requestAnimationFrame(loop);
  }

  function resetPositions() {
    player.reset(PLAYER_START.c, PLAYER_START.r);
    ghosts.forEach(g => g.reset());
  }

  function updatePhase(dtSec) {
    if (frightTimer > 0) {
      frightTimer -= dtSec;
      if (frightTimer <= 0) {
        ghosts.forEach(g => g.setMode(PHASES[phaseIndex].mode));
      }
      return;
    }
    phaseTimer += dtSec;
    if (phaseTimer >= PHASES[phaseIndex].dur && phaseIndex < PHASES.length - 1) {
      phaseTimer = 0;
      phaseIndex++;
      ghosts.forEach(g => g.setMode(PHASES[phaseIndex].mode));
    }
  }

  function updateDeath(dtSec) {
    dyingTimer -= dtSec;
    player.deathProgress = Math.min(1, 1 - dyingTimer / DEATH_SECONDS);
    if (dyingTimer > 0) return;
    if (lives <= 0) {
      running = false;
      onGameOver(score);
      return;
    }
    resetPositions();
    ghosts.forEach(g => g.setMode(PHASES[phaseIndex].mode));
  }

  function update(dtSec) {
    if (dyingTimer > 0) { updateDeath(dtSec); return; }
    updatePhase(dtSec);
    player.update(dtSec);
    const pTile = player.currentTile();

    const eaten = Maze.eatAt(pTile.c, pTile.r);
    if (eaten === CELL.PEA) { score += 10; GameAudio.pea(); onScoreChange(score); }
    if (eaten === CELL.POWER) {
      score += 50; combo = 0; onScoreChange(score);
      GameAudio.powerPea();
      frightTimer = 6;
      ghosts.forEach(g => g.setMode(GHOST_MODE.FRIGHT));
    }

    ghosts.forEach(g => g.update(dtSec, pTile, PHASES[phaseIndex].mode));

    for (const g of ghosts) {
      const dx = g.px - player.px, dy = g.py - player.py;
      if (dx * dx + dy * dy < (TILE * 0.6) ** 2) {
        if (g.mode === GHOST_MODE.FRIGHT) {
          combo++;
          score += 200 * combo;
          onScoreChange(score);
          GameAudio.eatGhost();
          g.mode = GHOST_MODE.EATEN;
        } else if (g.mode !== GHOST_MODE.EATEN) {
          lives--;
          onLivesChange(lives);
          GameAudio.lifeLost();
          frightTimer = 0;
          dyingTimer = DEATH_SECONDS;
          player.deathProgress = 0;
          return;
        }
      }
    }

    if (Maze.peasRemaining() === 0) {
      running = false;
      GameAudio.win();
      onWin(score);
    }
  }

  function draw() {
    Maze.draw(ctx);
    if (dyingTimer <= 0) ghosts.forEach(g => g.draw(ctx, frightTimer));
    player.draw(ctx);
  }

  function loop(ts) {
    if (!running) return;
    const dtSec = Math.max(0, Math.min(0.05, (ts - lastTs) / 1000));
    lastTs = ts;
    update(dtSec);
    draw();
    if (running) frameId = requestAnimationFrame(loop);
  }

  function stop() { running = false; }

  return { init, setPlayerPhoto, setDpadDirection, start, stop };
})();
