// An original maze layout (not a reproduction of any specific commercial game's map):
// an open arena bordered by walls, a center obstacle block, symmetric pillars,
// four power-peas in the corners, and a side tunnel. Built programmatically so the
// shape is easy to verify (open floor => guaranteed connectivity) rather than
// hand-typed ASCII art.

const TILE = 20;
const COLS = 19;
const ROWS = 21;

const CELL = { WALL: 0, PEA: 1, POWER: 2, EMPTY: 3 };

const Maze = (() => {
  let grid = [];
  const TUNNEL_ROW = 10;

  function inBounds(c, r) {
    return r >= 0 && r < ROWS && c >= 0 && c < COLS;
  }

  function setRect(r1, c1, r2, c2, type) {
    for (let r = r1; r <= r2; r++) {
      for (let c = c1; c <= c2; c++) {
        if (inBounds(c, r)) grid[r][c] = type;
      }
    }
  }

  function mirrorCol(c) { return (COLS - 1) - c; }

  // Place a wall block and its left-right mirror.
  function pillar(r1, c1, r2, c2) {
    setRect(r1, c1, r2, c2, CELL.WALL);
    setRect(r1, mirrorCol(c2), r2, mirrorCol(c1), CELL.WALL);
  }

  function build() {
    grid = [];
    for (let r = 0; r < ROWS; r++) {
      grid.push(new Array(COLS).fill(CELL.PEA));
    }

    // Border walls.
    setRect(0, 0, ROWS - 1, 0, CELL.WALL);
    setRect(0, COLS - 1, ROWS - 1, COLS - 1, CELL.WALL);
    setRect(0, 0, 0, COLS - 1, CELL.WALL);
    setRect(ROWS - 1, 0, ROWS - 1, COLS - 1, CELL.WALL);

    // Tunnel gap on the side border.
    grid[TUNNEL_ROW][0] = CELL.EMPTY;
    grid[TUNNEL_ROW][COLS - 1] = CELL.EMPTY;

    // Center obstacle block (the crypt; ghosts gather just above it).
    pillar(9, 8, 11, 10);

    // Symmetric pillars for maze feel.
    pillar(3, 2, 3, 3);
    pillar(3, 9, 3, 9);
    pillar(6, 2, 7, 2);
    pillar(6, 6, 7, 6);
    pillar(13, 2, 14, 2);
    pillar(13, 6, 14, 6);
    pillar(17, 3, 17, 4);
    pillar(17, 9, 17, 9);

    // Power peas in the four corners.
    grid[1][1] = CELL.POWER;
    grid[1][COLS - 2] = CELL.POWER;
    grid[ROWS - 2][1] = CELL.POWER;
    grid[ROWS - 2][COLS - 2] = CELL.POWER;

    // Clear spawn tiles so nothing is eaten for free at kickoff.
    const clearNoPea = (c, r) => { if (inBounds(c, r) && grid[r][c] === CELL.PEA) grid[r][c] = CELL.EMPTY; };
    clearNoPea(9, 15); // player start
    [[7, 8], [8, 8], [9, 8], [10, 8], [11, 8]].forEach(([c, r]) => clearNoPea(c, r));
  }

  function draw(ctx) {
    ctx.clearRect(0, 0, COLS * TILE, ROWS * TILE);
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const cell = grid[r][c];
        const x = c * TILE, y = r * TILE;
        if (cell === CELL.WALL) {
          ctx.fillStyle = "#1b3a8a";
          ctx.fillRect(x + 1, y + 1, TILE - 2, TILE - 2);
        } else if (cell === CELL.PEA) {
          ctx.fillStyle = "#3ddc3d";
          ctx.beginPath();
          ctx.ellipse(x + TILE / 2, y + TILE / 2, 2.5, 3, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (cell === CELL.POWER) {
          const pulse = 4 + Math.sin(performance.now() / 150) * 1.5;
          ctx.fillStyle = "#3ddc3d";
          ctx.beginPath();
          ctx.ellipse(x + TILE / 2, y + TILE / 2, pulse, pulse * 1.2, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  function isWall(c, r) {
    let cc = c;
    if (cc < 0) cc = COLS - 1;
    if (cc >= COLS) cc = 0;
    if (!inBounds(cc, r)) return true;
    return grid[r][cc] === CELL.WALL;
  }

  function eatAt(c, r) {
    if (!inBounds(c, r)) return CELL.EMPTY;
    const cell = grid[r][c];
    if (cell === CELL.PEA || cell === CELL.POWER) grid[r][c] = CELL.EMPTY;
    return cell;
  }

  function peasRemaining() {
    let n = 0;
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++)
        if (grid[r][c] === CELL.PEA || grid[r][c] === CELL.POWER) n++;
    return n;
  }

  // First step of a shortest path between two open tiles, or null if already there.
  function nextStep(c, r, tc, tr) {
    const steps = [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }];
    const seen = new Set([c + "," + r]);
    const queue = [{ c, r, first: null }];
    for (let i = 0; i < queue.length; i++) {
      const node = queue[i];
      if (node.c === tc && node.r === tr) return node.first;
      for (const d of steps) {
        const nc = (node.c + d.x + COLS) % COLS, nr = node.r + d.y;
        const key = nc + "," + nr;
        if (seen.has(key) || isWall(nc, nr)) continue;
        seen.add(key);
        queue.push({ c: nc, r: nr, first: node.first || d });
      }
    }
    return null;
  }

  // Moves `e` ({px, py, dir}) `dist` pixels along the grid. choose(c, r) is
  // called at each tile centre reached and may change e.dir. Working in
  // distance-to-next-centre keeps this independent of the frame rate.
  function advance(e, dist, choose) {
    const half = TILE / 2;
    while (dist > 1e-6) {
      let col = (e.px - half) / TILE, row = (e.py - half) / TILE;
      let c = Math.round(col);
      const r = Math.round(row);
      if (Math.abs(col - c) < 1e-6 && Math.abs(row - r) < 1e-6) {
        // Tunnel wrap: one tile off one side reappears one tile off the other.
        if (c < 0 && e.dir.x < 0) c = COLS;
        else if (c >= COLS && e.dir.x > 0) c = -1;
        col = c; row = r;
        e.px = c * TILE + half;
        e.py = r * TILE + half;
        if (c >= 0 && c < COLS) choose(c, r);
      }
      const { x, y } = e.dir;
      if (!x && !y) return;
      const pos = x ? col : row;
      const next = (x || y) > 0 ? Math.floor(pos + 1e-6) + 1 : Math.ceil(pos - 1e-6) - 1;
      const step = Math.min(dist, Math.abs(next - pos) * TILE);
      e.px += x * step;
      e.py += y * step;
      dist -= step;
    }
  }

  return { build, draw, isWall, eatAt, peasRemaining, nextStep, advance, TUNNEL_ROW };
})();
