// A ghost. If the player supplied a photo it is clipped into a generic,
// non-trademarked "friendly ghost" silhouette (round head + wavy hem) as a
// caricature outline -- no branded ghost design or names are used.
const GHOST_MODE = { SCATTER: "scatter", CHASE: "chase", FRIGHT: "fright", EATEN: "eaten" };

class Ghost {
  constructor(startCol, startRow, corner, color) {
    this.startCol = startCol;
    this.startRow = startRow;
    this.px = startCol * TILE + TILE / 2;
    this.py = startRow * TILE + TILE / 2;
    this.dir = { x: 0, y: -1 };
    this.corner = corner; // scatter target {c, r}
    this.color = color;
    this.mode = GHOST_MODE.SCATTER;
    this.speed = 78;
    this.photo = null; // { img }
    this.spriteSize = TILE * 1.6;
  }

  setPhoto(img) { this.photo = { img }; }

  reset() {
    this.px = this.startCol * TILE + TILE / 2;
    this.py = this.startRow * TILE + TILE / 2;
    this.dir = { x: 0, y: -1 };
    this.mode = GHOST_MODE.SCATTER;
  }

  currentTile() { return { c: Math.floor(this.px / TILE), r: Math.floor(this.py / TILE) }; }
  tileCenter(c, r) { return { x: c * TILE + TILE / 2, y: r * TILE + TILE / 2 }; }
  atTileCenter(tol) {
    const { c, r } = this.currentTile();
    const center = this.tileCenter(c, r);
    return Math.abs(this.px - center.x) < tol && Math.abs(this.py - center.y) < tol;
  }

  setMode(mode) {
    if (this.mode !== GHOST_MODE.EATEN) this.mode = mode;
  }

  targetTile(playerTile) {
    if (this.mode === GHOST_MODE.EATEN) return { c: 9, r: 10 };
    if (this.mode === GHOST_MODE.SCATTER) return this.corner;
    if (this.mode === GHOST_MODE.FRIGHT) return null; // random
    return playerTile; // CHASE
  }

  chooseDirection(playerTile) {
    const { c, r } = this.currentTile();
    const options = [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }]
      .filter(d => !(d.x === -this.dir.x && d.y === -this.dir.y))
      .filter(d => !Maze.isWall(c + d.x, r + d.y));

    if (options.length === 0) return { x: -this.dir.x, y: -this.dir.y };

    if (this.mode === GHOST_MODE.FRIGHT) {
      return options[Math.floor(Math.random() * options.length)];
    }

    const target = this.targetTile(playerTile);
    let best = options[0], bestDist = Infinity;
    for (const d of options) {
      const nc = c + d.x, nr = r + d.y;
      const dist = (nc - target.c) ** 2 + (nr - target.r) ** 2;
      if (dist < bestDist) { bestDist = dist; best = d; }
    }
    return best;
  }

  update(dtSec, playerTile) {
    const speed = this.mode === GHOST_MODE.FRIGHT ? this.speed * 0.6
      : this.mode === GHOST_MODE.EATEN ? this.speed * 1.8
      : this.speed;
    const tol = Math.max(2, speed * dtSec);

    if (this.atTileCenter(tol)) {
      const { c, r } = this.currentTile();
      const center = this.tileCenter(c, r);
      this.px = center.x; this.py = center.y;
      this.dir = this.chooseDirection(playerTile);

      if (this.mode === GHOST_MODE.EATEN && c === 9 && (r === 9 || r === 10 || r === 11)) {
        this.mode = GHOST_MODE.SCATTER;
      }
    }

    this.px += this.dir.x * speed * dtSec;
    this.py += this.dir.y * speed * dtSec;

    if (this.px < -TILE / 2) this.px = COLS * TILE + TILE / 2;
    if (this.px > COLS * TILE + TILE / 2) this.px = -TILE / 2;
  }

  silhouettePath(ctx, r) {
    ctx.beginPath();
    ctx.arc(0, -r * 0.1, r, Math.PI, 0);
    ctx.lineTo(r, r * 0.7);
    const humps = 4;
    const step = (2 * r) / humps;
    for (let i = 0; i < humps; i++) {
      const x0 = r - step * i;
      const x1 = x0 - step;
      const midX = (x0 + x1) / 2;
      const dipY = i % 2 === 0 ? r * 0.7 : r;
      ctx.quadraticCurveTo(midX, dipY + (r * 0.3), x1, r * 0.7);
    }
    ctx.closePath();
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.px, this.py);
    const r = this.spriteSize / 2;

    if (this.mode === GHOST_MODE.EATEN) {
      // Just eyes float back to base.
      ctx.fillStyle = "#fff";
      ctx.beginPath(); ctx.arc(-4, -2, 3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(4, -2, 3, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      return;
    }

    this.silhouettePath(ctx, r);
    ctx.save();
    ctx.clip();

    if (this.mode === GHOST_MODE.FRIGHT) {
      ctx.fillStyle = "#2b2bd6";
      ctx.fillRect(-r, -r, r * 2, r * 2);
    } else if (this.photo) {
      const img = this.photo.img;
      const s = this.spriteSize / Math.max(img.width, img.height);
      const dw = img.width * s, dh = img.height * s;
      ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
    } else {
      ctx.fillStyle = this.color;
      ctx.fillRect(-r, -r, r * 2, r * 2);
    }
    ctx.restore();

    if (this.mode !== GHOST_MODE.FRIGHT) {
      ctx.fillStyle = "#fff";
      ctx.beginPath(); ctx.arc(-r * 0.35, -r * 0.15, r * 0.22, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(r * 0.35, -r * 0.15, r * 0.22, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#123";
      ctx.beginPath(); ctx.arc(-r * 0.28, -r * 0.15, r * 0.1, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(r * 0.42, -r * 0.15, r * 0.1, 0, Math.PI * 2); ctx.fill();
    }

    ctx.restore();
  }
}
