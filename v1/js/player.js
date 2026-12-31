// The player-controlled "muncher". Uses the player's own captured profile
// photo, split at a user-marked mouth line and hinged at a user-marked
// ear/jaw point so the bottom of the photo swings open like a real jaw.
class Player {
  constructor(startCol, startRow) {
    this.px = startCol * TILE + TILE / 2;
    this.py = startRow * TILE + TILE / 2;
    this.dir = { x: 0, y: 0 };
    this.nextDir = { x: 0, y: 0 };
    this.speed = 90; // px/sec
    this.spriteSize = TILE * 1.7;
    this.facingRight = true;
    this.moveDist = 0;
    this.photo = null; // { img, hinge:{x,y}, chin:{y}, splitY }
    this.lives = 3;
  }

  setPhoto(img, hinge, chin) {
    const splitY = (hinge.y + chin.y) / 2;
    this.photo = { img, hinge, chin, splitY };
  }

  reset(col, row) {
    this.px = col * TILE + TILE / 2;
    this.py = row * TILE + TILE / 2;
    this.dir = { x: 0, y: 0 };
    this.nextDir = { x: 0, y: 0 };
  }

  setDirection(x, y) {
    this.nextDir = { x, y };
  }

  currentTile() {
    return { c: Math.floor(this.px / TILE), r: Math.floor(this.py / TILE) };
  }

  tileCenter(c, r) {
    return { x: c * TILE + TILE / 2, y: r * TILE + TILE / 2 };
  }

  atTileCenter(tol) {
    const { c, r } = this.currentTile();
    const center = this.tileCenter(c, r);
    return Math.abs(this.px - center.x) < tol && Math.abs(this.py - center.y) < tol;
  }

  update(dtSec) {
    const tol = Math.max(2, this.speed * dtSec);
    const { c, r } = this.currentTile();

    if ((this.nextDir.x !== this.dir.x || this.nextDir.y !== this.dir.y) &&
        (this.nextDir.x !== 0 || this.nextDir.y !== 0) && this.atTileCenter(tol)) {
      const nc = c + this.nextDir.x, nr = r + this.nextDir.y;
      if (!Maze.isWall(nc, nr)) {
        this.dir = { ...this.nextDir };
        const center = this.tileCenter(c, r);
        this.px = center.x; this.py = center.y;
      }
    }

    if (this.dir.x !== 0 || this.dir.y !== 0) {
      const nc = c + this.dir.x, nr = r + this.dir.y;
      if (Maze.isWall(nc, nr) && this.atTileCenter(tol)) {
        const center = this.tileCenter(c, r);
        this.px = center.x; this.py = center.y;
        this.dir = { x: 0, y: 0 };
      } else {
        this.px += this.dir.x * this.speed * dtSec;
        this.py += this.dir.y * this.speed * dtSec;
        this.moveDist += this.speed * dtSec;

        // Tunnel wrap.
        if (this.px < -TILE / 2) this.px = COLS * TILE + TILE / 2;
        if (this.px > COLS * TILE + TILE / 2) this.px = -TILE / 2;
      }
      if (this.dir.x > 0) this.facingRight = true;
      if (this.dir.x < 0) this.facingRight = false;
    }
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.px, this.py);

    if (!this.photo) {
      // Fallback simple circle muncher if no photo was captured.
      const mouth = 0.15 + Math.abs(Math.sin(this.moveDist / 8)) * 0.35;
      ctx.fillStyle = "#ffd23f";
      ctx.beginPath();
      const r = this.spriteSize / 2;
      const startAngle = mouth * Math.PI;
      const endAngle = (2 - mouth) * Math.PI;
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, r, startAngle, endAngle);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      return;
    }

    if (!this.facingRight) ctx.scale(-1, 1);

    const { img, hinge, splitY } = this.photo;
    const imgW = img.width, imgH = img.height;
    const s = this.spriteSize / Math.max(imgW, imgH);
    const destW = imgW * s, destH = imgH * s;

    // Chomp angle: triangle wave driven by distance moved, idle when still.
    const maxTheta = 0.4;
    const cyclePx = 16;
    const phase = (this.moveDist % cyclePx) / cyclePx;
    const theta = (this.dir.x === 0 && this.dir.y === 0)
      ? 0
      : (phase < 0.5 ? phase * 2 : (1 - phase) * 2) * maxTheta;

    // Top (static) part of the head.
    ctx.drawImage(img, 0, 0, imgW, splitY, -destW / 2, -destH / 2, destW, splitY * s);

    // Bottom (jaw) part, rotated open around the hinge point.
    const hingeDestX = -destW / 2 + hinge.x * s;
    const hingeDestY = -destH / 2 + hinge.y * s;
    const offsetX = -hinge.x * s;
    const offsetY = (splitY - hinge.y) * s + theta / maxTheta * 4;

    ctx.save();
    ctx.translate(hingeDestX, hingeDestY);
    ctx.rotate(theta);
    ctx.drawImage(img, 0, splitY, imgW, imgH - splitY, offsetX, offsetY, destW, (imgH - splitY) * s);
    ctx.restore();

    ctx.restore();
  }
}
