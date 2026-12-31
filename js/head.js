// Cuts the player's head out of a side-profile photo using five clicked points,
// entirely on canvas, and splits it into a skull and a jaw. The result always
// faces right.
const Head = (() => {
  const SIZE = 256; // longest side of the cut-out, in pixels

  function canvasOf(width, height) {
    const c = document.createElement("canvas");
    c.width = width;
    c.height = height;
    return c;
  }

  // Returns null if the points cannot be a profile.
  function build(photo, points) {
    const flip = points.nose.x < points.ear.x; // facing left: mirror everything
    const at = p => ({ x: flip ? photo.width - p.x : p.x, y: p.y });
    const ear = at(points.ear), top = at(points.top), nose = at(points.nose), chin = at(points.chin);
    const rear = at(points.back);

    const height = chin.y - top.y;
    const depth = nose.x - ear.x;
    const between = y => y > top.y && y < chin.y;
    if (height < 40 || depth < height * 0.15 || !between(ear.y) || !between(nose.y) || chin.x <= ear.x ||
        !between(rear.y) || rear.x >= ear.x || top.x <= rear.x || top.x >= nose.x) {
      return null;
    }

    const m = height * 0.02;       // margin around the clicked points
    const back = rear.x - m;
    const left = back - m;
    const upper = top.y - m * 2;
    const right = Math.max(nose.x, chin.x, top.x) + m * 3;
    const lower = chin.y + m * 2;
    const s = SIZE / Math.max(right - left, lower - upper);
    const width = Math.ceil((right - left) * s), tall = Math.ceil((lower - upper) * s);

    const cut = canvasOf(width, tall);
    const ctx = cut.getContext("2d");
    ctx.scale(s, s);
    ctx.translate(-left, -upper);
    ctx.beginPath();
    ctx.moveTo(top.x, top.y - m);
    // Round the skull through the back point, then in toward the neck.
    const k = 0.55; // bezier factor for a quarter ellipse
    ctx.bezierCurveTo(top.x - (top.x - back) * k, top.y - m,
      back, rear.y - (rear.y - top.y) * k, back, rear.y);
    ctx.bezierCurveTo(back, rear.y + (chin.y - rear.y) * 0.4,
      ear.x - (ear.x - back) * 0.2, chin.y - (chin.y - rear.y) * 0.2, ear.x, chin.y);
    ctx.quadraticCurveTo((ear.x + chin.x) / 2, chin.y + m, chin.x + m, chin.y + m);
    ctx.quadraticCurveTo(chin.x + m * 2, (chin.y + nose.y) / 2, nose.x + m, nose.y);
    const brow = nose.x - depth * 0.1; // the forehead sits behind the nose tip
    ctx.bezierCurveTo(brow, nose.y - (nose.y - top.y) * k,
      top.x + (brow - top.x) * k, top.y - m, top.x, top.y - m);
    ctx.clip();
    if (flip) { ctx.translate(photo.width, 0); ctx.scale(-1, 1); }
    ctx.drawImage(photo, 0, 0);

    const local = p => ({ x: (p.x - left) * s, y: (p.y - upper) * s });
    const hinge = local(ear);
    hinge.x = Math.round(hinge.x); // whole pixels avoid a seam at the cut
    const mouthY = Math.round((nose.y + (chin.y - nose.y) * 0.4 - upper) * s);

    // The jaw is everything below the mouth and in front of the ear.
    const jaw = canvasOf(width, tall);
    jaw.getContext("2d").drawImage(cut, hinge.x, mouthY, width - hinge.x, tall - mouthY,
      hinge.x, mouthY, width - hinge.x, tall - mouthY);
    const skull = canvasOf(width, tall);
    const sk = skull.getContext("2d");
    sk.drawImage(cut, 0, 0);
    sk.clearRect(hinge.x, mouthY, width - hinge.x, tall - mouthY);

    return { skull, jaw, hinge, mouth: { x: local(nose).x - m * s, y: mouthY }, width, height: tall };
  }

  return { build };
})();
