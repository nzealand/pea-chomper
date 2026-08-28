const Game = (() => {
  let canvas, ctx;
  let player, ghosts = [];
  let score = 0, lives = 3, combo = 0;
  let running = false;
  let lastTs = 0;
  let frightTimer = 0;
  let phaseTimer = 0, phaseIndex = 0;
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
    { c: 8, r: 9, corner: { c: 1, r: 1 }, color: "#ff5050" },
    { c: 10, r: 9, corner: { c: 17, r: 1 }, color: "#ffb0ff" },
    { c: 8, r: 11, corner: { c: 1, r: 19 }, color: "#50e0ff" },
    { c: 10, r: 11, corner: { c: 17, r: 19 }, color: "#ffb050" }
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
      const map = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
        w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] };
      if (map[e.key]) { player.setDirection(...map[e.key]); e.preventDefault(); }
    });
  }

  function setPlayerPhoto(img, hinge, chin) {
    player = player || new Player(PLAYER_START.c, PLAYER_START.r);
    player.setPhoto(img, hinge, chin);
  }

  function setDpadDirection(x, y) {
    if (player) player.setDirection(x, y);
  }

  function start() {
    Maze.build();
    score = 0; lives = 3; combo = 0;
    frightTimer = 0; phaseTimer = 0; phaseIndex = 0;
    if (!player) player = new Player(PLAYER_START.c, PLAYER_START.r);
    player.reset(PLAYER_START.c, PLAYER_START.r);

    ghosts = GHOST_SPAWNS.map((g, i) => {
      const gh = new Ghost(g.c, g.r, g.corner, g.color);
      if (ghosts[i] && ghosts[i].photo) gh.setPhoto(ghosts[i].photo.img);
      return gh;
    });

    onScoreChange(score);
    onLivesChange(lives);
    running = true;
    lastTs = performance.now();
    requestAnimationFrame(loop);
  }

  // Photos must be attached before start() replaces the ghosts array, so
  // main.js calls setGhostPhoto after start() using this direct setter.
  function setGhostPhotoLive(index, img) {
    if (ghosts[index]) ghosts[index].setPhoto(img);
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

  function update(dtSec) {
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

    ghosts.forEach(g => g.update(dtSec, pTile));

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
          if (lives <= 0) {
            running = false;
            onGameOver(score);
            return;
          }
          resetPositions();
          ghosts.forEach(gh => gh.setMode(PHASES[phaseIndex].mode));
          frightTimer = 0;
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
    ghosts.forEach(g => g.draw(ctx));
    player.draw(ctx);
  }

  function loop(ts) {
    if (!running) return;
    const dtSec = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    update(dtSec);
    if (!running) { draw(); return; }
    draw();
    requestAnimationFrame(loop);
  }

  function stop() { running = false; }

  return { init, setPlayerPhoto, setGhostPhoto: setGhostPhotoLive, setDpadDirection, start, stop };
})();
