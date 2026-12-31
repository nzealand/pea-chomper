// The player-controlled "muncher": the player's own head, cut out in profile
// (see head.js), with a jaw that swings open around the ear.
class Player {
  constructor(startCol, startRow) {
    this.speed = 90; // px/sec
    this.spriteSize = TILE * 1.7;
    this.photo = null; // result of Head.build
    this.reset(startCol, startRow);
  }

  setPhoto(head) { this.photo = head; }

  reset(col, row) {
    this.px = col * TILE + TILE / 2;
    this.py = row * TILE + TILE / 2;
    this.dir = { x: 0, y: 0 };
    this.nextDir = { x: 0, y: 0 };
    this.facing = { x: 1, y: 0 };
    this.facingRight = true; // last horizontal heading
    this.moveDist = 0;
    this.deathProgress = null; // 0..1 while dying
  }

  setDirection(x, y) {
    this.nextDir = { x, y };
  }

  currentTile() {
    return { c: Math.floor(this.px / TILE), r: Math.floor(this.py / TILE) };
  }

  update(dtSec) {
    const { dir, nextDir } = this;
    // Turning back does not need a tile centre.
    if ((dir.x || dir.y) && nextDir.x === -dir.x && nextDir.y === -dir.y) this.dir = { ...nextDir };

    const fromX = this.px, fromY = this.py;
    Maze.advance(this, this.speed * dtSec, (c, r) => {
      const n = this.nextDir;
      if ((n.x || n.y) && !Maze.isWall(c + n.x, r + n.y)) this.dir = { ...n };
      if (Maze.isWall(c + this.dir.x, r + this.dir.y)) this.dir = { x: 0, y: 0 };
    });
    if (this.px !== fromX || this.py !== fromY) this.moveDist += this.speed * dtSec;

    if (this.dir.x || this.dir.y) this.facing = { ...this.dir };
    if (this.dir.x) this.facingRight = this.dir.x > 0;
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.px, this.py);

    let theta = 0; // jaw angle
    const dying = this.deathProgress;
    if (dying !== null) {
      // Death throes: shudder, thrash, jaw flapping, then shrink away.
      const fade = Math.max(0, (dying - 0.6) / 0.4);
      ctx.translate(Math.sin(dying * 90) * 3 * (1 - fade), Math.cos(dying * 70) * 2 * (1 - fade));
      ctx.rotate(Math.sin(dying * 45) * 0.6 + fade * Math.PI * 3);
      const squash = Math.sin(dying * 60) * 0.25 * (1 - fade);
      ctx.scale((1 + squash) * (1 - fade), (1 - squash) * (1 - fade));
      ctx.globalAlpha = 1 - fade * 0.7;
      theta = Math.abs(Math.sin(dying * 50)) * 0.7;
    } else if (this.dir.x || this.dir.y) {
      const phase = (this.moveDist % 16) / 16;
      theta = (phase < 0.5 ? phase * 2 : (1 - phase) * 2) * 0.45;
    }

    // Mirror for left, tilt for up and down, without ever going upside down.
    if (!this.facingRight) ctx.scale(-1, 1);
    if (this.facing.y) ctx.rotate(this.facing.y * Math.PI / 2);

    const head = this.photo;
    if (!head) {
      ctx.fillStyle = "#3ddc3d";
      ctx.beginPath(); ctx.arc(0, 0, this.spriteSize / 2, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      return;
    }

    const s = this.spriteSize / Math.max(head.width, head.height);
    ctx.scale(s, s);
    ctx.translate(-head.width / 2, -head.height / 2);

    const { hinge, mouth } = head;
    if (theta > 0) {
      // Dark inside of the mouth.
      const dx = mouth.x - hinge.x, dy = mouth.y - hinge.y;
      ctx.fillStyle = "#3a0d12";
      ctx.beginPath();
      ctx.moveTo(hinge.x, mouth.y);
      ctx.lineTo(mouth.x, mouth.y);
      ctx.lineTo(hinge.x + dx * Math.cos(theta) - dy * Math.sin(theta),
        hinge.y + dx * Math.sin(theta) + dy * Math.cos(theta));
      ctx.fill();
    }
    ctx.drawImage(head.skull, 0, 0);
    ctx.translate(hinge.x, hinge.y);
    ctx.rotate(theta);
    ctx.drawImage(head.jaw, -hinge.x, -hinge.y);
    ctx.restore();
  }
}
