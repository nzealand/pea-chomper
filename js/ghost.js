// A tattered bed-sheet ghost. If the player supplied a photo it is clipped into
// the sheet. No branded ghost design or names are used.
const GHOST_MODE = { SCATTER: "scatter", CHASE: "chase", FRIGHT: "fright", EATEN: "eaten" };
const GHOST_COLORS = ["#f1f1e8", "#b8f2b0", "#cdb7ff", "#ffe9a8"];
const GHOST_HOME = { c: 9, r: 8 }; // where eaten ghosts go to recover

class Ghost {
  constructor(startCol, startRow, corner, color, startDir = 1) {
    this.startCol = startCol;
    this.startRow = startRow;
    this.startDir = startDir;
    this.corner = corner; // scatter target {c, r}
    this.color = color;
    this.speed = 78;
    this.photo = null;
    this.spriteSize = TILE * 1.6;
    this.reset();
  }

  setPhoto(img) { this.photo = img; }

  reset() {
    this.px = this.startCol * TILE + TILE / 2;
    this.py = this.startRow * TILE + TILE / 2;
    this.dir = { x: this.startDir, y: 0 };
    this.mode = GHOST_MODE.SCATTER;
  }

  setMode(mode) {
    if (this.mode !== GHOST_MODE.EATEN) this.mode = mode;
  }

  // Picks a direction at the centre of tile (c, r).
  chooseDirection(c, r, playerTile) {
    const options = [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }]
      .filter(d => !(d.x === -this.dir.x && d.y === -this.dir.y))
      .filter(d => !Maze.isWall(c + d.x, r + d.y));

    if (options.length === 0) return { x: -this.dir.x, y: -this.dir.y };

    if (this.mode === GHOST_MODE.FRIGHT) {
      return options[Math.floor(Math.random() * options.length)];
    }

    const target = this.mode === GHOST_MODE.SCATTER ? this.corner : playerTile;
    let best = options[0], bestDist = Infinity;
    for (const d of options) {
      const dist = (c + d.x - target.c) ** 2 + (r + d.y - target.r) ** 2;
      if (dist < bestDist) { bestDist = dist; best = d; }
    }
    return best;
  }

  update(dtSec, playerTile, phaseMode) {
    const factor = this.mode === GHOST_MODE.FRIGHT ? 0.6
      : this.mode === GHOST_MODE.EATEN ? 1.8
      : 1;
    Maze.advance(this, this.speed * factor * dtSec, (c, r) => {
      if (this.mode === GHOST_MODE.EATEN) {
        if (c !== GHOST_HOME.c || r !== GHOST_HOME.r) {
          this.dir = Maze.nextStep(c, r, GHOST_HOME.c, GHOST_HOME.r);
          return;
        }
        this.mode = phaseMode;
      }
      this.dir = this.chooseDirection(c, r, playerTile);
    });
  }

  draw(ctx, frightLeft = 0) {
    ctx.save();
    ctx.translate(this.px, this.py);

    if (this.mode === GHOST_MODE.EATEN) {
      // A faint wisp drifts back home.
      ctx.fillStyle = "rgba(220, 230, 255, 0.45)";
      ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();
    } else {
      const fright = this.mode === GHOST_MODE.FRIGHT;
      // Blink as the power pea wears off.
      const blink = fright && frightLeft < 2 && Math.floor(frightLeft * 6) % 2 === 0;
      Ghost.paint(ctx, this.spriteSize / 2, {
        color: fright ? (blink ? "#d8d8e8" : "#4a4f78") : this.color,
        img: fright ? null : this.photo,
        fright
      });
    }
    ctx.restore();
  }

  // Draws a sheet ghost of half-size r around the origin.
  static paint(ctx, r, { color, img = null, fright = false }) {
    ctx.save();
    ctx.scale(r, r);
    ctx.beginPath();
    ctx.moveTo(0, -1);
    ctx.bezierCurveTo(0.55, -1, 0.65, -0.5, 0.66, -0.1);
    ctx.quadraticCurveTo(0.75, 0.45, 1, 0.8);
    [[0.65, 0.65], [0.5, 1], [0.22, 0.7], [0, 0.92], [-0.28, 0.68], [-0.55, 1], [-0.68, 0.66], [-1, 0.8]]
      .forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.quadraticCurveTo(-0.75, 0.45, -0.66, -0.1);
    ctx.bezierCurveTo(-0.65, -0.5, -0.55, -1, 0, -1);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();

    if (img) {
      ctx.clip();
      const s = 2 / Math.min(img.width, img.height); // fill the sheet
      ctx.drawImage(img, -img.width * s / 2, -img.height * s / 2, img.width * s, img.height * s);
    } else {
      // Hollow eyes and an open mouth.
      ctx.fillStyle = fright ? "#f4f4ff" : "#1a1424";
      const oval = (x, y, rx, ry) => {
        ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
      };
      const eye = fright ? 0.1 : 0.15;
      oval(-0.26, -0.38, eye, eye * 1.5);
      oval(0.26, -0.38, eye, eye * 1.5);
      oval(0, 0.14, fright ? 0.1 : 0.16, fright ? 0.3 : 0.22);
    }
    ctx.restore();
  }
}
